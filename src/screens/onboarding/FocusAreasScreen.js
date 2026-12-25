import { useTheme } from '../../context/ThemeContext';
import React, { useState, useMemo } from 'react';
import CustomText from '../../components/CustomText';
import { View, Text, TouchableOpacity, StyleSheet, Dimensions } from 'react-native';
import Body from 'react-native-body-highlighter';
import OnboardingLayout from '../../components/OnboardingLayout';
import GreenButton from '../../components/GreenButton';
import { useOnboarding } from '../../context/OnboardingContext';

const GREEN = '#7BFF00';
const TEAL_BASE = '#2A4A52';
const { width: SW } = Dimensions.get('window');

const areas = [
    { label: 'Full Body', key: 'fullBody' },
    { label: 'Shoulders', key: 'shoulders' },
    { label: 'Arms', key: 'arms' },
    { label: 'Chest', key: 'chest' },
    { label: 'Six-pack', key: 'sixpack' },
    { label: 'Back', key: 'back' },
    { label: 'Glutes', key: 'glutes' },
    { label: 'Legs', key: 'legs' },
];

const mapSelectionToSlugs = (selection) => {
    const result = new Set();
    selection.forEach(key => {
        if (key === 'shoulders') { result.add('deltoids'); }
        if (key === 'arms') { result.add('biceps'); result.add('triceps'); result.add('forearm'); }
        if (key === 'chest') { result.add('chest'); }
        if (key === 'sixpack') { result.add('abs'); result.add('obliques'); }
        if (key === 'back') { result.add('upper-back'); result.add('lower-back'); result.add('trapezius'); }
        if (key === 'glutes') { result.add('gluteal'); }
        if (key === 'legs') { result.add('quadriceps'); result.add('hamstring'); result.add('calves'); result.add('adductors'); }
    });
    return Array.from(result);
};

export default function FocusAreasScreen({ navigation }) {
    const { theme } = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const [selected, setSelected] = useState(['shoulders', 'arms', 'chest', 'sixpack', 'back', 'glutes', 'legs']);
    const [bodySide, setBodySide] = useState('front');
    const { updatePrefs } = useOnboarding();

    const toggle = (key) => {
        if (key === 'fullBody') {
            const allKeys = areas.filter(a => a.key !== 'fullBody').map(a => a.key);
            setSelected(prev => prev.length === allKeys.length ? [] : allKeys);
            return;
        }
        setSelected(prev => prev.includes(key) ? prev.filter(a => a !== key) : [...prev, key]);
    };

    const isFullBody = selected.length === areas.length - 1;
    const s = (k) => selected.includes(k);
    const fc = (k) => s(k) ? GREEN : TEAL_BASE;

    return (
        <OnboardingLayout
            navigation={navigation}
            step={6}
            title={"Which areas would you like to\nfocus on?"}
            bottomContent={
                <GreenButton label="NEXT" onPress={() => { updatePrefs({ focusAreas: selected }); navigation.navigate('OnboardingMotivational', { areas: selected }); }} />
            }
        >
            <View style={styles.mainRow}>
                <View style={styles.btnCol}>
                    {areas.map((area) => {
                        const isSel = area.key === 'fullBody' ? isFullBody : s(area.key);
                        return (
                            <TouchableOpacity key={area.key} style={[styles.chip, isSel && styles.chipSel]}
                                onPress={() => toggle(area.key)} activeOpacity={0.7}>
                                <CustomText style={[styles.chipTxt, isSel && styles.chipTxtSel]}>{area.label}</CustomText>
                            </TouchableOpacity>
                        );
                    })}
                </View>

                <View style={styles.bodyVisContainer} pointerEvents="box-none">
                    <View style={styles.bodyToggle}>
                        <TouchableOpacity
                            style={[styles.bodyToggleBtn, bodySide === 'front' && styles.bodyToggleBtnActive]}
                            onPress={() => setBodySide('front')}
                        >
                            <CustomText style={[styles.bodyToggleText, bodySide === 'front' && { color: theme.onPrimary }]}>Front</CustomText>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[styles.bodyToggleBtn, bodySide === 'back' && styles.bodyToggleBtnActive]}
                            onPress={() => setBodySide('back')}
                        >
                            <CustomText style={[styles.bodyToggleText, bodySide === 'back' && { color: theme.onPrimary }]}>Back</CustomText>
                        </TouchableOpacity>
                    </View>

                    <View style={{ transform: [{ translateY: 0 }, { translateX: 20 }] }}>
                        <Body
                            data={mapSelectionToSlugs(selected).map(slug => ({ slug, intensity: 2 }))}
                            gender="male"
                            side={bodySide}
                            scale={0.95}
                            colors={['#1F2421', GREEN]}
                            defaultFill="#1F2421"
                        />
                    </View>
                </View>
            </View>
        </OnboardingLayout>
    );
}

const getStyles = (theme) => StyleSheet.create({
    mainRow: {
        flex: 1,
        flexDirection: 'row',
        marginTop: 16,
    },
    btnCol: {
        width: SW * 0.42, // Reduced from 0.48 to make room for the SVG
        zIndex: 10,
        paddingBottom: 10,
    },
    chip: {
        borderWidth: 1.5,
        borderColor: theme.border,
        borderRadius: 12,
        paddingHorizontal: 16,
        paddingVertical: 12,
        marginBottom: 5,
        backgroundColor: theme.cardBg,
    },
    chipSel: {
        borderColor: GREEN,
        backgroundColor: 'rgba(123,255,0,0.06)',
    },
    chipTxt: {
        color: theme.textSecondary,
        fontSize: 15,
        fontWeight: '500',
    },
    chipTxtSel: {
        color: theme.textPrimary,
        fontWeight: '700',
    },
    bodyVisContainer: {
        position: 'absolute',
        right: -55,  // Moved further right
        top: -10,
        height: 500,  // Bound height strictly above the NEXT button
        width: SW * 0.65,
        zIndex: 1,
        alignItems: 'center',
    },
    bodyToggle: {
        flexDirection: 'row',
        backgroundColor: theme.background,
        borderRadius: 20,
        padding: 4,
        marginBottom: 20,
    },
    bodyToggleBtn: {
        paddingVertical: 6,
        paddingHorizontal: 16,
        borderRadius: 16,
    },
    bodyToggleBtnActive: {
        backgroundColor: theme.primary,
    },
    bodyToggleText: {
        color: theme.textSecondary,
        fontSize: 12,
        fontWeight: '700',
    }
});
