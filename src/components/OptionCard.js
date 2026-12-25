import { useTheme } from '../context/ThemeContext';
import React, { useMemo } from 'react';
import CustomText from '../components/CustomText';
import { View, Text, TouchableOpacity, Image, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export default function OptionCard({
    title,
    subtitle,
    icon,          // Ionicons name
    imageSource,   // require() or { uri: ... }
    onPress,
    selected,
    style,
}) {
    const { theme } = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    return (
        <TouchableOpacity
            style={[styles.card, selected && styles.cardSelected, style]}
            onPress={onPress}
            activeOpacity={0.7}
        >
            <View style={styles.leftRow}>
                {icon && (
                    <View style={styles.iconWrap}>
                        <Ionicons name={icon} size={24} color={theme.textSecondary} />
                    </View>
                )}
                <View style={[styles.textWrap, icon && { marginLeft: 16 }]}>
                    <CustomText style={styles.title}>{title}</CustomText>
                    {subtitle ? <CustomText style={styles.subtitle}>{subtitle}</CustomText> : null}
                </View>
            </View>

            <View style={styles.rightSide}>
                {imageSource && (
                    <Image source={imageSource} style={styles.image} resizeMode="cover" />
                )}
                <Ionicons name="chevron-forward" size={20} color={theme.textTertiary} />
            </View>
        </TouchableOpacity>
    );
}

const getStyles = (theme) => StyleSheet.create({
    card: {
        backgroundColor: theme.cardBg,
        borderRadius: 16,
        paddingVertical: 24,
        paddingHorizontal: 20,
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
        width: 40,
        height: 40,
        alignItems: 'center',
        justifyContent: 'center',
    },
    textWrap: {
        flex: 1,
    },
    title: {
        color: theme.textPrimary,
        fontSize: 17,
        fontWeight: '600',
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
        width: 100,
        height: 100,
        borderRadius: 12,
        marginRight: 8,
    },
});
