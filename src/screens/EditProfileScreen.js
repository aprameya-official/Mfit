import React, { useState, useMemo } from 'react';
import CustomText from '../components/CustomText';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, Alert, ActivityIndicator, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../theme/colors';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { useOnboarding } from '../context/OnboardingContext';
import { updateProfile, verifyBeforeUpdateEmail } from 'firebase/auth';
import { auth } from '../config/firebase';

const genders = [
    { label: 'Male', value: 'male', icon: 'male' },
    { label: 'Female', value: 'female', icon: 'female' },
    { label: 'Other', value: 'other', icon: 'transgender' },
];

export default function EditProfileScreen({ navigation }) {
    const { theme } = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const { currentUser } = useAuth();
    const { prefs, updatePrefs } = useOnboarding();

    const [name, setName] = useState(currentUser?.displayName || '');
    const [email, setEmail] = useState(currentUser?.email || '');
    const [gender, setGender] = useState(prefs.gender || 'female');
    const [age, setAge] = useState(prefs.age?.toString() || '');
    const [weight, setWeight] = useState(prefs.weight?.toString() || '');
    const [height, setHeight] = useState(prefs.height?.toString() || '');
    const [country, setCountry] = useState(prefs.country || '');
    const [message,notify]=useState('');
    const [loading, setLoading] = useState(false);

    // Sync state if prefs or currentUser populates after mount
    React.useEffect(() => {
        if (currentUser?.displayName) setName(currentUser.displayName);
        if (currentUser?.email) setEmail(currentUser.email);
        if (prefs?.gender) setGender(prefs.gender);
        if (prefs?.age) setAge(prefs.age.toString());
        if (prefs?.weight) setWeight(prefs.weight.toString());
        if (prefs?.height) setHeight(prefs.height.toString());
        if (prefs?.country) setCountry(prefs.country);
    }, [prefs, currentUser]);

    const handleSave = async () => {
        if (!name.trim()) {
            notify('Enter your name.');
            return;
        }

        try {
            setLoading(true);

            // 1. Update Profile in Firebase Auth
            if (auth.currentUser) {
                if (name !== currentUser.displayName) {
                    await updateProfile(auth.currentUser, { displayName: name });
                }
                if (email !== currentUser.email && email.trim() !== '') {
                    await verifyBeforeUpdateEmail(auth.currentUser, email.trim());
                }
            }

            // 2. Update Preferences in Context
            updatePrefs({
                gender,
                age: age.toString().replace(/[^0-9]/g, ''),
                weight: weight.toString().replace(/[^0-9.]/g, ''),
                height: height.toString().replace(/[^0-9.]/g, ''),
                country: country.trim()
            });

            if(email.trim() && email.trim() !== currentUser.email)notify('Open the link sent to your new email address to finish the change.');
            else navigation.goBack();
        } catch (error) {
            notify(error.code==='auth/requires-recent-login'?'Sign in again before changing your email.':'Could not save your changes. Check your details and connection.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <View style={styles.container}>
            <SafeAreaView style={{ flex: 1 }}>
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                        <Ionicons name="chevron-back" size={22} color={theme.textPrimary} />
                    </TouchableOpacity>
                    <CustomText style={styles.headerTitle}>Edit Profile</CustomText>
                    <View style={{ width: 40 }} />
                </View>

                <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>

                    <View style={styles.inputGroup}>
                        <CustomText style={styles.label}>FULL NAME</CustomText>
                        <View style={styles.inputWrapper}>
                            <Ionicons name="person-outline" size={20} color={theme.textTertiary} />
                            <TextInput
                                style={styles.input}
                                value={name}
                                onChangeText={setName}
                                placeholder="Enter your full name"
                                placeholderTextColor={theme.textTertiary}
                            />
                        </View>
                    </View>

                    <View style={styles.inputGroup}>
                        <CustomText style={styles.label}>EMAIL ADDRESS</CustomText>
                        <View style={styles.inputWrapper}>
                            <Ionicons name="mail-outline" size={20} color={theme.textTertiary} />
                            <TextInput
                                style={styles.input}
                                value={email}
                                onChangeText={setEmail}
                                placeholder="your@email.com"
                                keyboardType="email-address"
                                autoCapitalize="none"
                                placeholderTextColor={theme.textTertiary}
                            />
                        </View>
                        <CustomText style={styles.helperText}>Changing email may require recent login verification.</CustomText>
                    </View>

                    <View style={styles.inputGroup}>
                        <CustomText style={styles.label}>GENDER</CustomText>
                        <View style={styles.genderRow}>
                            {genders.map(g => {
                                const active = gender === g.value;
                                return (
                                    <TouchableOpacity key={g.value} style={[styles.genderBtn, active && styles.genderActive]} onPress={() => setGender(g.value)}>
                                        <Ionicons name={active ? g.icon : g.icon + "-outline"} size={24} color={active ? theme.primary : theme.textTertiary} />
                                        <CustomText style={[styles.genderText, active && styles.genderTextActive]}>{g.label}</CustomText>
                                    </TouchableOpacity>
                                );
                            })}
                        </View>
                    </View>

                    <View style={styles.inputGroup}>
                        <CustomText style={styles.label}>COUNTRY</CustomText>
                        <View style={styles.inputWrapper}>
                            <Ionicons name="globe-outline" size={20} color={theme.textTertiary} />
                            <TextInput
                                style={styles.input}
                                value={country}
                                onChangeText={setCountry}
                                placeholder="e.g. United States"
                                placeholderTextColor={theme.textTertiary}
                            />
                        </View>
                    </View>

                    <View style={styles.inputGroup}>
                        <CustomText style={styles.label}>AGE (YEARS)</CustomText>
                        <View style={styles.inputWrapper}>
                            <Ionicons name="calendar-outline" size={20} color={theme.textTertiary} />
                            <TextInput
                                style={styles.input}
                                value={age}
                                onChangeText={setAge}
                                placeholder="e.g. 25"
                                keyboardType="numeric"
                                placeholderTextColor={theme.textTertiary}
                            />
                        </View>
                    </View>

                    <View style={styles.inputGroup}>
                        <CustomText style={styles.label}>WEIGHT (KG)</CustomText>
                        <View style={styles.inputWrapper}>
                            <Ionicons name="scale-outline" size={20} color={theme.textTertiary} />
                            <TextInput
                                style={styles.input}
                                value={weight}
                                onChangeText={setWeight}
                                placeholder="e.g. 70"
                                keyboardType="numeric"
                                placeholderTextColor={theme.textTertiary}
                            />
                        </View>
                    </View>

                    <View style={styles.inputGroup}>
                        <CustomText style={styles.label}>HEIGHT (CM)</CustomText>
                        <View style={styles.inputWrapper}>
                            <Ionicons name="body-outline" size={20} color={theme.textTertiary} />
                            <TextInput
                                style={styles.input}
                                value={height}
                                onChangeText={setHeight}
                                placeholder="e.g. 175"
                                keyboardType="numeric"
                                placeholderTextColor={theme.textTertiary}
                            />
                        </View>
                    </View>

                     {!!message&&<CustomText accessibilityRole="alert" style={{color:theme.textPrimary,padding:12}}>{message}</CustomText>}
                    <TouchableOpacity style={styles.saveBtn} onPress={handleSave} disabled={loading}>
                        {loading ? (
                            <ActivityIndicator color={theme.onPrimary} />
                        ) : (
                            <>
                                <CustomText style={styles.saveBtnText}>Save Changes</CustomText>
                                <Ionicons name="checkmark" size={20} color={theme.onPrimary} />
                            </>
                        )}
                    </TouchableOpacity>

                </ScrollView>
            </SafeAreaView>
        </View>
    );
}

const getStyles = (theme) => StyleSheet.create({
    container: { flex: 1, backgroundColor: theme.background },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, height: 48 },
    backBtn: { width: 40, height: 40, borderRadius: 12, backgroundColor: theme.glass, borderWidth: 1, borderColor: theme.border, alignItems: 'center', justifyContent: 'center' },
    headerTitle: { color: theme.textPrimary, fontSize: 16, fontWeight: '700' },
    content: { paddingHorizontal: 24, paddingTop: 32 },

    inputGroup: { marginBottom: 24 },
    label: { fontSize: 11, fontWeight: '700', color: theme.textTertiary, letterSpacing: 1.5, marginBottom: 8, marginLeft: 4 },
    helperText: { fontSize: 10, color: theme.textTertiary, marginTop: 8, marginLeft: 4 },
    inputWrapper: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: theme.surface,
        borderWidth: 1,
        borderColor: theme.border,
        borderRadius: 16,
        paddingHorizontal: 16,
        height: 56
    },
    input: {
        flex: 1,
        color: theme.textPrimary,
        fontSize: 16,
        fontWeight: '500',
        marginLeft: 12
    },
    saveBtn: {
        backgroundColor: theme.primary,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        height: 56,
        borderRadius: 16,
        marginTop: 16,
        gap: 8
    },
    saveBtnText: {
        color: theme.onPrimary,
        fontSize: 16,
        fontWeight: '700'
    },
    genderRow: { flexDirection: 'row', gap: 10, marginTop: 4 },
    genderBtn: {
        flex: 1, height: 80, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.surface,
        borderRadius: 16, borderWidth: 1, borderColor: theme.border,
    },
    genderActive: { borderColor: theme.primary, backgroundColor: 'rgba(0,230,118,0.08)' },
    genderText: { color: theme.textTertiary, marginTop: 4, fontSize: 13, fontWeight: '500' },
    genderTextActive: { color: theme.primary, fontWeight: '700' },
});
