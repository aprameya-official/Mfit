import { useTheme } from '../context/ThemeContext';
import React, { useState, useMemo } from 'react';
import CustomText from '../components/CustomText';
import {
    View,
    Text,
    StyleSheet,
    TextInput,
    Alert,
    ActivityIndicator,
    ScrollView,
    TouchableOpacity,
    Dimensions,
    Modal,
    FlatList,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { useOnboarding } from '../context/OnboardingContext';
import GreenButton from '../components/GreenButton';
import { COUNTRIES } from '../utils/countries';

const { width: W, height: H } = Dimensions.get('window');
const GREEN = '#7BFF00';
const BG = '#0B1517';

export default function SignUpScreen({ navigation }) {
    const { theme } = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [fullName, setFullName] = useState('');
    const [country, setCountry] = useState('United States');
    const [isPickerVisible, setIsPickerVisible] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [loading, setLoading] = useState(false);
    const { signup } = useAuth();
    const { updatePrefs, resetPrefs } = useOnboarding();

    const filteredCountries = useMemo(() => {
        if (!searchQuery) return COUNTRIES;
        return COUNTRIES.filter(c =>
            c.toLowerCase().includes(searchQuery.toLowerCase())
        );
    }, [searchQuery]);

    const handleSignUp = async () => {
        if (!email || !password || !fullName) {
            Alert.alert("Error", "Please fill in all fields.");
            return;
        }

        try {
            setLoading(true);
            // Clear any stale local onboarding state before creating the new account
            await resetPrefs();
            await signup(email, password, fullName);
            updatePrefs({ country: country });
        } catch (error) {
            console.error(error);
            let userFriendlyError = "An unknown error occurred. Please try again.";

            if (error.code) {
                switch (error.code) {
                    case 'auth/email-already-in-use':
                        userFriendlyError = "An account already exists with this email address. Please log in instead or use a different email.";
                        break;
                    case 'auth/invalid-email':
                        userFriendlyError = "The email address is invalid. Please check your spelling and try again.";
                        break;
                    case 'auth/weak-password':
                        userFriendlyError = "Your password is too weak. Please use at least 6 characters.";
                        break;
                    case 'auth/network-request-failed':
                        userFriendlyError = "Network error. Please check your internet connection and try again.";
                        break;
                    default:
                        userFriendlyError = error.message; // Fallback to raw message if not one of the common ones
                        break;
                }
            } else if (error.message) {
                userFriendlyError = error.message;
            }

            Alert.alert("Sign Up Failed", userFriendlyError);
            setLoading(false);
        }
    };

    const renderCountryItem = ({ item }) => (
        <TouchableOpacity
            style={styles.countryItem}
            onPress={() => {
                setCountry(item);
                setIsPickerVisible(false);
                setSearchQuery('');
            }}
        >
            <CustomText style={[styles.countryText, country === item && styles.selectedCountryText]}>
                {item}
            </CustomText>
            {country === item && (
                <Ionicons name="checkmark-circle" size={20} color={GREEN} />
            )}
        </TouchableOpacity>
    );

    return (
        <View style={styles.container}>
            <SafeAreaView style={styles.safe}>
                <ScrollView
                    contentContainerStyle={styles.scrollContent}
                    showsVerticalScrollIndicator={false}
                >
                    <TouchableOpacity
                        onPress={() => navigation.goBack()}
                        style={styles.backButton}
                    >
                        <Ionicons name="chevron-back" size={28} color={theme.textPrimary} />
                    </TouchableOpacity>

                    <View style={styles.header}>
                        <CustomText style={styles.title}>Start your{'\n'}journey <CustomText style={styles.greenText}>today</CustomText></CustomText>
                        <CustomText style={styles.subtitle}>Join +90k users leveling up with Mfit</CustomText>
                    </View>

                    <View style={styles.form}>
                        <View style={styles.inputWrapper}>
                            <CustomText style={styles.label}>FULL NAME</CustomText>
                            <View style={styles.inputContainer}>
                                <Ionicons name="person-outline" size={20} color={theme.textSecondary} />
                                <TextInput
                                    style={styles.input}
                                    placeholder="Enter your name"
                                    placeholderTextColor="rgba(255,255,255,0.2)"
                                    value={fullName}
                                    onChangeText={setFullName}
                                />
                            </View>
                        </View>

                        <View style={styles.inputWrapper}>
                            <CustomText style={styles.label}>EMAIL ADDRESS</CustomText>
                            <View style={styles.inputContainer}>
                                <Ionicons name="mail-outline" size={20} color={theme.textSecondary} />
                                <TextInput
                                    style={styles.input}
                                    placeholder="your@email.com"
                                    placeholderTextColor="rgba(255,255,255,0.2)"
                                    value={email}
                                    onChangeText={setEmail}
                                    keyboardType="email-address"
                                    autoCapitalize="none"
                                />
                            </View>
                        </View>

                        <View style={styles.inputWrapper}>
                            <CustomText style={styles.label}>PASSWORD</CustomText>
                            <View style={styles.inputContainer}>
                                <Ionicons name="lock-closed-outline" size={20} color={theme.textSecondary} />
                                <TextInput
                                    style={styles.input}
                                    placeholder="••••••••"
                                    placeholderTextColor="rgba(255,255,255,0.2)"
                                    value={password}
                                    onChangeText={setPassword}
                                    secureTextEntry
                                />
                            </View>
                        </View>

                        <View style={styles.inputWrapper}>
                            <CustomText style={styles.label}>COUNTRY</CustomText>
                            <TouchableOpacity
                                style={styles.inputContainer}
                                onPress={() => setIsPickerVisible(true)}
                                activeOpacity={0.7}
                            >
                                <Ionicons name="globe-outline" size={20} color={theme.textSecondary} />
                                <CustomText style={[styles.input, { color: country ? '#FFF' : 'rgba(255,255,255,0.2)' }]}>
                                    {country || 'Select your country'}
                                </CustomText>
                                <Ionicons name="chevron-down" size={20} color={theme.textTertiary} />
                            </TouchableOpacity>
                        </View>


                        <View style={{ height: 24 }} />

                        {loading ? (
                            <ActivityIndicator size="large" color={GREEN} />
                        ) : (
                            <GreenButton label="CREATE ACCOUNT" onPress={handleSignUp} />
                        )}

                        <View style={styles.separator}>
                            <View style={styles.line} />
                            <CustomText style={styles.separatorText}>OR CONTINUE WITH</CustomText>
                            <View style={styles.line} />
                        </View>

                        <View style={styles.socialRow}>
                            <TouchableOpacity style={styles.socialBtn} activeOpacity={0.7}>
                                <Ionicons name="logo-google" size={24} color={theme.textPrimary} />
                            </TouchableOpacity>
                            <View style={{ width: 16 }} />
                            <TouchableOpacity style={styles.socialBtn} activeOpacity={0.7}>
                                <Ionicons name="logo-apple" size={24} color={theme.textPrimary} />
                            </TouchableOpacity>
                        </View>
                    </View>

                    <TouchableOpacity
                        onPress={() => navigation.navigate('Login')}
                        style={styles.footer}
                    >
                        <CustomText style={styles.footerText}>
                            ALREADY HAVE AN ACCOUNT? <CustomText style={styles.greenText}>LOG IN</CustomText>
                        </CustomText>
                    </TouchableOpacity>
                </ScrollView>
            </SafeAreaView>

            <Modal
                visible={isPickerVisible}
                animationType="slide"
                transparent={true}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <CustomText style={styles.modalTitle}>Select Country</CustomText>
                            <TouchableOpacity
                                onPress={() => {
                                    setIsPickerVisible(false);
                                    setSearchQuery('');
                                }}
                                style={styles.closeBtn}
                            >
                                <Ionicons name="close" size={24} color={theme.textPrimary} />
                            </TouchableOpacity>
                        </View>

                        <View style={styles.searchContainer}>
                            <Ionicons name="search" size={20} color={theme.textSecondary} />
                            <TextInput
                                style={styles.searchInput}
                                placeholder="Search countries..."
                                placeholderTextColor="rgba(255,255,255,0.2)"
                                value={searchQuery}
                                onChangeText={setSearchQuery}
                                autoFocus
                            />
                        </View>

                        <FlatList
                            data={filteredCountries}
                            keyExtractor={(item) => item}
                            renderItem={renderCountryItem}
                            contentContainerStyle={styles.listContent}
                            showsVerticalScrollIndicator={false}
                        />
                    </View>
                </View>
            </Modal>
        </View>
    );
}

const getStyles = (theme) => StyleSheet.create({
    container: { flex: 1, backgroundColor: theme.background },
    safe: { flex: 1 },
    scrollContent: { flexGrow: 1, paddingHorizontal: 24, paddingBottom: 40 },
    backButton: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: theme.glass,
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 12,
        marginBottom: 32,
    },
    header: { marginBottom: 40 },
    title: {
        fontSize: 34,
        fontWeight: '800',
        color: theme.textPrimary,
        lineHeight: 42,
        letterSpacing: -0.5,
    },
    greenText: { color: GREEN },
    subtitle: {
        fontSize: 15,
        color: theme.textSecondary,
        marginTop: 12,
        fontWeight: '500',
    },
    form: { flex: 1 },
    inputWrapper: { marginBottom: 20 },
    label: {
        fontSize: 11,
        fontWeight: '800',
        color: theme.textSecondary,
        marginLeft: 4,
        marginBottom: 8,
        letterSpacing: 1.5,
    },
    inputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: theme.glass,
        borderRadius: 16,
        paddingHorizontal: 16,
        height: 60,
        borderWidth: 1,
        borderColor: theme.borderLight,
    },
    input: {
        flex: 1,
        color: theme.textPrimary,
        fontSize: 16,
        marginLeft: 12,
        fontWeight: '600',
    },
    separator: {
        flexDirection: 'row',
        alignItems: 'center',
        marginVertical: 32,
    },
    line: {
        flex: 1,
        height: 1,
        backgroundColor: theme.glassLight,
    },
    separatorText: {
        color: theme.textTertiary,
        marginHorizontal: 16,
        fontSize: 10,
        fontWeight: '800',
        letterSpacing: 1,
    },
    socialRow: {
        flexDirection: 'row',
        justifyContent: 'center',
    },
    socialBtn: {
        flex: 1,
        height: 60,
        borderRadius: 16,
        backgroundColor: theme.glass,
        borderWidth: 1,
        borderColor: theme.borderLight,
        alignItems: 'center',
        justifyContent: 'center',
    },
    footer: {
        marginTop: 40,
        paddingVertical: 12,
        alignItems: 'center',
    },
    footerText: {
        color: theme.textSecondary,
        fontSize: 12,
        fontWeight: '700',
        letterSpacing: 1,
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.85)',
        justifyContent: 'flex-end',
    },
    modalContent: {
        backgroundColor: theme.background,
        height: H * 0.8,
        borderTopLeftRadius: 32,
        borderTopRightRadius: 32,
        paddingTop: 24,
        borderWidth: 1,
        borderColor: theme.borderLight,
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 24,
        marginBottom: 24,
    },
    modalTitle: {
        fontSize: 20,
        fontWeight: '800',
        color: theme.textPrimary,
    },
    closeBtn: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: theme.glass,
        alignItems: 'center',
        justifyContent: 'center',
    },
    searchContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: theme.glass,
        marginHorizontal: 24,
        borderRadius: 16,
        paddingHorizontal: 16,
        height: 54,
        marginBottom: 16,
    },
    searchInput: {
        flex: 1,
        color: theme.textPrimary,
        fontSize: 16,
        marginLeft: 12,
        fontWeight: '600',
    },
    listContent: {
        paddingHorizontal: 24,
        paddingBottom: 40,
    },
    countryItem: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 18,
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(255,255,255,0.05)',
    },
    countryText: {
        fontSize: 16,
        color: theme.textSecondary,
        fontWeight: '500',
    },
    selectedCountryText: {
        color: GREEN,
        fontWeight: '700',
    },
});
