import React, { useMemo } from 'react';
import CustomText from '../components/CustomText';
import { View, Text, StyleSheet, TouchableOpacity, Linking } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../theme/colors';
import { useTheme } from '../context/ThemeContext';

export default function ContactUsScreen({ navigation }) {
    const { theme } = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    return (
        <View style={styles.container}>
            <SafeAreaView style={{ flex: 1 }}>
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                        <Ionicons name="chevron-back" size={22} color={theme.textPrimary} />
                    </TouchableOpacity>
                    <CustomText style={styles.headerTitle}>Contact Us</CustomText>
                    <View style={{ width: 40 }} />
                </View>
                <View style={styles.content}>
                    <Ionicons name="mail-unread-outline" size={64} color={theme.textTertiary} />
                    <CustomText style={styles.message}>Reach out to our support team for any inquiries.</CustomText>
                    <TouchableOpacity
                        style={styles.emailBtn}
                        onPress={() => Linking.openURL('mailto:support@mfit.app')}
                    >
                        <CustomText style={styles.emailBtnText}>Email Support</CustomText>
                    </TouchableOpacity>
                </View>
            </SafeAreaView>
        </View>
    );
}

const getStyles = (theme) => StyleSheet.create({
    container: { flex: 1, backgroundColor: theme.background },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, height: 48 },
    backBtn: { width: 40, height: 40, borderRadius: 12, backgroundColor: theme.glass, borderWidth: 1, borderColor: theme.border, alignItems: 'center', justifyContent: 'center' },
    headerTitle: { color: theme.textPrimary, fontSize: 16, fontWeight: '700' },
    content: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24 },
    message: { color: theme.textSecondary, fontSize: 16, marginTop: 16, textAlign: 'center' },
    emailBtn: {
        marginTop: 32,
        backgroundColor: theme.primary,
        paddingHorizontal: 32,
        paddingVertical: 14,
        borderRadius: 16
    },
    emailBtnText: {
        color: theme.onPrimary,
        fontWeight: '700',
        fontSize: 16
    }
});
