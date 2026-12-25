import React, { useState, useRef } from 'react';
import { Platform, View, Image, Share, Alert } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as Sharing from 'expo-sharing';
import { captureRef } from 'react-native-view-shot';
import { LinearGradient } from 'expo-linear-gradient';
import { Button, line, Label } from './ui';
export async function choosePhoto() {
  const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8 });
  return result.canceled ? null : result.assets[0].uri;
}
export default function Recap({ entry: e, initialPhoto = null }) {
  const ref = useRef(null);
  const [photo, pick] = useState(initialPhoto),
    [ready, set] = useState(!initialPhoto);
  async function choose() {
    try {
      const uri = await choosePhoto();
      if (uri) {
        set(false);
        pick(uri);
      }
    } catch {
      Alert.alert('Could not open photos');
    }
  }
  async function share() {
    const message =
      e.workoutName +
      ' · ' +
      e.durationMin +
      ' min · ' +
      e.totalSets +
      ' working sets · ' +
      e.weightLifted +
      ' kg · MFIT';
    try {
      if (Platform.OS === 'web') {
        if (navigator.share) await navigator.share({ text: message });
        else {
          await navigator.clipboard.writeText(message);
          window.alert('Copied workout summary');
        }
      } else if (await Sharing.isAvailableAsync()) {
        const uri = await captureRef(ref, { format: 'png', result: 'tmpfile' });
        await Sharing.shareAsync(uri, { mimeType: 'image/png' });
      } else await Share.share({ message });
    } catch (err) {
      if (err.name !== 'AbortError') Alert.alert('Sharing was not completed');
    }
  }
  return (
    <>
      <View
        ref={ref}
        collapsable={false}
        style={{ borderRadius: 22, overflow: 'hidden', backgroundColor: '#0d3534' }}
      >
        {photo && (
          <Image
            source={{ uri: photo }}
            style={{ position: 'absolute', width: '100%', height: '100%' }}
            onLoadEnd={() => set(true)}
          />
        )}
        <LinearGradient
          colors={['#07161755', '#061115ed']}
          style={{ gap: 6, minHeight: photo ? 340 : 160, padding: 22 }}
        >
          <Label color="#83eb4d" size={16} bold>
            MFIT / {e.date}
          </Label>
          <View style={{ flex: 1 }} />
          <Label size={26} bold color="white">
            {e.workoutName}
          </Label>
          <Label color="white">
            {e.durationMin} min · {e.totalSets} working sets · {e.weightLifted} kg
          </Label>
        </LinearGradient>
      </View>
      <View style={line}>
        <Button
          icon="image-outline"
          onPress={
            photo
              ? () => {
                  pick(null);
                  set(true);
                }
              : choose
          }
        >
          {photo ? 'Remove photo' : 'Add photo'}
        </Button>
        <Button disabled={!ready} icon="share-outline" onPress={share}>
          {Platform.OS === 'web' ? 'Share text' : 'Share recap'}
        </Button>
      </View>
    </>
  );
}
