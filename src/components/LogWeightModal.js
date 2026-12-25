import React, { useState, useMemo } from 'react';
import CustomText from './CustomText';
import { View, StyleSheet, TouchableOpacity, Modal, Dimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../context/ThemeContext';
import { useFoodLog } from '../context/FoodLogContext';
import HorizontalRuler from './HorizontalRuler';

const { width } = Dimensions.get('window');

export default function LogWeightModal({ visible, onClose }) {
    const { theme } = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const { logWeight, getWeightHistory } = useFoodLog();
    const [weight, setWeight] = useState(70);

    const history = getWeightHistory();
    const lastEntry = history.length > 0 ? history[history.length - 1] : null;

    const handleSave = () => {
        logWeight(weight);
        onClose();
    };

    return (
        <Modal
            visible={visible}
            transparent
            animationType="slide"
            onRequestClose={onClose}
        >
            <View style={styles.overlay}>
                <TouchableOpacity style={styles.overlayTouch} onPress={onClose} activeOpacity={1} />

                <View style={styles.sheet}>
                    {/* Handle */}
                    <View style={styles.handle} />

                    {/* Header */}
                    <View style={styles.header}>
                        <View style={styles.headerLeft}>
                            <View style={styles.iconWrap}>
                                <Ionicons name="scale-outline" size={20} color={theme.primary} />
                            </View>
                            <CustomText style={styles.title}>Log Weight</CustomText>
                        </View>
                        <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
                            <Ionicons name="close" size={20} color={theme.textSecondary} />
                        </TouchableOpacity>
                    </View>

                    {/* Current weight display */}
                    <View style={styles.valueArea}>
                        <CustomText style={styles.valueNum}>{weight.toFixed(1)}</CustomText>
                        <CustomText style={styles.valueUnit}>kg</CustomText>
                    </View>

                    {/* Last logged info */}
                    {lastEntry && (
                        <View style={styles.lastRow}>
                            <Ionicons name="time-outline" size={14} color={theme.textTertiary} />
                            <CustomText style={styles.lastText}>
                                Last: {lastEntry.kg} kg on {lastEntry.date}
                            </CustomText>
                        </View>
                    )}

                    {/* Ruler */}
                    <View style={styles.rulerWrap}>
                        <HorizontalRuler
                            min={30}
                            max={200}
                            initial={lastEntry ? lastEntry.kg : 70}
                            unit="kg"
                            onValueChange={setWeight}
                        />
                    </View>

                    {/* Buttons */}
                    <View style={styles.btnRow}>
                        <TouchableOpacity onPress={onClose} style={styles.cancelBtn}>
                            <CustomText style={styles.cancelText}>Cancel</CustomText>
                        </TouchableOpacity>
                        <TouchableOpacity onPress={handleSave} style={styles.saveBtn} activeOpacity={0.8}>
                            <LinearGradient
                                colors={theme.gradient.primary}
                                start={{ x: 0, y: 0 }}
                                end={{ x: 1, y: 0 }}
                                style={styles.saveBtnGrad}
                            >
                                <Ionicons name="checkmark" size={18} color={theme.onPrimary} style={{ marginRight: 6 }} />
                                <CustomText style={styles.saveText}>Save Weight</CustomText>
                            </LinearGradient>
                        </TouchableOpacity>
                    </View>
                </View>
            </View>
        </Modal>
    );
}

const getStyles = (theme) => StyleSheet.create({
    overlay: { flex: 1, backgroundColor: theme.overlay, justifyContent: 'flex-end' },
    overlayTouch: { flex: 1 },
    sheet: {
        backgroundColor: theme.background,
        borderTopLeftRadius: 32, borderTopRightRadius: 32,
        paddingTop: 12, paddingBottom: 40,
    },
    handle: {
        width: 40, height: 4, borderRadius: 2,
        backgroundColor: theme.borderLight,
        alignSelf: 'center', marginBottom: 20,
    },
    header: {
        flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
        paddingHorizontal: 24, marginBottom: 24,
    },
    headerLeft: { flexDirection: 'row', alignItems: 'center' },
    iconWrap: {
        width: 40, height: 40, borderRadius: 14,
        backgroundColor: theme.glass,
        alignItems: 'center', justifyContent: 'center',
        borderWidth: 1, borderColor: theme.border,
        marginRight: 12,
    },
    title: { color: theme.textPrimary, fontSize: 18, fontWeight: '700', fontFamily: 'Manrope_600SemiBold' },
    closeBtn: {
        width: 36, height: 36, borderRadius: 18,
        backgroundColor: theme.glass,
        alignItems: 'center', justifyContent: 'center',
    },
    valueArea: {
        flexDirection: 'row', alignItems: 'baseline',
        justifyContent: 'center', marginBottom: 8,
    },
    valueNum: {
        color: theme.textPrimary, fontSize: 56, fontWeight: '800',
        fontFamily: 'Manrope_700Bold',
    },
    valueUnit: {
        color: theme.textSecondary, fontSize: 20, fontWeight: '600',
        marginLeft: 8, fontFamily: 'Manrope_500Medium',
    },
    lastRow: {
        flexDirection: 'row', alignItems: 'center',
        justifyContent: 'center', marginBottom: 16,
    },
    lastText: {
        color: theme.textTertiary, fontSize: 12, marginLeft: 6,
        fontFamily: 'Manrope_400Regular',
    },
    rulerWrap: { marginBottom: 32 },
    btnRow: {
        flexDirection: 'row', paddingHorizontal: 24, gap: 12,
    },
    cancelBtn: {
        flex: 1, height: 52, borderRadius: 26,
        backgroundColor: theme.surface,
        alignItems: 'center', justifyContent: 'center',
        borderWidth: 1, borderColor: theme.border,
    },
    cancelText: { color: theme.textSecondary, fontSize: 15, fontWeight: '700' },
    saveBtn: { flex: 2, height: 52, borderRadius: 26, overflow: 'hidden' },
    saveBtnGrad: {
        flex: 1, flexDirection: 'row',
        alignItems: 'center', justifyContent: 'center',
    },
    saveText: { color: theme.onPrimary, fontSize: 15, fontWeight: '700' },
});
