import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import { useAuth } from '../AuthProvider';
import { useNavigation } from '@react-navigation/native';
import colors from '@/app/assets/colors';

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
      setErrorText("Passwords do not match");
      return;
    }

    const { error } = await signUp(email, password);
    if (error) {
      setErrorText(error.message);
    }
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
          autoCapitalize="words"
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
        />
      </View>

      <TouchableOpacity style={styles.button} onPress={handleRegister}>
        <Text style={styles.buttonText}>Sign Up</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    backgroundColor: '#F8F6F2', // Soft off-white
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
    color: colors.camel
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
