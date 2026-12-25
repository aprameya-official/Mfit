import React, { useRef, useState } from 'react';
import { View, Image, ActivityIndicator, Linking } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useIsFocused } from '@react-navigation/native';
import * as Picker from 'expo-image-picker';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import { Ionicons } from '@expo/vector-icons';
import { Button, Label, Page, Reveal, line } from '../training/ui';
import { Card, Tabs, Field, useDiary } from './ui';
import { fromCode } from './model';
import { aiAvailable, estimateMeal } from '../services/geminiService';
import { compactPhoto } from './Food';
const tips = [
  ['camera-outline', 'Frame the whole meal', 'Use even lighting and keep all the ingredients in view.'],
  [
    'scan-outline',
    'Choose a capture mode',
    'Scan a product code, photograph a nutrition label or take a picture of a meal.',
  ],
  ['create-outline', 'Check every portion', 'Review estimates and adjust ingredients before saving.'],
];
export default function Scan({ navigation: n, route }) {
  const { options, configure, t } = useDiary(),
    focused = useIsFocused(),
    camera = useRef(null),
    scanning = useRef(false);
  const [access, request] = useCameraPermissions(),
    [mode, select] = useState(route.params?.mode || 'Scan food'),
    [tutorial, step] = useState(options.tutorial ? -1 : 0),
    [on, enable] = useState(false),
    [light, torch] = useState(false),
    [uri, preview] = useState(''),
    [busy, lock] = useState(false),
    [code, type] = useState(''),
    [error, fail] = useState('');
  const barcode = mode === 'Barcode',
    date = route.params?.date;
  function reset() {
    enable(false);
    preview('');
    fail('');
    torch(false);
    scanning.current = false;
  }
  function open(item) {
    n.replace('FoodDetail', { date, item });
  }
  async function start() {
    try {
      if (access?.granted || (await request()).granted) {
        reset();
        enable(true);
      } else fail('Allow camera access in Settings or choose a photo.');
    } catch {
      fail('Camera unavailable.');
    }
  }
  async function read(value) {
    if (scanning.current || !/^\d{8,14}$/.test(value)) return;
    scanning.current = true;
    type(value);
    enable(false);
    lock(true);
    fail('');
    const controller = new AbortController(),
      timer = setTimeout(() => controller.abort(), 12000);
    try {
      const res = await fetch(
        'https://world.openfoodfacts.org/api/v2/product/' +
          value +
          '.json?fields=product_name,brands,nutriments',
        {
          signal: controller.signal,
          headers: { 'User-Agent': 'MFIT/1.0 (github.com/aprameya-official/Mfit)' },
        },
      );
      if (!res.ok) throw Error();
      open({ ...fromCode((await res.json()).product), barcode: value });
    } catch {
      fail('Product not found or network unavailable. Enter the label manually.');
    } finally {
      clearTimeout(timer);
      lock(false);
      scanning.current = false;
    }
  }
  async function capture(gallery) {
    try {
      const image = gallery
        ? (await Picker.launchImageLibraryAsync({ mediaTypes: ['images'] })).assets?.[0]
        : await camera.current?.takePictureAsync({ quality: 0.8 });
      if (image) {
        reset();
        preview(image.uri);
      }
    } catch {
      fail('Could not load this image.');
    }
  }
  async function analyze(online) {
    lock(true);
    fail('');
    try {
      const photo = await compactPhoto(uri);
      if (!online) return open({ photo });
      const jpg = await manipulateAsync(uri, [{ resize: { width: 1040 } }], {
        compress: 0.75,
        format: SaveFormat.JPEG,
        base64: true,
      });
      if (jpg.base64.length > 4500000) throw Error();
      const data = await estimateMeal(
        mode === 'Food label'
          ? 'Read the nutrition label for one serving.'
          : 'Estimate this meal and its ingredients.',
        jpg.base64,
      );
      open({ ...data, photo });
    } catch {
      fail('Unable to read this photo. Try again or enter values manually.');
    } finally {
      lock(false);
    }
  }
  function next() {
    if (tutorial === 2) {
      step(-1);
      configure({ tutorial: true });
    } else step(tutorial + 1);
  }
  if (tutorial >= 0)
    return (
      <Page
        title="Food scanner"
        back={() => n.goBack()}
        trailing={
          <Button
            onPress={() => {
              step(-1);
              configure({ tutorial: true });
            }}
          >
            Skip
          </Button>
        }
        footer={
          <Button primary onPress={next}>
            {tutorial === 2 ? 'Got it' : 'Next'}
          </Button>
        }
      >
        <Reveal key={tutorial} style={{ gap: 20 }}>
          <Card style={{ height: 310, justifyContent: 'center', alignItems: 'center' }}>
            <Ionicons size={126} color={t.primary} name={tips[tutorial][0]} />
          </Card>
          <Label bold size={26}>
            {tips[tutorial][1]}
          </Label>
          <Label muted size={17}>
            {tips[tutorial][2]}
          </Label>
        </Reveal>
      </Page>
    );
  return (
    <Page
      title="Food scanner"
      back={() => n.goBack()}
      trailing={
        <Button
          icon="help-circle-outline"
          label="Scanner tips"
          onPress={() => {
            reset();
            step(0);
          }}
        />
      }
    >
      <Tabs
        items={['Scan food', 'Barcode', 'Food label']}
        active={mode}
        select={(v) => {
          if (!busy) {
            reset();
            select(v);
          }
        }}
      />
      <Card
        style={{
          height: 310,
          padding: 0,
          overflow: 'hidden',
          justifyContent: 'center',
          alignItems: 'center',
        }}
      >
        {uri ? (
          <Image source={{ uri }} resizeMode="contain" style={{ width: '100%', height: '100%' }} />
        ) : on && focused ? (
          <CameraView
            style={{ width: '100%', height: '100%' }}
            ref={camera}
            enableTorch={light}
            barcodeScannerSettings={{ barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e', 'itf14'] }}
            onBarcodeScanned={barcode ? (e) => read(e.data) : undefined}
            onMountError={() => {
              reset();
              fail('Camera could not start.');
            }}
          />
        ) : (
          <>
            <Ionicons name={barcode ? 'barcode-outline' : 'scan-outline'} color={t.primary} size={95} />
            <Button onPress={start} disabled={busy}>
              Open camera
            </Button>
          </>
        )}
      </Card>
      {on && (
        <View style={line}>
          <Button icon="flash" label="Flash" active={light} onPress={() => torch(!light)} />
          {!barcode && (
            <Button primary style={{ flex: 1 }} onPress={() => capture(false)}>
              Take photo
            </Button>
          )}
          <Button onPress={reset}>Close</Button>
        </View>
      )}
      {barcode ? (
        <>
          <Field label="Product barcode" value={code} onChange={type} />
          <Button primary disabled={busy || !/^\d{8,14}$/.test(code)} onPress={() => read(code)}>
            Look up product
          </Button>
          <Label muted onPress={() => Linking.openURL('https://world.openfoodfacts.org/')}>
            Scanned codes are sent to Open Food Facts · ODbL ↗
          </Label>
        </>
      ) : (
        <>
          {!uri ? (
            <Button icon="image-outline" onPress={() => capture(true)}>
              Choose photo
            </Button>
          ) : (
            <Button disabled={busy} onPress={reset}>
              Retake
            </Button>
          )}
          {aiAvailable() ? (
            <>
              <Label muted>
                Analyze sends the selected photo to MFIT’s AI service. Check the result before logging.
              </Label>
              <Button primary disabled={!uri || busy} onPress={() => analyze(true)}>
                Analyze photo
              </Button>
            </>
          ) : (
            <Label muted>
              Automatic photo and label analysis requires a verified account and a configured planner.
              Attach a photo and enter the values below.
            </Label>
          )}
        </>
      )}
      {busy && <ActivityIndicator color={t.primary} />}
      {!!error && <Label color={t.error}>{error}</Label>}
      <Button disabled={busy} onPress={() => (uri ? analyze(false) : open({ barcode: code }))}>
        Enter manually
      </Button>
    </Page>
  );
}
