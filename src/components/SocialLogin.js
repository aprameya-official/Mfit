import React, { useState } from 'react';
import { View } from 'react-native';
import { appleEnabled, googleEnabled, providerLogin } from '../services/social';
import { Button, Label } from '../training/ui';
export default function SocialLogin() {
  const [busy, lock] = useState(false),
    [error, notify] = useState('');
  if (!appleEnabled && !googleEnabled) return null;
  async function sign(id) {
    if (busy) return;
    lock(true);
    notify('');
    try {
      await providerLogin(id);
    } catch {
      notify('Sign-in did not finish. Try again or use email.');
    } finally {
      lock(false);
    }
  }
  return (
    <View style={{ gap: 10, paddingVertical: 16 }}>
      {appleEnabled && (
        <Button icon="logo-apple" disabled={busy} onPress={() => sign('apple.com')}>
          Sign in with Apple
        </Button>
      )}
      {googleEnabled && (
        <Button icon="logo-google" disabled={busy} onPress={() => sign('google.com')}>
          Sign in with Google
        </Button>
      )}
      {!!error && <Label>{error}</Label>}
    </View>
  );
}
