import Kip from '../../components/Kip';
import React from 'react';
import {
  View,
  Image,
  ScrollView,
  StyleSheet,
  StatusBar,
  Pressable,
  useWindowDimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { auth } from '../../config/firebase';
import { useAuth } from '../../context/AuthContext';
import { Label, Reveal, line } from '../../training/ui';

export default function WelcomeScreen({ navigation: n }) {
  const { guest } = useAuth();
  const { height, width } = useWindowDimensions(),
    insets = useSafeAreaInsets();
  const compact = height < 710;
  const landscape = width >= 840;
  const brand = (
    <View style={{ ...line, gap: 9 }}>
      <View
        style={{
          width: 34,
          height: 34,
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: 11,
          backgroundColor: '#89EDCE',
        }}
      >
        <Ionicons
          name="barbell"
          size={23}
          color="#142010"
          style={{ transform: [{ rotate: '-36deg' }] }}
        />
      </View>
      <Label color="white" bold size={23} style={{ letterSpacing: -1 }}>
        MFIT
      </Label>
    </View>
  );
  const buttons = [
    ['Make my plan', () => auth ? n.navigate('SignUp') : guest(true), 'arrow-forward'],

  ];
  return (
    <View style={{ flex: 1, backgroundColor: '#0b1010', flexDirection: 'row' }}>
      <StatusBar barStyle="light-content" />
      <LinearGradient colors={['#087E75','#0C4547','#0b1a21']} style={StyleSheet.absoluteFill}/>
      {landscape&&<View style={{flex:1,justifyContent:'center',alignItems:'center'}}><Kip size={Math.min(width*.44,height*.75,520)} pose={0}/></View>}
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: 'space-between',
          paddingHorizontal: 24,
          paddingTop: insets.top + 22,
          paddingBottom: insets.bottom + 14,
          alignItems: 'center',
        }}
      >
        <View style={{ maxWidth: 440, width: '100%' }}>{brand}</View>
        {!landscape&&<Kip pose={0} size={Math.min(320,width*.8,height*.35)}/>}
        <Reveal style={{ width: '100%', maxWidth: 440, paddingTop: compact ? 8 : 15 }}>
          <Label
            size={compact ? 40 : 49}
            bold
            color="white"
            style={{ letterSpacing: -2.5, lineHeight: compact ? 44 : 53 }}
          >
            Your plan.{'\n'}Your{' '}
            <Label bold size={compact ? 40 : 49} color="#89EDCE" style={{ letterSpacing: -2.5 }}>
              pace.
            </Label>
          </Label>
          <Label
            size={15}
            color="#d5dcd9"
            style={{ marginTop: 12, lineHeight: 22, marginBottom: compact ? 16 : 26 }}
          >
            Build a routine, log each set and watch your strength grow.
          </Label>
          {buttons.map(([label, action, icon], i) => (
            <Pressable
              key={label}
              accessibilityRole="button"
              onPress={action}
              style={({ pressed }) => ({
                ...line,
                opacity: pressed ? 0.8 : 1,
                marginBottom: 10,
                backgroundColor: i ? '#ffffff14' : '#89EDCE',
                borderWidth: 1,
                borderColor: i ? '#ffffff24' : '#89EDCE',
                borderRadius: 30,
                height: compact ? 48 : 56,
                paddingHorizontal: 19,
                justifyContent: 'space-between',
              })}
            >
              <Label color={i ? 'white' : '#10170c'} bold size={13} style={{ letterSpacing: 0.7 }}>
                {label}
              </Label>
              <Ionicons name={icon} size={18} color={i ? 'white' : '#10170c'} />
            </Pressable>
          ))}
          <Label color="#a4afab" size={12} style={{ textAlign: 'center', marginVertical: 6 }}>
            {auth?'Already a member?':'Your plan stays on this device.'}
          </Label>
          {auth && (
            <View style={{ ...line, justifyContent: 'center', gap: 18, marginTop: 4 }}>
              {['Sign in'].map((x, i) => (
                <Pressable
                  accessibilityRole="button"
                  key={x}
                  style={{ padding: 12 }}
                  onPress={() => n.navigate('Login')}
                >
                  <Label bold color={i ? '#89EDCE' : '#fff'}>
                    {x}
                  </Label>
                </Pressable>
              ))}
            </View>
          )}
        </Reveal>
      </ScrollView>
    </View>
  );
}
