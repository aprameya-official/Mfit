import {auth} from '../../config/firebase'
import {useAuth} from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import React, { useEffect, useRef , useMemo } from 'react';
import CustomText from '../../components/CustomText';
import {
    View,
    Text,
    StyleSheet,
    Dimensions,
    Animated,
    ImageBackground,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import GreenButton from '../../components/GreenButton';

const { width: W, height: H } = Dimensions.get('window');
const GREEN = '#7BFF00';
const BG = '#0B1517';

export default function WelcomeScreen({ navigation }) {
    const {guest}=useAuth();
    const { theme } = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const insets = useSafeAreaInsets();
    const fadeAnim = useRef(new Animated.Value(0)).current;
    const slideAnim = useRef(new Animated.Value(40)).current;

    useEffect(() => {
        Animated.parallel([
            Animated.timing(fadeAnim, { toValue: 1, duration: 800, useNativeDriver: true }),
            Animated.timing(slideAnim, { toValue: 0, duration: 800, useNativeDriver: true }),
        ]).start();
    }, []);

    // Progress dots (3 segments, 2 filled to match reference)
    const dots = [1, 1, 0];

    return (
        <View style={styles.container}>
            {/* Hero background with Unsplash Image */}
            <ImageBackground
                source={{ uri: 'https://plus.unsplash.com/premium_photo-1664478096730-64026d07b5cb?q=80&w=776&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D' }}
                style={StyleSheet.absoluteFillObject}
                resizeMode="cover"
            >
                {/* Dark gradient overlay to ensure text readability */}
                <LinearGradient
                    colors={['rgba(11, 21, 23, 0.1)', 'rgba(11, 21, 23, 0.6)', BG]}
                    locations={[0, 0.5, 0.9]}
                    style={StyleSheet.absoluteFillObject}
                />
            </ImageBackground>

            <View style={[styles.inner, { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 16 }]}>
                {/* Progress dots */}
                <View style={styles.dotRow}>
                    {dots.map((filled, i) => (
                        <View
                            key={i}
                            style={[
                                styles.dotSeg,
                                { backgroundColor: filled ? GREEN : 'rgba(255,255,255,0.15)' },
                                i < dots.length - 1 && { marginRight: 8 },
                            ]}
                        />
                    ))}
                </View>

                <View style={{ flex: 1 }} />

                <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}>
                    <CustomText style={styles.headline}>
                        Your plan.{'\n'}Your pace.
                    </CustomText>
                    <CustomText style={styles.sub}>
                        Build a routine, log each set and{'\n'}see your strength grow.
                    </CustomText>
                </Animated.View>

                <View style={{ height: 32 }} />

                <GreenButton label="PERSONALIZE MY PLAN" onPress={()=>guest(true)} />
                <CustomText onPress={()=>guest(false)} style={{textAlign:'center',color:'#83eb4d',fontWeight:'700',paddingVertical:14}}>START TRAINING</CustomText>
                <CustomText style={{textAlign:'center',color:'#FFF',marginTop:10,fontSize:12}}>Guest workouts stay on this device.</CustomText>
                {auth&&<><CustomText style={{textAlign:'center',color:'#83eb4d',paddingTop:16}} onPress={()=>navigation.navigate('SignUp')}>Create account</CustomText>

                <CustomText
                    style={styles.loginLink}
                    onPress={() => navigation.navigate('Login')}
                >
                    I ALREADY HAVE AN ACCOUNT
                </CustomText></>}
            </View>
        </View>
    );
}

const getStyles = (theme) => StyleSheet.create({
    container: { flex: 1, backgroundColor: theme.background },
    heroDecor: {
        position: 'absolute',
        top: H * 0.15,
        right: -40,
        opacity: 1,
    },
    heroDecor2: {
        position: 'absolute',
        top: H * 0.3,
        left: -20,
        opacity: 1,
    },
    inner: { flex: 1, paddingHorizontal: 24 },
    dotRow: {
        flexDirection: 'row',
        paddingTop: 8,
    },
    dotSeg: {
        flex: 1,
        height: 3,
        borderRadius: 2,
    },
    headline: {
        color:'#FFFFFF',
        fontSize: 38,
        fontWeight: '700',
        lineHeight: 46,
    },
    sub: {
        color:'#DAE5E5',
        fontSize: 16,
        lineHeight: 24,
        marginTop: 12,
    },
    loginLink: {
        color:'#FFFFFF',
        fontSize: 13,
        fontWeight: '800',
        letterSpacing: 1,
        textAlign: 'center',
        marginTop: 20,
        paddingVertical: 12,
    },
});
