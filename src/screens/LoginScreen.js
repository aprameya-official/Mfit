import {sendPasswordResetEmail} from 'firebase/auth'
import {auth} from '../config/firebase'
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
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import GreenButton from '../components/GreenButton';

const { width: W } = Dimensions.get('window');
const GREEN = '#7BFF00';
const BG = '#0B1517';

export default function LoginScreen({ navigation }) {
    const { theme } = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const { login } = useAuth();

    const handleLogin = async () => {
        if (!email || !password) {
            Alert.alert("Error", "Please enter both email and password.");
            return;
        }

        try {
            setLoading(true);
            await login(email, password);
        } catch (error) {
            console.error(error);
            let userFriendlyError = "An unknown error occurred. Please try again.";

            if (error.code) {
                switch (error.code) {
                    case 'auth/invalid-email':
                    case 'auth/user-not-found':
                    case 'auth/wrong-password':
                    case 'auth/invalid-credential':
                        userFriendlyError = "Invalid email or password. Please check your credentials and try again.";
                        break;
                    case 'auth/too-many-requests':
                        userFriendlyError = "Too many failed login attempts. Please try again later.";
                        break;
                    case 'auth/network-request-failed':
                        userFriendlyError = "Network error. Please check your internet connection and try again.";
                        break;
                    default:
                        userFriendlyError = error.message;
                        break;
                }
            } else if (error.message) {
                userFriendlyError = error.message;
            }

            Alert.alert("Login Failed", userFriendlyError);
            setLoading(false);
        }
    };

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
                        <CustomText style={styles.title}>Welcome{'\n'}<CustomText style={styles.greenText}>back</CustomText></CustomText>
                        <CustomText style={styles.subtitle}>Sign in to continue your progress</CustomText>
                    </View>

                    <View style={styles.form}>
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
                            <TouchableOpacity style={styles.forgotPass}>
                                <CustomText style={styles.forgotPassText}>FORGOT PASSWORD?</CustomText>
                            </TouchableOpacity>
                        </View>

                        <View style={{ height: 12 }} />

                        {loading ? (
                            <ActivityIndicator size="large" color={GREEN} />
                        ) : (
                            <><TouchableOpacity onPress={async()=>{if(!email.trim())return Alert.alert('Enter your email first');try{await sendPasswordResetEmail(auth,email.trim());Alert.alert('Check your inbox','If an account exists, a reset link will arrive shortly.')}catch{Alert.alert('Could not send reset link','Check the email address and try again.')}}}><CustomText style={{color:theme.primary,paddingVertical:14}}>Forgot password?</CustomText></TouchableOpacity>
                            <GreenButton label="LOG IN" onPress={handleLogin} /></>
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
                        onPress={() => navigation.navigate('SignUp')}
                        style={styles.footer}
                    >
                        <CustomText style={styles.footerText}>
                            DON'T HAVE AN ACCOUNT? <CustomText style={styles.greenText}>SIGN UP</CustomText>
                        </CustomText>
                    </TouchableOpacity>
                </ScrollView>
            </SafeAreaView>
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
    forgotPass: {
        alignSelf: 'flex-end',
        marginTop: 12,
        padding: 4,
    },
    forgotPassText: {
        color: theme.textTertiary,
        fontSize: 10,
        fontWeight: '800',
        letterSpacing: 1,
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
});
