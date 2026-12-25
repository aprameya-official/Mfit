import React from 'react';
import { Text as RNText, StyleSheet } from 'react-native';

export default function CustomText(props) {
    let fontFamily = 'Lexend_400Regular';
    const flattenedStyle = StyleSheet.flatten(props.style || {});

    if (flattenedStyle.fontWeight) {
        const fw = String(flattenedStyle.fontWeight);
        if (fw === '300') fontFamily = 'Lexend_300Light';
        else if (fw === '500') fontFamily = 'Lexend_500Medium';
        else if (fw === '600') fontFamily = 'Lexend_600SemiBold';
        else if (fw === '700' || fw === '800' || fw === 'bold') fontFamily = 'Lexend_700Bold';
        else if (fw === '900') fontFamily = 'Lexend_900Black';
    }

    // Ensure our computed fontFamily takes precedence UNLESS they explicitly provided a different one.
    return (
        <RNText {...props} style={[{ fontFamily }, props.style, !flattenedStyle.fontFamily && { fontFamily }]}>
            {props.children}
        </RNText>
    );
}
