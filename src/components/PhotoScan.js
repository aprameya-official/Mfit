import React, { useState, useRef } from 'react';
import { View, Image, Platform, ActivityIndicator } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Picker from 'expo-image-picker';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import { Ionicons } from '@expo/vector-icons';
import { Page, Button, Label, line } from '../training/ui';
import { useTheme } from '../context/ThemeContext';
import { aiAvailable, analyzeFoodRealtime } from '../services/geminiService';
import { useIsFocused } from '@react-navigation/native';

export default function PhotoScan({ navigation: n, route, body = false }) {
  const { theme: t } = useTheme();
  const [permission, request] = useCameraPermissions();
  const camera = useRef(null),
    focused = useIsFocused();
  const [active, setActive] = useState(false),
    [ready, setReady] = useState(false),
    [busy, lock] = useState(false),
    [torch, light] = useState(false),
    [facing, face] = useState('back');
  const [photo, preview] = useState(null),
    [error, report] = useState(''),
    [estimate, show] = useState('');
  const [mealSlot, choose] = useState('snack');
  function close() {
    setActive(false);
    setReady(false);
    light(false);
    preview(null);
    show('');
    report('');
  }
  async function run(fn) {
    if (busy) return;
    lock(true);
    report('');
    try {
      await fn();
    } catch {
      report('Could not finish. Check permissions and try again or choose another photo.');
    } finally {
      lock(false);
    }
  }
  async function openCamera() {
    const result = permission?.granted ? permission : await request();
    if (result.granted) setActive(true);
    else report('Allow camera access in Settings or choose a photo instead.');
  }
  async function prepare(image) {
    if (!image?.uri) return;
    const max = 1080;
    const resize =
      Math.max(image.width, image.height) > max
        ? [{ resize: image.width > image.height ? { width: max } : { height: max } }]
        : [];
    const result = await manipulateAsync(image.uri, resize, {
      format: SaveFormat.JPEG,
      compress: 0.78,
      base64: true,
    });
    if (!result.base64 || result.base64.length > 4600000) throw Error('Image size');
    close();
    preview(result);
  }
  async function gallery() {
    const result = await Picker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 1,
      allowsMultipleSelection: false,
    });
    if (!result.canceled) await prepare(result.assets[0]);
  }
  async function identify() {
    const result = await analyzeFoodRealtime(photo.base64);
    show(
      result?.name
        ? result.name + ' · about ' + result.calories + ' kcal per 100 g'
        : 'Food not recognized. Try another photo.',
    );
  }
  const frame = {
    borderRadius: 24,
    backgroundColor: t.surface,
    overflow: 'hidden',
    aspectRatio: body ? 0.85 : 1.18,
    width: '100%',
    maxWidth: 460,
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
  };
  return (
    <Page
      title={body ? 'Progress photo' : 'Food scan'}
      back={active || photo ? close : () => n.goBack()}
    >
      {photo ? (
        <View style={frame}>
          <Image
            style={{ width: '100%', height: '100%' }}
            resizeMode="contain"
            source={{ uri: photo.uri }}
          />
        </View>
      ) : active && focused ? (
        <View style={frame}>
          <CameraView
            ref={camera}
            facing={facing}
            enableTorch={torch}
            onCameraReady={() => setReady(true)}
            onMountError={() => {
              close();
              report('Camera unavailable. Choose an existing photo instead.');
            }}
            style={{ width: '100%', height: '100%' }}
          />
        </View>
      ) : (
        <View style={{ ...frame, gap: 14 }}>
          <Ionicons name={body ? 'body-outline' : 'restaurant-outline'} color={t.primary} size={58} />
          <Label bold size={19}>
            {body ? 'Use a clear, clothed photo' : 'Fit the whole meal in frame'}
          </Label>
          <Label muted>Use good lighting and a plain background.</Label>
        </View>
      )}
      {!!error && (
        <Label accessibilityRole="alert" color={t.error}>
          {error}
        </Label>
      )}
      {busy && <ActivityIndicator color={t.primary} />}
      {photo ? (
        <>
          {!body && (
            <>
              <Label bold>Log as</Label>
              <View style={{ ...line, flexWrap: 'wrap' }}>
                {['breakfast', 'lunch', 'dinner', 'snack'].map((slot) => (
                  <Button key={slot} active={mealSlot === slot} onPress={() => choose(slot)}>
                    {slot[0].toUpperCase() + slot.slice(1)}
                  </Button>
                ))}
              </View>
            </>
          )}
          <Label muted>
            Analysis sends this photo{body ? ' and your profile details' : ''} to Google Gemini through
            MFIT. Results are estimates.
          </Label>
          {aiAvailable() ? (
            <>
              <Button
                primary
                icon="sparkles-outline"
                disabled={busy}
                onPress={() =>
                  n.replace(body ? 'PhysiqueAnalysis' : 'NutritionalAnalysis', {
                    uri: photo.uri,
                    base64Image: photo.base64,
                    mealSlot,
                    date: route.params?.date,
                  })
                }
              >
                Send for analysis
              </Button>
              {!body && (
                <Button disabled={busy} onPress={() => run(identify)}>
                  Send for a quick estimate
                </Button>
              )}
              {!!estimate && <Label bold>{estimate}</Label>}
            </>
          ) : (
            <Label muted>Analysis requires a verified account and a connected planner.</Label>
          )}
          <Button disabled={busy} onPress={close}>
            Choose again
          </Button>
        </>
      ) : active ? (
        <View style={line}>
          <Button
            label="Switch camera"
            icon="camera-reverse-outline"
            onPress={() => {
              light(false);
              face(facing === 'back' ? 'front' : 'back');
            }}
          />
          <Button
            style={{ flex: 1 }}
            primary
            disabled={!ready || busy}
            onPress={() =>
              run(async () => prepare(await camera.current?.takePictureAsync({ quality: 0.85 })))
            }
          >
            Take photo
          </Button>
          {Platform.OS !== 'web' && facing === 'back' && (
            <Button icon="flash-outline" label="Torch" active={torch} onPress={() => light(!torch)} />
          )}
        </View>
      ) : (
        <>
          <Label muted>Review the photo before deciding whether to send it for analysis.</Label>
          <Button primary icon="camera-outline" disabled={busy} onPress={() => run(openCamera)}>
            Open camera
          </Button>
          <Button icon="images-outline" disabled={busy} onPress={() => run(gallery)}>
            Choose photo
          </Button>
        </>
      )}
      {!body && (
        <Button onPress={() => n.replace('FoodSearch', { date: route.params?.date, mealSlot })}>
          Search foods instead
        </Button>
      )}
    </Page>
  );
}
