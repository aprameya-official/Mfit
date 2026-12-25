import { useTheme } from '../context/ThemeContext';
import React, { useMemo } from 'react';
import CustomText from '../components/CustomText';
import { Text, TouchableOpacity, StyleSheet } from 'react-native';

export default function GreenButton({ label = 'NEXT', onPress, outlined, style }) {
    const { theme } = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    return (
        <TouchableOpacity
            style={[
                styles.btn,
                outlined ? styles.outlined : styles.filled,
                style,
            ]}
            onPress={onPress}
            activeOpacity={0.8}
        >
            <CustomText style={[styles.label, outlined && styles.labelOutlined]}>
                {label}
            </CustomText>
        </TouchableOpacity>
    );
}

const getStyles = (theme) => StyleSheet.create({
    btn: {
        height: 62,
        borderRadius: 31,
        alignItems: 'center',
        justifyContent: 'center',
    },
    filled: {
        backgroundColor: theme.primary,
    },
    outlined: {
        backgroundColor: 'transparent',
        borderWidth: 1.5,
        borderColor: theme.borderLight,
    },
    label: {
        fontSize: 15,
        fontWeight: '800',
        letterSpacing: 1,
        color: theme.onPrimary,
    },
    labelOutlined: {
        color: theme.textPrimary,
    },
});
