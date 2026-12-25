import { Sync } from '../nutrition/Sync';
import Sheet from '../training/Sheet';
import { sendEmailVerification } from 'firebase/auth';
import { Reveal, Button, Label, line } from '../training/ui';
import { nextPlan } from '../utils/companion';
import { useWords } from '../training/language';
import { providerLogin } from '../services/social';
import { auth } from '../config/firebase';
import { confirmAction } from '../training/confirm';
import { clearProfile } from '../context/clearProfile';
import React, { useMemo, useState } from 'react';
import CustomText from '../components/CustomText';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  TextInput,
  ActivityIndicator,
  Switch,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { useOnboarding } from '../context/OnboardingContext';
import { useFoodLog } from '../context/FoodLogContext';
import { useWorkoutLog } from '../context/WorkoutLogContext';

export default function ProfileScreen({ navigation }) {
  const tr = useWords();
  const { theme, isDarkMode, toggleTheme } = useTheme();
  const styles = useMemo(() => getStyles(theme), [theme]);
  const { currentUser, logout, deleteUserAccount } = useAuth();
  const { prefs, updatePrefs } = useOnboarding();
  const { logs, importGuest } = useWorkoutLog();

  const activeMinutes = Math.round(
    logs.reduce((n, l) => n + Number(l.durationSeconds ?? (l.durationMin || 0) * 60), 0) / 60,
  );
  const records = new Set(
    logs.flatMap((l) =>
      (l.exercisesList || [])
        .filter(
          (e) =>
            Array.isArray(e.sets) && e.sets.some((s) => s.kind !== 'Warm-up' && Number(s.weight) > 0),
        )
        .map((e) => e.name),
    ),
  ).size;
  const totalWorkouts = logs.length;

  const { options } = useFoodLog();
  const userName =
    options.profile?.nickname || currentUser?.displayName || currentUser?.email?.split('@')[0] || 'User';
  const email = currentUser?.email || 'Saved on this device';

  const [syncOpen, showSync] = useState(false);
  const [verified, verify] = useState(currentUser?.emailVerified);
  const [pending, setPending] = useState(false);
  const [notice, notify] = useState('');
  async function verification(resend) {
    if (pending || currentUser.guest) return;
    setPending(true);
    try {
      if (resend) {
        await sendEmailVerification(currentUser);
        notify('Check your inbox for a verification link.');
      } else {
        await currentUser.reload();
        await currentUser.getIdToken(true);
        verify(currentUser.emailVerified);
        notify(currentUser.emailVerified ? 'Email verified.' : 'Open the link in your email first.');
      }
    } catch {
      notify('Could not verify your email. Please try again later.');
    } finally {
      setPending(false);
    }
  }
  const [deleteError, showError] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const [showPasswordPrompt, setShowPasswordPrompt] = useState(false);
  const [password, setPassword] = useState('');

  const [importMessage, report] = useState('');
  const handleDeleteAccount = () => {
    confirmAction(
      'Delete Account',
      'Are you sure you want to delete your account? This action is permanent and cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            const providers = auth.currentUser?.providerData || [];
            if (providers.some((p) => p.providerId === 'password')) return setShowPasswordPrompt(true);
            try {
              setIsDeleting(true);
              await providerLogin(providers[0].providerId, true);
              await deleteUserAccount();
            } catch {
              report('Could not verify this account for deletion.');
            } finally {
              setIsDeleting(false);
            }
          },
        },
      ],
    );
  };

  const confirmDelete = async () => {
    if (!password) {
      showError('Enter your password.');
      return;
    }

    try {
      setIsDeleting(true);
      await deleteUserAccount(password);
      setShowPasswordPrompt(false);
      // The AuthContext will switch the navigator on success
    } catch (error) {
      console.error(error);
      // Usually 'auth/wrong-password' or 'auth/invalid-credential'
      showError('Could not delete the account. Check your password and connection.');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <SafeAreaView edges={['top']} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
          <View style={{ ...line, marginBottom: 22 }}>
            <Label size={29} bold style={{ flex: 1 }}>
              {tr('Profile')}
            </Label>
            <View
              style={{
                ...line,
                gap: 6,
                backgroundColor: theme.primary + '18',
                borderRadius: 14,
                paddingHorizontal: 11,
                paddingVertical: 7,
              }}
            >
              <Ionicons name="checkmark-circle" size={16} color={theme.primary} />
              <Label bold color={theme.primary} size={12}>
                Free access
              </Label>
            </View>
          </View>
          <Reveal style={{ ...line, gap: 15 }}>
            <LinearGradient
              colors={theme.gradient.primary}
              style={{
                height: 64,
                width: 64,
                borderRadius: 22,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {currentUser.guest ? (
                <Ionicons name="person" color={theme.onPrimary} size={27} />
              ) : (
                <Label color={theme.onPrimary} size={26} bold>
                  {userName[0].toUpperCase()}
                </Label>
              )}
            </LinearGradient>
            <View style={{ flex: 1, gap: 4 }}>
              <Label size={22} bold>
                {userName}
              </Label>
              <Label size={13} muted>
                {email}
              </Label>
            </View>
            {!currentUser.guest && (
              <Button
                label="Edit Profile"
                icon="create-outline"
                onPress={() => navigation.navigate('EditProfile')}
              />
            )}
          </Reveal>
          {verified && !currentUser.guest && (
            <Button style={{ marginTop: 16 }} icon="cloud-done-outline" onPress={() => showSync(true)}>
              Cloud sync
            </Button>
          )}
          {syncOpen && (
            <Sheet title="Cloud sync" close={() => showSync(false)}>
              <Sync />
            </Sheet>
          )}
          {currentUser.guest && auth && (
            <Button
              style={{ marginTop: 16 }}
              icon="cloud-outline"
              onPress={() =>
                confirmAction(
                  'Continue to sign in?',
                  'Your guest diary stays on this device. Sign in to sync records saved under your account.',
                  [{ text: 'Cancel' }, { text: 'Continue', onPress: logout }],
                )
              }
            >
              Sign in for cloud sync
            </Button>
          )}
          {!currentUser.guest && !verified && (
            <View style={{ gap: 10, paddingTop: 16 }}>
              <Label muted>Verify your email to sync your diary and join group check-ins.</Label>
              <View style={line}>
                <Button disabled={pending} onPress={() => verification(true)}>
                  Resend link
                </Button>
                <Button disabled={pending} active onPress={() => verification(false)}>
                  Check status
                </Button>
              </View>
            </View>
          )}
          {!!notice && (
            <Label style={{ marginTop: 10 }} color={theme.primary}>
              {notice}
            </Label>
          )}
          <View style={[styles.group, { flexDirection: 'row', marginTop: 20, paddingVertical: 16 }]}>
            {[
              [totalWorkouts, 'Workouts'],
              [records, 'Records'],
              [Math.floor(activeMinutes / 60) + 'h ' + (activeMinutes % 60) + 'm', 'Active time'],
            ].map(([v, l], i) => (
              <View
                key={l}
                style={{
                  flex: 1,
                  alignItems: 'center',
                  gap: 4,
                  borderLeftWidth: i ? 1 : 0,
                  borderColor: theme.border,
                }}
              >
                <Ionicons
                  name={['barbell-outline', 'trophy-outline', 'time-outline'][i]}
                  color={[theme.primary, theme.warning, theme.accent][i]}
                  size={19}
                />
                <Label size={19} bold>
                  {v}
                </Label>
                <Label size={12} muted>
                  {l}
                </Label>
              </View>
            ))}
          </View>
          <Label bold size={18} style={{ marginTop: 23, marginBottom: 10 }}>
            Training
          </Label>
          <View style={styles.group}>
            <MenuItem
              icon="layers-outline"
              label="Programs & routines"
              color={theme.primary}
              onPress={() => navigation.navigate('Workout')}
              theme={theme}
            />
            <MenuItem
              icon="restaurant-outline"
              label="Nutrition settings"
              color={theme.primary}
              onPress={() => navigation.navigate('FoodSettings')}
              theme={theme}
            />
            <MenuItem
              icon="sparkles-outline"
              label="Training review & coaching"
              color={theme.primary}
              onPress={() => navigation.navigate('Coach')}
              theme={theme}
            />
            <MenuItem
              icon="analytics-outline"
              label="Measurements & calendar"
              color={theme.primary}
              onPress={() => navigation.navigate('Journal')}
              theme={theme}
            />
            <MenuItem
              icon="people-outline"
              label="Invite a training partner"
              color={theme.primary}
              onPress={() =>
                navigation.navigate('Exchange', { days: nextPlan(prefs, logs).days, invite: true })
              }
              theme={theme}
            />
          </View>
          <Label bold size={18} style={{ marginTop: 23, marginBottom: 10 }}>
            Preferences
          </Label>
          <View style={styles.group}>
            <MenuItem
              icon="notifications-outline"
              label="Workout reminders"
              color={theme.primary}
              onPress={() => navigation.navigate('Notifications')}
              theme={theme}
            />
            <MenuItem
              icon="timer-outline"
              label={'Start countdown · ' + (prefs.countdown ? 'On' : 'Off')}
              color={theme.primary}
              onPress={() => updatePrefs({ countdown: !prefs.countdown })}
              theme={theme}
            />
            <MenuItem
              icon="volume-high-outline"
              label={'Rest voice alert · ' + (prefs.sound ? 'On' : 'Off')}
              color={theme.primary}
              onPress={() => updatePrefs({ sound: !prefs.sound })}
              theme={theme}
            />
            <MenuItem
              icon="videocam-outline"
              label={'Prefer human demos · ' + (prefs.human ? 'On' : 'Off')}
              color={theme.primary}
              onPress={() => updatePrefs({ human: !prefs.human })}
              theme={theme}
            />
            <MenuItem
              icon="barbell-outline"
              label={'Lifting units · ' + (prefs.lb ? 'lb' : 'kg')}
              color={theme.primary}
              onPress={() => updatePrefs({ lb: !prefs.lb })}
              theme={theme}
            />
            <MenuItem
              icon="fitness-outline"
              label="Goals & Targets"
              color={theme.primary}
              onPress={() => navigation.navigate('GoalSelection')}
              theme={theme}
            />
          </View>
          <Label bold size={18} style={{ marginTop: 23, marginBottom: 10 }}>
            Settings
          </Label>
          <View style={styles.group}>
            <View
              style={[styles.menuItem, { backgroundColor: theme.cardBg, borderColor: theme.border }]}
            >
              <LinearGradient
                colors={[isDarkMode ? '#FFA72625' : '#FFA72615', isDarkMode ? '#FFA72608' : '#FFA72605']}
                style={styles.menuIcon}
              >
                <Ionicons name={isDarkMode ? 'moon' : 'sunny'} size={18} color="#FFA726" />
              </LinearGradient>
              <CustomText style={[styles.menuLabel, { color: theme.textPrimary }]}>
                Appearance
              </CustomText>
              <CustomText
                style={{ color: theme.textTertiary, fontSize: 12, fontWeight: '600', marginRight: 8 }}
              >
                {isDarkMode ? 'Dark' : 'Light'}
              </CustomText>
              <Switch
                accessibilityLabel="Light mode"
                value={!isDarkMode}
                onValueChange={toggleTheme}
                trackColor={{ false: theme.borderLight, true: theme.primary + '40' }}
                thumbColor={isDarkMode ? '#666' : theme.primary}
              />
            </View>
            <MenuItem
              icon="language-outline"
              label={'Menus & voice · ' + ({ hi: 'हिन्दी', es: 'Español' }[prefs.language] || 'English')}
              color={theme.primary}
              theme={theme}
              onPress={() =>
                updatePrefs({
                  language: prefs.language === 'es' ? 'hi' : prefs.language === 'hi' ? 'en' : 'es',
                })
              }
            />
            <MenuItem
              icon="watch-outline"
              label="Connections"
              color={theme.primary}
              onPress={() => navigation.navigate('ConnectedDevices')}
              theme={theme}
            />
            {!currentUser.guest && (
              <MenuItem
                icon="download-outline"
                label="Import guest workouts"
                color={theme.primary}
                theme={theme}
                onPress={() =>
                  confirmAction(
                    'Copy guest workouts?',
                    'Only proceed if this device’s guest workouts are yours. Existing entries and the guest copy will be kept.',
                    [
                      { text: 'Cancel' },
                      {
                        text: 'Import',
                        onPress: async () => {
                          try {
                            report((await importGuest()) + ' workouts added.');
                          } catch {
                            report('Import failed. Please retry.');
                          }
                        },
                      },
                    ],
                  )
                }
              />
            )}
            <MenuItem
              icon="restaurant-outline"
              label="Dietary Preferences"
              color="#26A69A"
              onPress={() => navigation.navigate('DietaryPreferences')}
              theme={theme}
            />
            <MenuItem
              icon="help-circle-outline"
              label="Help Center"
              color="#78909C"
              onPress={() => navigation.navigate('HelpCenter')}
              theme={theme}
            />
          </View>
          {!!importMessage && <Label style={{ marginTop: 12 }}>{importMessage}</Label>}
          <TouchableOpacity style={styles.logoutBtn} onPress={logout}>
            <Ionicons name="log-out-outline" size={20} color={theme.error} />
            <CustomText style={styles.logoutText}>Log Out</CustomText>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.logoutBtn,
              { marginTop: 12, backgroundColor: 'transparent', borderColor: 'rgba(239,82,80,0.1)' },
            ]}
            onPress={
              currentUser.guest
                ? () =>
                    confirmAction(
                      'Erase guest history?',
                      'This removes your local guest workouts and preferences.',
                      [
                        { text: 'Cancel' },
                        {
                          text: 'Erase',
                          style: 'destructive',
                          onPress: async () => {
                            await clearProfile(currentUser.uid);
                            logout();
                          },
                        },
                      ],
                    )
                : handleDeleteAccount
            }
            disabled={isDeleting}
          >
            <CustomText style={[styles.logoutText, { fontSize: 13, opacity: 0.8 }]}>
              {currentUser.guest ? 'Erase guest data' : 'Permanently Delete Account'}
            </CustomText>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>

      {/* Password Verification Modal for Account Deletion */}
      <Modal
        visible={showPasswordPrompt}
        transparent={true}
        animationType="fade"
        onRequestClose={() => !isDeleting && setShowPasswordPrompt(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <CustomText style={styles.modalTitle}>Verify Password</CustomText>
            <CustomText style={styles.modalText}>
              For your security, please enter your password to permanently delete your account.
            </CustomText>

            <View style={styles.inputWrapper}>
              <Ionicons name="lock-closed-outline" size={20} color={theme.textTertiary} />
              <TextInput
                style={styles.input}
                placeholder="Your password"
                placeholderTextColor={theme.textTertiary}
                secureTextEntry
                value={password}
                onChangeText={setPassword}
                autoCapitalize="none"
              />
            </View>

            {!!deleteError && <Label color={theme.error}>{deleteError}</Label>}
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalBtn, { backgroundColor: theme.cardBg }]}
                onPress={() => {
                  setShowPasswordPrompt(false);
                  setPassword('');
                }}
                disabled={isDeleting}
              >
                <CustomText style={styles.modalBtnTextCancel}>Cancel</CustomText>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalBtn, { backgroundColor: '#EF5350' }]}
                onPress={confirmDelete}
                disabled={isDeleting}
              >
                {isDeleting ? (
                  <ActivityIndicator size="small" color={theme.textPrimary} />
                ) : (
                  <CustomText style={styles.modalBtnTextDelete}>Delete</CustomText>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function MenuItem({ icon, label, color, onPress, theme }) {
  const tr = useWords();
  const styles = getStyles(theme);
  return (
    <TouchableOpacity accessibilityRole="button" style={styles.menuItem} onPress={onPress}>
      <LinearGradient colors={[color + '25', color + '08']} style={styles.menuIcon}>
        <Ionicons name={icon} size={18} color={color} />
      </LinearGradient>
      <CustomText style={[styles.menuLabel, { color: theme.textPrimary }]}>{tr(label)}</CustomText>
      <Ionicons name="chevron-forward" size={16} color={theme.textTertiary} />
    </TouchableOpacity>
  );
}

const getStyles = (theme) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: theme.background },
    body: {
      paddingHorizontal: 18,
      paddingTop: 16,
      paddingBottom: 30,
      width: '100%',
      maxWidth: 700,
      alignSelf: 'center',
    },
    group: {
      overflow: 'hidden',
      borderRadius: 21,
      backgroundColor: theme.surface,
      borderColor: theme.border,
      borderWidth: 1,
    },
    menuItem: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: theme.cardBg,
      paddingHorizontal: 14,
      paddingVertical: 11,
      minHeight: 58,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderColor: theme.border,
    },
    menuIcon: {
      width: 34,
      height: 34,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: 11,
    },
    menuLabel: { flex: 1, fontSize: 14, color: theme.textPrimary, fontFamily: 'Manrope_500Medium' },
    logoutBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: 32,
      paddingVertical: 16,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: 'rgba(239,82,80,0.3)',
      backgroundColor: 'rgba(239,82,80,0.06)',
    },
    logoutText: { color: theme.error, fontSize: 15, marginLeft: 10, fontFamily: 'Manrope_600SemiBold' },
    // Modal Styles
    modalOverlay: {
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.7)',
      justifyContent: 'center',
      alignItems: 'center',
      padding: 24,
    },
    modalContent: {
      backgroundColor: theme.cardBg,
      borderRadius: 24,
      padding: 24,
      width: '100%',
      borderWidth: 1,
      borderColor: theme.border,
    },
    modalTitle: {
      fontSize: 18,
      color: theme.textPrimary,
      marginBottom: 8,
      fontFamily: 'Manrope_700Bold',
    },
    modalText: { fontSize: 13, color: theme.textSecondary, marginBottom: 20, lineHeight: 20 },
    inputWrapper: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: theme.background,
      borderWidth: 1,
      borderColor: theme.border,
      borderRadius: 16,
      paddingHorizontal: 16,
      height: 56,
      marginBottom: 24,
    },
    input: {
      flex: 1,
      color: theme.textPrimary,
      fontSize: 16,
      marginLeft: 12,
      fontFamily: 'Manrope_500Medium',
    },
    modalActions: { flexDirection: 'row', gap: 12 },
    modalBtn: {
      flex: 1,
      height: 50,
      borderRadius: 14,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: theme.border,
    },
    modalBtnTextCancel: { color: theme.textPrimary, fontSize: 15, fontFamily: 'Manrope_500Medium' },
    modalBtnTextDelete: { color: theme.textPrimary, fontSize: 15, fontFamily: 'Manrope_700Bold' },
  });
