 import { useTheme } from '../context/ThemeContext';
import React, { useMemo } from 'react';
import CustomText from '../components/CustomText';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';

export default function UnitToggle({ options = ['CM', 'FT'], selected, onSelect }) {
    const { theme } = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    return (
        <View style={styles.container}>
            {options.map((opt) => (
                <TouchableOpacity
                    key={opt}
                    style={[styles.btn, selected === opt && styles.btnActive]}
                    onPress={() => onSelect(opt)}
                    activeOpacity={0.7}
                >
                    <CustomText style={[styles.label, selected === opt && styles.labelActive]}>
                        {opt}
                    </CustomText>
                </TouchableOpacity>
            ))}
        </View>
    );
}

const getStyles = (theme) => StyleSheet.create({
    container: {
        flexDirection: 'row',
        backgroundColor: theme.glass,
        borderRadius: 12,
        padding: 4,
        alignSelf: 'center',
        width: 200,
    },
    btn: {
        flex: 1,
        paddingVertical: 12,
        alignItems: 'center',
        borderRadius: 10,
    },
    btnActive: {
        backgroundColor: 'rgba(40, 70, 80, 0.9)',
    },
    label: {
        color: theme.textSecondary,
        fontSize: 14,
        fontWeight: '700',
        letterSpacing: 1,
    },
    labelActive: {
        color: theme.textPrimary,
    },
});
