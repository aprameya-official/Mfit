import React, { useState } from 'react';
import {
  View,
  TextInput,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  Modal,
  FlatList,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { sendPasswordResetEmail } from 'firebase/auth';
import { auth } from '../config/firebase';
import { COUNTRIES } from '../utils/countries';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { Page, Button, Label, line } from '../training/ui';
import SocialLogin from './SocialLogin';

function Field({ icon, label, ...props }) {
  const { theme: t } = useTheme();
  return (
    <View style={{ gap: 7 }}>
      <Label bold size={13}>
        {label}
      </Label>
      <View
        style={{
          ...line,
          backgroundColor: t.surface,
          borderColor: t.border,
          borderWidth: 1,
          borderRadius: 16,
          paddingHorizontal: 14,
        }}
      >
        <Ionicons name={icon} size={19} color={t.textSecondary} />
        <TextInput
          autoCapitalize="none"
          autoCorrect={false}
          accessibilityLabel={label}
          placeholderTextColor={t.textTertiary}
          style={{
            flex: 1,
            minWidth: 0,
            height: 54,
            fontSize: 16,
            fontFamily: 'Manrope_500Medium',
            color: t.textPrimary,
          }}
          {...props}
        />
      </View>
    </View>
  );
}
export default function AccountForm({ navigation, create = false }) {
  const { theme: t } = useTheme(),
    { guest, signup, login } = useAuth();
  const [name, setName] = useState(''),
    [email, setEmail] = useState(''),
    [password, setPassword] = useState(''),
    [country, select] = useState('United States'),
    [picker, open] = useState(false),
    [query, search] = useState('');
  const [busy, lock] = useState(false),
    [message, report] = useState(''),
    [sent, success] = useState(false),
    [show, toggle] = useState(false);
  async function submit(reset = false) {
    if (busy) return;
    success(false);
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return report('Enter a valid email address.');
    if (!reset && create && !name.trim()) return report('Enter your name.');
    if (!reset && (!password || (create && password.length < 6)))
      return report(create ? 'Choose a password with at least 6 characters.' : 'Enter your password.');
    lock(true);
    report('');
    try {
      if (reset) {
        await sendPasswordResetEmail(auth, email.trim());
        success(true);
        report('If an account matches, check your inbox for a reset link.');
      } else if (create) await signup(email.trim(), password, name.trim(), country);
      else await login(email.trim(), password);
    } catch (err) {
      const code = err.code?.split('/')[1];
      if (reset && code === 'user-not-found') {
        success(true);
        report('If an account matches, check your inbox for a reset link.');
      } else
        report(
          {
            'email-already-in-use': 'This email already has an account. Try signing in.',
            'invalid-email': 'Check your email address.',
            'weak-password': 'Choose a stronger password.',
            'network-request-failed': 'Check your connection and try again.',
            'invalid-credential': 'Check your email and password.',
            'wrong-password': 'Check your email and password.',
            'user-not-found': 'Check your email and password.',
            'too-many-requests': 'Please wait a few minutes before trying again.',
          }[code] || 'Account access is unavailable. You can still train as a guest.',
        );
    } finally {
      lock(false);
    }
  }
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Page title="MFIT" back={() => navigation.goBack()}>
        <View style={{ maxWidth: 460, alignSelf: 'center', width: '100%', gap: 16, paddingTop: 16 }}>
          <Label size={32} bold>
            {create ? 'Create your account' : 'Welcome back'}
          </Label>
          <Label muted size={15}>
            {create
              ? 'Keep your training preferences across devices. Workouts stay on this device.'
              : 'Sign in to continue your training plan.'}
          </Label>
          {create && (
            <Field
              icon="person-outline"
              label="Full name"
              placeholder="Your name"
              autoComplete="name"
              autoCapitalize="words"
              value={name}
              onChangeText={setName}
              maxLength={70}
            />
          )}
          <Field
            icon="mail-outline"
            label="Email"
            placeholder="you@example.com"
            keyboardType="email-address"
            autoComplete="email"
            value={email}
            onChangeText={setEmail}
          />
          <Field
            icon="lock-closed-outline"
            label="Password"
            placeholder={create ? 'At least 6 characters' : 'Enter your password'}
            secureTextEntry={!show}
            autoComplete={create ? 'new-password' : 'current-password'}
            value={password}
            onChangeText={setPassword}
            onSubmitEditing={() => submit()}
          />
          <View style={{ ...line, justifyContent: 'space-between' }}>
            <Pressable accessibilityRole="button" hitSlop={8} onPress={() => toggle(!show)} style={line}>
              <Ionicons
                name={show ? 'eye-off-outline' : 'eye-outline'}
                size={18}
                color={t.textSecondary}
              />
              <Label muted size={13}>
                {show ? 'Hide password' : 'Show password'}
              </Label>
            </Pressable>
            {!create && (
              <Pressable
                accessibilityRole="button"
                disabled={busy}
                hitSlop={8}
                onPress={() => submit(true)}
              >
                <Label bold color={t.primary} size={13}>
                  Forgot password?
                </Label>
              </Pressable>
            )}
          </View>
          {create && (
            <Button icon="earth-outline" onPress={() => open(true)}>
              {'Country · ' + country}
            </Button>
          )}
          {!!message && (
            <Label accessibilityRole="alert" color={sent ? t.primary : t.error}>
              {message}
            </Label>
          )}
          <Button primary disabled={busy} onPress={() => submit()}>
            {busy ? 'Please wait…' : create ? 'Create account' : 'Sign in'}
          </Button>
          <Button disabled={busy} onPress={() => navigation.replace(create ? 'Login' : 'SignUp')}>
            {create ? 'Sign in instead' : 'Create account'}
          </Button>
          <SocialLogin />
          <Pressable
            accessibilityRole="button"
            disabled={busy}
            onPress={() => guest(false)}
            style={{ padding: 12, alignItems: 'center' }}
          >
            <Label bold muted>
              Continue as guest
            </Label>
          </Pressable>
        </View>
      </Page>
      <Modal visible={picker} onRequestClose={() => open(false)} animationType="slide">
        <SafeAreaView style={{ flex: 1, backgroundColor: t.background, padding: 18, gap: 16 }}>
          <Button icon="close" onPress={() => open(false)}>
            Cancel
          </Button>
          <Field icon="search" label="Find country" value={query} onChangeText={search} />
          <FlatList
            keyboardShouldPersistTaps="handled"
            data={COUNTRIES.filter((c) => c.toLowerCase().includes(query.trim().toLowerCase()))}
            keyExtractor={(c) => c}
            renderItem={({ item }) => (
              <Pressable
                accessibilityRole="button"
                style={{ padding: 16 }}
                onPress={() => {
                  select(item);
                  search('');
                  open(false);
                }}
              >
                <Label bold color={country === item ? t.primary : t.textPrimary}>
                  {item}
                </Label>
              </Pressable>
            )}
          />
        </SafeAreaView>
      </Modal>
    </KeyboardAvoidingView>
  );
}
