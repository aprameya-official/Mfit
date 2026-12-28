import { SpringButton } from '../training/Motion';
import { useTheme } from '../context/ThemeContext';
import React, { useMemo } from 'react';
import CustomText from '../components/CustomText';
import { View, Text, Image, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const illustrated={'walk-outline':require('../../docs/atelier/Onboarding-icons/rank0.webp'),'bicycle-outline':require('../../docs/atelier/Onboarding-icons/rank1.webp'),'barbell-outline':require('../../docs/atelier/Onboarding-icons/rank2.webp'),'trophy-outline':require('../../docs/atelier/Onboarding-icons/rank3.webp'),'male-outline':require('../../docs/atelier/Onboarding-icons/male.webp'),'female-outline':require('../../docs/atelier/Onboarding-icons/female.webp'),'male-female-outline':require('../../docs/atelier/Onboarding-icons/both.webp'),'calendar-number-outline':require('../../docs/atelier/Onboarding-icons/calendar.webp'),'calendar-outline':require('../../docs/atelier/Onboarding-icons/habit.webp'),'calendar-clear-outline':require('../../docs/atelier/Onboarding-icons/timer.webp')};
export default function OptionCard({
  title,
  subtitle,
  icon, // Ionicons name
  imageSource, // require() or { uri: ... }
  onPress,
  selected,
  style,
}) {
  const { theme } = useTheme();
  const styles = useMemo(() => getStyles(theme), [theme]);
  return (
    <SpringButton
      style={[styles.card, selected && styles.cardSelected, style]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
    >
      <View style={styles.leftRow}>
        {icon && (
          <View style={styles.iconWrap}>
            {illustrated[icon]?<Image source={illustrated[icon]} style={{width:38,height:38}} resizeMode="contain"/>:<Ionicons name={icon} size={22} color={theme.primary} />}
          </View>
        )}
        <View style={[styles.textWrap, icon && { marginLeft: 16 }]}>
          <CustomText style={styles.title}>{title}</CustomText>
          {subtitle ? <CustomText style={styles.subtitle}>{subtitle}</CustomText> : null}
        </View>
      </View>

      <View style={styles.rightSide}>
        {imageSource && <Image source={imageSource} style={styles.image} resizeMode="cover" />}
        <Ionicons
          name={selected ? 'checkmark-circle' : 'chevron-forward'}
          size={selected ? 24 : 20}
          color={selected ? theme.primary : theme.textTertiary}
        />
      </View>
    </SpringButton>
  );
}

const getStyles = (theme) =>
  StyleSheet.create({
    card: {
      backgroundColor: theme.surface,
      borderWidth: 1,
      borderColor: theme.border,
      borderRadius: 16,
      paddingVertical: 18,
      paddingHorizontal: 16,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 12,
    },
    cardSelected: {
      borderWidth: 1.5,
      borderColor: theme.primary,
    },
    leftRow: {
      flexDirection: 'row',
      alignItems: 'center',
      flex: 1,
    },
    iconWrap: {
      width: 44,
      borderRadius: 14,
      backgroundColor: theme.primary + '15',
      height: 44,
      alignItems: 'center',
      justifyContent: 'center',
    },
    textWrap: {
      flex: 1,
    },
    title: {
      color: theme.textPrimary,
      fontSize: 17,
      fontWeight: '700',
    },
    subtitle: {
      color: theme.textSecondary,
      fontSize: 13,
      marginTop: 4,
      lineHeight: 18,
    },
    rightSide: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    image: {
      width: 68,
      height: 68,
      borderRadius: 12,
      marginRight: 8,
    },
  });
