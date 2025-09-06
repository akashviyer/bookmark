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
import type { RootStackParamList } from '../assets/types.tsx';
import type { RouteProp } from '@react-navigation/native';
import { supabase } from '../../supabase';
import { useAuth } from '../AuthProvider';

/* ---------------- constants ---------------- */
const MAX_BIO_LEN = 150;

/* ---------------- debug helper ---------------- */
const log = (...args: any[]) => console.log('[EditProfile]', ...args);

const EditProfileScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<RouteProp<RootStackParamList, 'EditProfile'>>();
  const { bio: initialBio, profilePicUri } = route.params;
  const { user } = useAuth();

  /* ---------------- state ---------------- */
  const [bio, setBio] = useState(initialBio);
  const [imageUri, setImageUri] = useState<string | null>(profilePicUri ?? null);
  const [uploading, setUploading] = useState(false);
  const [newImageSelected, setNewImageSelected] = useState(false);

  /* ---------- derived booleans ---------- */
  const isBioTooLong  = bio.length > MAX_BIO_LEN;
  const textChanged   = bio.trim() !== initialBio.trim();
  const changesMade   = (newImageSelected || textChanged) && !isBioTooLong;

  /* ---------- pick image ---------- */
  const pickImage = async () => {
    const { granted } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!granted) {
      Alert.alert('Permission needed', 'Camera‑roll access is required.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes  : ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality     : 0.8,
    });

    if (!result.canceled) {
      setImageUri(result.assets[0].uri);
      setNewImageSelected(true);
    }
  };

  /* ---------- helper: uri → Blob ---------- */
  const uriToBlob = async (uri: string): Promise<Blob> => (await fetch(uri)).blob();

  /* ---------- upload pipeline ---------- */
  const uploadProfilePicture = async (): Promise<string> => {
    if (!user || !imageUri) throw new Error('No user or image');

    const manipulated = await ImageManipulator.manipulateAsync(
      imageUri,
      [{ resize: { width: 1024 } }],
      { compress: 0.7, format: ImageManipulator.SaveFormat.JPEG },
    );

    const blob = await uriToBlob(manipulated.uri);
    const filePath = `${user.id}_${Date.now()}`;

    const { data, error } = await supabase.storage
      .from('avatars')
      .createSignedUploadUrl(filePath, { upsert: true });
    if (error || !data?.signedUrl) throw error || new Error('Signed URL fail');

    const put = await fetch(data.signedUrl, {
      method : 'PUT',
      headers: { 'Content-Type': 'image/jpeg' },
      body   : blob,
    });
    if (!put.ok) throw new Error('Upload failed: ' + put.status);

    return filePath;
  };

  /* ---------- save handler ---------- */
  const handleSave = async () => {
    if (!user || !changesMade) return;
    setUploading(true);

    try {
      let avatarPath: string | undefined;
      if (newImageSelected) avatarPath = await uploadProfilePicture();

      const payload: Record<string, any> = { bio };
      if (avatarPath) payload.profile_pic = avatarPath;

      const session = await supabase.auth.getSession();
      const accessToken = session.data.session?.access_token;

      const res = await fetch(`${process.env.EXPO_PUBLIC_SUPABASE_URL}/functions/v1/update-profile`, {
        method : 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization : `Bearer ${accessToken}`,
        },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Failed to update profile');
      }
      navigation.goBack();
    } catch (err: any) {
      Alert.alert('Error', err.message);
    } finally {
      setUploading(false);
    }
  };

  /* ---------------- render ---------------- */
  return (
    <View style={styles.container}>
      {/* back arrow */}
      <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
        <ArrowLeft size={24} color="#4e1612" />
      </TouchableOpacity>

      {/* done button */}
      <TouchableOpacity
        style={[styles.doneButton, (!changesMade || uploading) && styles.disabled]}
        disabled={!changesMade || uploading}
        onPress={handleSave}
      >
        {uploading ? <ActivityIndicator color="#4e1612" /> : <Text style={styles.doneText}>Done</Text>}
      </TouchableOpacity>

      {/* avatar */}
      <View style={styles.content}>
        <Image
          source={imageUri ? { uri: imageUri } : require('../assets/placeholders/bookmark_pfp.jpg')}
          style={styles.profilePic}
        />
        <TouchableOpacity onPress={pickImage}>
          <Text style={styles.editText}>Edit profile picture</Text>
        </TouchableOpacity>
      </View>

      {/* bio field */}
      <View style={styles.bioSection}>
        <Text style={styles.bioLabel}>Bio</Text>
        <TextInput
          value={bio}
          onChangeText={setBio}
          placeholder="Tell us about yourself..."
          multiline
          style={styles.bioInput}
        />
        {isBioTooLong && (
          <Text style={styles.errorText}>
            Bio must be {MAX_BIO_LEN} characters or fewer ({bio.length}).
          </Text>
        )}
      </View>
    </View>
  );
};

export default EditProfileScreen;

/* ---------------- styles ---------------- */
const styles = StyleSheet.create({
  container   : { flex: 1, backgroundColor: '#fff', paddingTop: 70, paddingHorizontal: 20 },
  backButton  : { position: 'absolute', top: 40, left: 20 },
  doneButton  : { position: 'absolute', top: 40, right: 20 },
  doneText    : { fontSize: 16, color: '#4e1612', fontWeight: 'bold' },
  disabled    : { opacity: 0.4 },
  content     : { alignItems: 'center', marginTop: 50 },
  profilePic  : { width: 120, height: 120, borderRadius: 60, marginBottom: 10, backgroundColor: '#eee' },
  editText    : { color: '#4e1612', fontSize: 16, fontWeight: 'bold' },
  bioSection  : { marginTop: 40 },
  bioLabel    : { fontSize: 16, fontWeight: 'bold', marginBottom: 6, color: '#4e1612' },
  bioInput    : {
    borderWidth : 1,
    borderColor : '#ccc',
    borderRadius: 8,
    padding     : 10,
    minHeight   : 80,
    textAlignVertical: 'top',
    fontSize    : 14,
    color       : '#000',
  },
  errorText   : { color: 'red', marginTop: 4, fontSize: 12 },
});