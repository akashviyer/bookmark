import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  TextInput,
  Alert,
  ActivityIndicator,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import { ArrowLeft } from 'lucide-react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../assets/types';
import type { RouteProp } from '@react-navigation/native';
import { supabase } from '../../supabase';
import { useAuth } from '../AuthProvider';

// Debug logger – disable/strip in production builds
const log = (...args: any[]) => console.log('[EditProfile]', ...args);

const EditProfileScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<RouteProp<RootStackParamList, 'EditProfile'>>();
  const { bio: initialBio, profilePicUri } = route.params;
  const { user } = useAuth();

  const [bio, setBio] = useState(initialBio);
  const [imageUri, setImageUri] = useState<string | null>(profilePicUri ?? null);
  const [uploading, setUploading] = useState(false);
  const [newImageSelected, setNewImageSelected] = useState(false);

  /* ------------------------- pick & manipulate image ------------------------- */
  const pickImage = async () => {
    log('pickImage → requesting permission');
    const { granted } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    log('permission granted?', granted);
    if (!granted) {
      Alert.alert('Permission needed', 'Camera‑roll access is required.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 0.8,
    });

    log('ImagePicker result', JSON.stringify(result, null, 2));

    if (!result.canceled) {
      setImageUri(result.assets[0].uri);
      setNewImageSelected(true);
    }
  };

  const uriToBlob = async (uri: string): Promise<Blob> => {
    log('uriToBlob → fetching', uri);
    const response = await fetch(uri);
    const blob = await response.blob();
    log('uriToBlob → blob size', blob.size);
    return blob;
  };

  /* ---------------------------- upload pipeline ---------------------------- */
  const uploadProfilePicture = async (): Promise<string | null> => {
    if (!imageUri || !newImageSelected || !user) return null;

    log('uploadProfilePicture → start');

    // 1️⃣ compress / convert to JPEG (handles HEIC/PNG)
        const manipulated = await ImageManipulator.manipulateAsync(
      imageUri,
      [{ resize: { width: 1024 } }],  // limit width to reduce file size
      { compress: 0.7, format: ImageManipulator.SaveFormat.JPEG },
    );
    log('manipulated URI', manipulated.uri);

    // 2️⃣ convert URI → Blob
    const blob = await uriToBlob(manipulated.uri);
    log('blob.type', (blob as any).type, 'blob.size', blob.size);
    const filePath = `${user.id}_${Date.now()}`;

        // 3️⃣ create signed upload URL + PUT (safer on React‑Native)
    try {
      log('Requesting signed upload URL');
      const { data: signedData, error: signedErr } = await supabase.storage
        .from('avatars')
        .createSignedUploadUrl(filePath, { upsert: true });

      log('signed URL data:', signedData, 'error:', signedErr);
      if (signedErr || !signedData?.signedUrl) throw signedErr || new Error('No signed URL');

      log('PUT‑ing blob to signed URL');
      const putRes = await fetch(signedData.signedUrl, {
        method: 'PUT',
        headers: { 'Content-Type': 'image/jpeg' },
        body: blob,
      });

      log('PUT status', putRes.status);
      if (!putRes.ok) {
        const text = await putRes.text();
        log('PUT error body', text);
        throw new Error('Upload failed with status ' + putRes.status);
      }
    } catch (e) {
      log('uploadProfilePicture → **THREW**', e);
      throw e;
    }

    log('uploadProfilePicture → success');
    log('uploadProfilePicture → returning', filePath);
    return filePath;
  };

  /* ------------------------------ save handler ------------------------------ */
  const handleSave = async () => {
    if (!user) return;
    log('handleSave → initiated');
    setUploading(true);

    try {
      let avatarPath: string | null = null;
      if (newImageSelected) {
        avatarPath = await uploadProfilePicture();
      }
      log('handleSave → avatarPath', avatarPath);

      const { data: { session } } = await supabase.auth.getSession();
      const accessToken = session?.access_token;
      log('handleSave → got access token?', Boolean(accessToken));

      const res = await fetch(
        `${process.env.EXPO_PUBLIC_SUPABASE_URL}/functions/v1/update-profile`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${accessToken}`,
          },
          body: JSON.stringify({ bio, profile_pic: avatarPath }),
        },
      );

      log('handleSave → edge function status', res.status);
      if (!res.ok) {
        const err = await res.json();
        log('handleSave → edge error', err);
        throw new Error(err.error || 'Failed to update profile');
      }

      navigation.goBack();
      log('handleSave → navigation.goBack()');
    } catch (err: any) {
      log('handleSave → caught error', err);
      Alert.alert('Error', err.message);
    } finally {
      setUploading(false);
      log('handleSave → finished');
    }
  };

  /* --------------------------------- render -------------------------------- */
  return (
    <View style={styles.container}>
      <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
        <ArrowLeft size={24} color="#4e1612" />
      </TouchableOpacity>

      <TouchableOpacity style={styles.doneButton} disabled={uploading} onPress={handleSave}>
        {uploading ? <ActivityIndicator color="#4e1612" /> : <Text style={styles.doneText}>Done</Text>}
      </TouchableOpacity>

      <View style={styles.content}>
        <Image
          source={imageUri ? { uri: imageUri } : require('../assets/placeholders/bookmark_pfp.jpg')}
          style={styles.profilePic}
        />
        <TouchableOpacity onPress={pickImage}>
          <Text style={styles.editText}>Edit profile picture</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.bioSection}>
        <Text style={styles.bioLabel}>Bio</Text>
        <TextInput
          value={bio}
          onChangeText={setBio}
          placeholder="Tell us about yourself..."
          multiline
          style={styles.bioInput}
        />
      </View>
    </View>
  );
};

export default EditProfileScreen;

/* --------------------------------- styles -------------------------------- */
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff', paddingTop: 70, paddingHorizontal: 20 },
  backButton: { position: 'absolute', top: 40, left: 20 },
  doneButton: { position: 'absolute', top: 40, right: 20 },
  doneText: { fontSize: 16, color: '#4e1612', fontWeight: 'bold' },
  content: { alignItems: 'center', marginTop: 50 },
  profilePic: { width: 120, height: 120, borderRadius: 60, marginBottom: 10, backgroundColor: '#eee' },
  editText: { color: '#4e1612', fontSize: 16, fontWeight: 'bold' },
  bioSection: { marginTop: 40 },
  bioLabel: { fontSize: 16, fontWeight: 'bold', marginBottom: 6, color: '#4e1612' },
  bioInput: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    padding: 10,
    minHeight: 80,
    textAlignVertical: 'top',
    fontSize: 14,
    color: '#000',
  },
});
