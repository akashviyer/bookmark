import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { AuthProvider } from './AuthProvider';
import RootNavigator from './RootNavigator';

export default function App() {
  return (
    <AuthProvider>
      <StatusBar style="dark" />
      <RootNavigator />
    </AuthProvider>
  );
}
