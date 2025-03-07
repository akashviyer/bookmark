import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import { useAuth } from '../AuthProvider';
import { useNavigation } from '@react-navigation/native';
import { supabase } from "../../supabase";
import colors from '../assets/colors';

export default function RegisterScreen() {
  const { signUp } = useAuth();
  const navigation = useNavigation();

  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errorText, setErrorText] = useState('');

  const handleRegister = async () => {
    setErrorText('');

    if (password !== confirmPassword) {
      setErrorText('Passwords do not match');
      return;
    }

    // 1) Check if username is already taken
    const { data: existingUser, error: existingError } = await supabase
      .from('users')
      .select('id')
      .eq('username', username);

    if (existingError) {
      // Unexpected query error (e.g. network or RLS config)
      setErrorText(existingError.message);
      return;
    }

    // If any record found, username is taken
    if (existingUser && existingUser.length > 0) {
      setUsername(''); // Clears only the username field
      setErrorText('Username taken'); // Show the error
      return;
    }

    // 2) If available, proceed to sign up
    const { error } = await signUp(email, password, { display_name: username });
    if (error) {
      if (error.message.includes('contain at least')) {
        setErrorText('Password must contain one uppercase letter, one lowercase letter, and one number');
        return;
      }
      setErrorText(error.message);
      return;
    }

    // 3) If successful, navigate or show success
    navigation.navigate('Home' as never);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.header}>Create an account</Text>
      <View style={styles.textRow}>
        <Text style={styles.subText}>
          Already have an account?{' '}
          <Text style={styles.linkText} onPress={() => navigation.navigate('Login' as never)}>
            Sign in
          </Text>
        </Text>
      </View>

      {!!errorText && <Text style={styles.error}>{errorText}</Text>}

      <View style={styles.inputContainer}>
        <Text style={styles.inputLabel}>Username</Text>
        <TextInput
          style={styles.input}
          placeholder=""
          autoCapitalize="none"
          value={username}
          onChangeText={setUsername}
        />
      </View>

      <View style={styles.inputContainer}>
        <Text style={styles.inputLabel}>Email address</Text>
        <TextInput
          style={styles.input}
          placeholder=""
          autoCapitalize="none"
          keyboardType="email-address"
          value={email}
          onChangeText={setEmail}
        />
      </View>

      <View style={styles.inputContainer}>
        <Text style={styles.inputLabel}>Password</Text>
        <TextInput
          style={styles.input}
          placeholder=""
          secureTextEntry
          value={password}
          onChangeText={setPassword}
        />
      </View>

      <View style={styles.inputContainer}>
        <Text style={styles.inputLabel}>Confirm password</Text>
        <TextInput
          style={styles.input}
          placeholder=""
          secureTextEntry
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          returnKeyType="done"
          onSubmitEditing={handleRegister}
        />
      </View>

      <TouchableOpacity style={styles.button} onPress={handleRegister}>
        <Text style={styles.buttonText}>Sign Up</Text>
      </TouchableOpacity>
    </View>
  );
}

// Your existing styles or as shown before
const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    backgroundColor: '#F8F6F2',
    paddingHorizontal: 20,
  },
  header: {
    fontSize: 28,
    fontWeight: 'bold',
    color: colors.oxblood,
    marginBottom: 10,
  },
  textRow: {
    flexDirection: 'row',
    marginBottom: 30,
  },
  subText: {
    fontSize: 16,
    color: '#666',
  },
  linkText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: colors.camel,
  },
  inputContainer: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 16,
    color: '#000',
    marginBottom: 5,
  },
  input: {
    borderBottomWidth: 1,
    borderColor: '#AAA',
    paddingVertical: 8,
    fontSize: 16,
    color: '#000',
  },
  button: {
    backgroundColor: colors.coffee,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 20,
  },
  buttonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  error: {
    color: 'red',
    marginBottom: 10,
    fontSize: 14,
  },
});

