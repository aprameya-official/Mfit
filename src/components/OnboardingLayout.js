import Kip from './Kip';
import { Reveal } from '../training/ui';
import { useAuth } from '../context/AuthContext';
import { View, Text, TouchableOpacity, StyleSheet, StatusBar, ImageBackground } from 'react-native';
import CustomText from '../components/CustomText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRoute } from '@react-navigation/native';
import { useEffect, useMemo } from 'react';
import { useOnboarding } from '../context/OnboardingContext';
import { useTheme } from '../context/ThemeContext';

const TOTAL_STEPS = 16;
const BG = '#0B1517';
const GREEN = '#7BFF00';
const GRAY_SEG = 'rgba(255,255,255,0.12)';

export default function OnboardingLayout({
  navigation,
  step, // 1-16 or null for non-numbered screens
  title,
  subtitle,
  children,
  bottomContent,
  showSkip,
  onSkip,
  showBack = true,
  headerRight,
  backgroundImage, // Optional: URL or require()
}) {
  const { logout } = useAuth();
  const insets = useSafeAreaInsets();
  const route = useRoute();
  const { updatePrefs } = useOnboarding();
  const { theme } = useTheme();
  const styles = useMemo(() => getStyles(theme), [theme]);
  const BG_DYNAMIC = theme.background;

  useEffect(() => {
    if (route.name) {
      updatePrefs({ lastOnboardingScreen: route.name });
    }
  }, [route.name]);

  const renderContent = () => (
    <View style={{ flex: 1, paddingHorizontal: 20, alignSelf: 'center', width: '100%', maxWidth: 620 }}>
      {/* Header Row */}
      <View style={styles.headerRow}>
        {showBack ? (
          <TouchableOpacity
            style={styles.backBtn}
            accessibilityLabel="Back"
            onPress={() => (navigation.canGoBack() ? navigation.goBack() : logout())}
            activeOpacity={0.7}
          >
            <Ionicons name="chevron-back" size={22} color={theme.textPrimary} />
          </TouchableOpacity>
        ) : (
          <View style={{ width: 44 }} />
        )}

        {step ? (
          <CustomText style={styles.stepText}>
            Step {step} of {TOTAL_STEPS}
          </CustomText>
        ) : (
          <View />
        )}

        {showSkip ? (
          <TouchableOpacity style={styles.skipBtn} onPress={onSkip} activeOpacity={0.7}>
            <CustomText style={styles.skipText}>Skip</CustomText>
            <Ionicons
              name="play-skip-forward"
              size={14}
              color={theme.textPrimary}
              style={{ marginLeft: 4 }}
            />
          </TouchableOpacity>
        ) : headerRight ? (
          headerRight
        ) : (
          <View style={{ width: 44 }} />
        )}
      </View>

      {/* Segmented Progress Bar */}
      {step && (
        <View style={styles.progressRow}>
          {Array.from({ length: TOTAL_STEPS }).map((_, i) => (
            <View
              key={i}
              style={[
                styles.segment,
                {
                  backgroundColor: i < step ? theme.primary : theme.borderLight,
                  flex: i === step - 1 ? 2 : 1,
                },
                i < TOTAL_STEPS - 1 && { marginRight: 4 },
              ]}
            />
          ))}
        </View>
      )}

      {/* Title */}
      <View style={{flexDirection:"row",alignItems:"center"}}>
      <View style={{flex:1}}>
      {title ? (
        <CustomText
          style={[
            styles.title,
            backgroundImage && {
              textShadowColor: 'rgba(0,0,0,0.5)',
              textShadowOffset: { width: 0, height: 1 },
              textShadowRadius: 4,
            },
          ]}
        >
          {title}
        </CustomText>
      ) : null}
      {subtitle ? <CustomText style={styles.subtitle}>{subtitle}</CustomText> : null}

      </View>
      {!!step && <Kip pose={[0,1,14,9,7,4,6,5,8,15,10,22,11,17,19,20,12][step]??0} size={78}/>}
      </View>
      {/* Main Content */}
      <Reveal style={styles.content}>{children}</Reveal>

      {/* Bottom CTA area */}
      {bottomContent && (
        <View style={[styles.bottom, { paddingBottom: insets.bottom + 16 }]}>{bottomContent}</View>
      )}
    </View>
  );

  if (backgroundImage) {
    return (
      <View style={styles.container}>
        <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />
        <ImageBackground
          source={typeof backgroundImage === 'string' ? { uri: backgroundImage } : backgroundImage}
          style={StyleSheet.absoluteFillObject}
          resizeMode="cover"
        >
          <LinearGradient
            colors={['rgba(11, 21, 23, 0.4)', 'rgba(11, 21, 23, 0.8)', BG_DYNAMIC]}
            style={StyleSheet.absoluteFillObject}
            locations={[0, 0.4, 0.9]}
          />
          <View style={{ flex: 1, paddingTop: insets.top + 8 }}>{renderContent()}</View>
        </ImageBackground>
      </View>
    );
  }

  return (
    <View
      style={[
        styles.container,
        { paddingTop: insets.top + 8, paddingHorizontal: 0, backgroundColor: theme.background },
      ]}
    >
      <StatusBar barStyle={theme.statusBarStyle} backgroundColor={BG_DYNAMIC} />
      <LinearGradient pointerEvents="none" colors={[theme.isDarkMode?'#104145':'#A7E9DC',theme.background]} style={{position:'absolute',top:0,left:0,right:0,height:250}}/>
      {renderContent()}
    </View>
  );
}

const getStyles = (theme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.background,
      paddingHorizontal: 20,
    },
    headerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      height: 48,
      marginBottom: 13,
    },
    backBtn: {
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor: theme.glassLight,
      alignItems: 'center',
      justifyContent: 'center',
    },
    stepText: {
      color: theme.textPrimary,
      fontSize: 13,
      fontWeight: '600',
    },
    skipBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: theme.glassLight,
      paddingHorizontal: 16,
      paddingVertical: 10,
      borderRadius: 20,
    },
    skipText: {
      color: theme.textPrimary,
      fontSize: 14,
      fontWeight: '600',
    },
    progressRow: {
      flexDirection: 'row',
      height: 4,
      marginBottom: 24,
    },
    segment: {
      flex: 1,
      borderRadius: 2,
    },
    title: {
      color: theme.textPrimary,
      fontSize: 30,
      fontWeight: '800',
      lineHeight: 38,
      marginBottom: 13,
    },
    subtitle: {
      color: theme.textSecondary,
      fontSize: 15,
      lineHeight: 22,
      marginBottom: 13,
    },
    content: {
      flex: 1,
    },
    bottom: {
      paddingTop: 12,
    },
  });
