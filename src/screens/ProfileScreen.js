import {nextPlan} from '../utils/companion'
import {useWords} from '../training/language';
import {providerLogin} from '../services/social'
import {auth} from '../config/firebase'
import {confirmAction} from '../training/confirm'
import {clearProfile} from '../context/clearProfile';
import React, { useMemo, useState } from 'react';
import CustomText from '../components/CustomText';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, Modal, TextInput, ActivityIndicator, Switch } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { useOnboarding } from '../context/OnboardingContext';
import { useWorkoutLog } from '../context/WorkoutLogContext';
import { useFoodLog } from '../context/FoodLogContext';

export default function ProfileScreen({ navigation }) {
    const { theme, isDarkMode, toggleTheme } = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const { currentUser, logout, deleteUserAccount } = useAuth();
    const { prefs,updatePrefs } = useOnboarding();
    const { logs, calculateStreak, importGuest } = useWorkoutLog();
    const { getLatestWeight } = useFoodLog();

    const streak = calculateStreak();
    const totalWorkouts = logs.length;

    const userName = currentUser?.displayName || currentUser?.email?.split('@')[0] || 'User';
    const email = currentUser?.email || 'Saved on this device';
    const currentWeight = getLatestWeight(prefs.weight || '70');
    const hasPlan = !!prefs.generatedPlan;
    const [isDeleting, setIsDeleting] = useState(false);
    const [showPasswordPrompt, setShowPasswordPrompt] = useState(false);
    const [password, setPassword] = useState('');

    const [importMessage,report]=useState('')
    const handleDeleteAccount = () => {
        confirmAction(
            "Delete Account",
            "Are you sure you want to delete your account? This action is permanent and cannot be undone.",
            [
                { text: "Cancel", style: "cancel" },
                {
                    text: "Delete",
                    style: "destructive",
                    onPress: async() => {
                      const providers=auth.currentUser?.providerData||[]
                      if(providers.some(p=>p.providerId==='password'))return setShowPasswordPrompt(true)
                      try{
                        setIsDeleting(true)
                        await providerLogin(providers[0].providerId,true)
                        await deleteUserAccount()
                      }catch{report('Could not verify this account for deletion.')}finally{setIsDeleting(false)}
                    }
                }
            ]
        );
    };

    const confirmDelete = async () => {
        if (!password) {
            Alert.alert("Error", "Please enter your password.");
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
            Alert.alert("Error", "Incorrect password. Could not delete account.");
        } finally {
            setIsDeleting(false);
        }
    };

    return (
        <View style={[styles.container, { backgroundColor: theme.background }]}>
            <SafeAreaView edges={['top']} style={{ flex: 1 }}>
                <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
                    {/* Profile Header */}
                    <View style={styles.profileCard}>
                        <LinearGradient colors={theme.gradient.primary} style={styles.avatar}>
                            <Ionicons name="person" size={32} color={isDarkMode ? '#000' : '#FFF'} />
                        </LinearGradient>
                        <CustomText style={[styles.name, { color: theme.textPrimary }]}>{userName}</CustomText>
                        <CustomText style={[styles.email, { color: theme.textSecondary }]}>{email}</CustomText>
                        <View style={[styles.planBadge, { backgroundColor: theme.primary + '18', borderColor: theme.primary + '30' }]}>
                            <Ionicons name={hasPlan ? "star" : "diamond-outline"} size={14} color={theme.primary} />
                            <CustomText style={[styles.planText, { color: theme.primary }]}>  {'Free access'}</CustomText>
                        </View>
                    </View>

                    {/* Stats */}
                    <View style={styles.statsRow}>
                        <StatCard label="Workouts" value={totalWorkouts.toString()} icon="barbell-outline" color="#5C6BC0" theme={theme} />
                        <StatCard label="Streak" value={`${streak.dailyStreak}d`} icon="flame-outline" color="#FF7043" theme={theme} />
                        <StatCard label="Weight" value={!getLatestWeight(null)&&currentUser.guest?'—':Number(currentWeight).toFixed(1)+'kg'} icon="scale-outline" color="#29B6F6" theme={theme} />
                    </View>

                    <MenuItem icon="layers-outline" label="Programs & routines" color={theme.primary} onPress={()=>navigation.navigate('Workout')} theme={theme}/>
<MenuItem icon="restaurant-outline" label="Nutrition" color={theme.primary} onPress={()=>navigation.navigate('Diet')} theme={theme}/>
{!currentUser.guest&&<MenuItem icon="download-outline" label="Import guest workouts" color={theme.primary} theme={theme} onPress={()=>confirmAction('Copy guest workouts?', 'Only proceed if this device’s guest workouts are yours. Existing entries and the guest copy will be kept.',[{text:'Cancel'},{text:'Import',onPress:async()=>{try{report((await importGuest())+' workouts added.')}catch{report('Import failed. Please retry.')}}}])}/>}
{!!importMessage&&<CustomText style={{color:theme.textPrimary}}>{importMessage}</CustomText>}
<MenuItem icon="sparkles-outline" label="Training review & coaching" color={theme.primary} onPress={()=>navigation.navigate('Coach')} theme={theme}/>
<MenuItem icon="language-outline" label={'Menus & voice · '+({hi:'हिन्दी',es:'Español'}[prefs.language]||'English')} color={theme.primary} theme={theme} onPress={()=>updatePrefs({language:prefs.language==='es'?'hi':prefs.language==='hi'?'en':'es'})}/>
<MenuItem icon="people-outline" label="Invite a training partner" color={theme.primary} onPress={()=>navigation.navigate('Exchange',{days:nextPlan(prefs,logs).days,invite:true})} theme={theme}/>
<MenuItem icon="watch-outline" label="Connections" color={theme.primary} onPress={()=>navigation.navigate('ConnectedDevices')} theme={theme}/>
<MenuItem icon="analytics-outline" label="Measurements & calendar" color={theme.primary} onPress={()=>navigation.navigate('Journal')} theme={theme}/>
<MenuItem icon="volume-high-outline" label={'Rest voice alert · '+(prefs.sound?'On':'Off')} color={theme.primary} onPress={()=>updatePrefs({sound:!prefs.sound})} theme={theme}/>
<MenuItem icon="videocam-outline" label={'Prefer human demos · '+(prefs.human?'On':'Off')} color={theme.primary} onPress={()=>updatePrefs({human:!prefs.human})} theme={theme}/>
<MenuItem icon="notifications-outline" label="Workout reminders" color={theme.primary} onPress={()=>navigation.navigate('Notifications')} theme={theme}/>
<MenuItem icon="timer-outline" label={'Start countdown · '+(prefs.countdown?'On':'Off')} color={theme.primary} onPress={()=>updatePrefs({countdown:!prefs.countdown})} theme={theme}/>
<MenuItem icon="barbell-outline" label={'Lifting units · '+(prefs.lb?'lb':'kg')} color={theme.primary} onPress={()=>updatePrefs({lb:!prefs.lb})} theme={theme}/>
{/* Settings */}
                    <CustomText style={[styles.section, { color: theme.textPrimary }]}>Settings</CustomText>
                    <View style={[styles.menuItem, { backgroundColor: theme.cardBg, borderColor: theme.border }]}>
                        <LinearGradient colors={[isDarkMode ? '#FFA72625' : '#FFA72615', isDarkMode ? '#FFA72608' : '#FFA72605']} style={styles.menuIcon}>
                            <Ionicons name={isDarkMode ? "moon" : "sunny"} size={18} color="#FFA726" />
                        </LinearGradient>
                        <CustomText style={[styles.menuLabel, { color: theme.textPrimary }]}>Appearance</CustomText>
                        <CustomText style={{ color: theme.textTertiary, fontSize: 12, fontWeight: '600', marginRight: 8 }}>{isDarkMode ? 'Dark' : 'Light'}</CustomText>
                        <Switch
                            value={!isDarkMode}
                            onValueChange={toggleTheme}
                            trackColor={{ false: theme.borderLight, true: theme.primary + '40' }}
                            thumbColor={isDarkMode ? '#666' : theme.primary}
                        />
                    </View>
                    {!currentUser.guest&&<MenuItem icon="person-outline" label="Edit Profile" color="#5C6BC0" onPress={() => navigation.navigate('EditProfile')} theme={theme} />}
                    <MenuItem icon="fitness-outline" label="Goals & Targets" color={theme.primary} onPress={() => navigation.navigate('GoalSelection')} theme={theme} />
                    <MenuItem icon="restaurant-outline" label="Dietary Preferences" color="#26A69A" onPress={() => navigation.navigate('DietaryPreferences')} theme={theme} />

                    <CustomText style={[styles.section, { color: theme.textPrimary }]}>Support</CustomText>
                    <MenuItem icon="help-circle-outline" label="Help Center" color="#78909C" onPress={() => navigation.navigate('HelpCenter')} theme={theme} />

                    <TouchableOpacity style={styles.logoutBtn} onPress={logout}>
                        <Ionicons name="log-out-outline" size={20} color="#EF5350" />
                        <CustomText style={styles.logoutText}>Log Out</CustomText>
                    </TouchableOpacity>

                    <CustomText style={[styles.section, { color: '#EF5350', marginTop: 40 }]}>Danger Zone</CustomText>
                    <TouchableOpacity
                        style={[styles.logoutBtn, { backgroundColor: 'transparent', borderColor: 'rgba(239,82,80,0.1)' }]}
                        onPress={currentUser.guest?()=>confirmAction('Erase guest history?', 'This removes your local guest workouts and preferences.',[{text:'Cancel'},{text:'Erase',style:'destructive',onPress:async()=>{await clearProfile(currentUser.uid);logout()}}]):handleDeleteAccount}
                        disabled={isDeleting}
                    >
                        <CustomText style={[styles.logoutText, { fontSize: 13, opacity: 0.8 }]}>{currentUser.guest?'Erase guest data':'Permanently Delete Account'}</CustomText>
                    </TouchableOpacity>

                    <View style={{ height: 100 }} />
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

                        <View style={styles.modalActions}>
                            <TouchableOpacity
                                style={[styles.modalBtn, { backgroundColor: theme.cardBg }]}
                                onPress={() => { setShowPasswordPrompt(false); setPassword(''); }}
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

function StatCard({ label, value, icon, color, theme }) {
    const styles = getStyles(theme);
    return (
        <LinearGradient colors={[color + '20', color + '05']} style={[styles.statCard, { borderColor: theme.border }]}>
            <Ionicons name={icon} size={18} color={color} />
            <CustomText style={[styles.statValue, { color: theme.textPrimary }]}>{value}</CustomText>
            <CustomText style={[styles.statLabel, { color: theme.textTertiary }]}>{label}</CustomText>
        </LinearGradient>
    );
}

function MenuItem({ icon, label, color, onPress, theme }) {
    const tr=useWords()
    const styles = getStyles(theme);
    return (
        <TouchableOpacity style={[styles.menuItem, { backgroundColor: theme.cardBg, borderColor: theme.border }]} onPress={onPress}>
            <LinearGradient colors={[color + '25', color + '08']} style={styles.menuIcon}>
                <Ionicons name={icon} size={18} color={color} />
            </LinearGradient>
            <CustomText style={[styles.menuLabel, { color: theme.textPrimary }]}>{tr(label)}</CustomText>
            <Ionicons name="chevron-forward" size={16} color={theme.textTertiary} />
        </TouchableOpacity>
    );
}

const getStyles = (theme) => StyleSheet.create({
    container: { flex: 1, backgroundColor: theme.background },
    body: { paddingHorizontal: 24, paddingTop: 16, paddingBottom: 100 },
    profileCard: { alignItems: 'center', paddingTop: 16 },
    avatar: { width: 80, height: 80, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
    name: { fontSize: 24, color: theme.textPrimary, marginTop: 16, letterSpacing: -0.3, fontFamily: 'Lexend_700Bold' },
    email: { fontSize: 13, color: theme.textSecondary, marginTop: 4 },
    planBadge: {
        flexDirection: 'row', alignItems: 'center', marginTop: 12,
        paddingHorizontal: 14, paddingVertical: 6, borderRadius: 10,
        backgroundColor: 'rgba(57,255,20,0.1)', borderWidth: 1, borderColor: 'rgba(57,255,20,0.2)',
    },
    planText: { color: theme.primary, fontSize: 12, fontFamily: 'Lexend_600SemiBold' },
    statsRow: { flexDirection: 'row', gap: 10, marginTop: 28 },
    statCard: {
        flex: 1, alignItems: 'center', borderRadius: 20, paddingVertical: 18,
        borderWidth: 1, borderColor: theme.border,
    },
    statValue: { fontSize: 24, color: theme.textPrimary, marginTop: 8, fontFamily: 'Lexend_700Bold' },
    statLabel: { fontSize: 10, color: theme.textTertiary, marginTop: 4, fontFamily: 'Lexend_600SemiBold' },
    section: { fontSize: 13, color: theme.textPrimary, fontWeight: '800', letterSpacing: 1, marginTop: 32, marginBottom: 14, textTransform: 'uppercase', fontFamily: 'Lexend_700Bold' },
    menuItem: {
        flexDirection: 'row', alignItems: 'center', backgroundColor: theme.cardBg,
        borderRadius: 16, padding: 14, marginBottom: 6, borderWidth: 1, borderColor: theme.border,
    },
    menuIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginRight: 14 },
    menuLabel: { flex: 1, fontSize: 14, color: theme.textPrimary, fontFamily: 'Lexend_500Medium' },
    logoutBtn: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
        marginTop: 32, paddingVertical: 16, borderRadius: 16,
        borderWidth: 1, borderColor: 'rgba(239,82,80,0.3)', backgroundColor: 'rgba(239,82,80,0.06)',
    },
    logoutText: { color: '#EF5350', fontSize: 15, marginLeft: 10, fontFamily: 'Lexend_600SemiBold' },
    // Modal Styles
    modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'center', alignItems: 'center', padding: 24 },
    modalContent: { backgroundColor: theme.cardBg, borderRadius: 24, padding: 24, width: '100%', borderWidth: 1, borderColor: theme.border },
    modalTitle: { fontSize: 18, color: theme.textPrimary, marginBottom: 8, fontFamily: 'Lexend_700Bold' },
    modalText: { fontSize: 13, color: theme.textSecondary, marginBottom: 20, lineHeight: 20 },
    inputWrapper: {
        flexDirection: 'row', alignItems: 'center', backgroundColor: theme.background,
        borderWidth: 1, borderColor: theme.border, borderRadius: 16, paddingHorizontal: 16, height: 56, marginBottom: 24
    },
    input: { flex: 1, color: theme.textPrimary, fontSize: 16, marginLeft: 12, fontFamily: 'Lexend_500Medium' },
    modalActions: { flexDirection: 'row', gap: 12 },
    modalBtn: { flex: 1, height: 50, borderRadius: 14, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: theme.border },
    modalBtnTextCancel: { color: theme.textPrimary, fontSize: 15, fontFamily: 'Lexend_500Medium' },
    modalBtnTextDelete: { color: theme.textPrimary, fontSize: 15, fontFamily: 'Lexend_700Bold' },
});
