import {displayFood} from './dedupe';
import {countryCode} from '../utils/region';
import React, { useRef, useState } from 'react';
import { Animated, View, Image, ActivityIndicator, Linking } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useIsFocused } from '@react-navigation/native';
import * as Picker from 'expo-image-picker';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import { Ionicons } from '@expo/vector-icons';
import { Button, Label, Page, Reveal, line, useMotion, native } from '../training/ui';
import { Card, Tabs, Field, useDiary } from './ui';
import { fromCode } from './model';
import { FIELDS, gtin } from '../../backend/product';
import { cacheFood, findCachedFood } from './foodCache';
import { marketSearch, labelFor } from './marketIndex';
import { useLocalKey } from '../context/local';
import * as Crypto from 'expo-crypto';
import { useFoodAI } from './recognition';
import { estimateMeal } from '../services/geminiService';
import { compactPhoto } from './Food';
function ScanGuide({ busy, t, barcode }) {
  const value = useRef(new Animated.Value(0)).current;
  const motion = useMotion();
  React.useEffect(() => {
    if (!motion) return;
    const a = Animated.loop(
      Animated.sequence(
        [1, 0].map((toValue) =>
          Animated.timing(value, { toValue, duration: 1350, useNativeDriver: native }),
        ),
      ),
    );
    a.start();
    return () => a.stop();
  }, [motion]);
  const height = barcode ? 105 : 212;
  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: busy ? '#04151a50' : 'transparent',
      }}
    >
      <View
        style={{
          width: '83%',
          height,
          borderRadius: 22,
          borderColor: '#ffffff88',
          borderWidth: 1,
          overflow: 'hidden',
        }}
      >
        <Animated.View
          style={{
            backgroundColor: t.primaryLight,
            height: 3,
            transform: [
              {
                translateY: motion
                  ? value.interpolate({ inputRange: [0, 1], outputRange: [6, height - 9] })
                  : height / 2,
              },
            ],
          }}
        />
      </View>
      {busy && (
        <View
          style={{
            ...line,
            position: 'absolute',
            bottom: 9,
            paddingVertical: 8,
            paddingHorizontal: 15,
            borderRadius: 24,
            backgroundColor: t.background,
          }}
        >
          <ActivityIndicator color={t.primary} />
          <Label bold>{barcode ? 'Looking up product…' : 'Reading nutrition…'}</Label>
        </View>
      )}
    </View>
  );
}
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
  const ai = useFoodAI();
  const namespace = useLocalKey('lookupFoods');
  const active = useRef(null);
  React.useEffect(() => () => active.current?.abort(), []);
  const { options, configure, t, prefs } = useDiary(),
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
    n.replace('FoodDetail', { date, item, mealSlot: route.params?.mealSlot });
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
  async function read(raw) {
    if (scanning.current) return;
    const value = String(raw).replace(/[ -]/g, '');
    if (!gtin(value)) return fail('Check the digits or photograph the nutrition panel.');
    scanning.current = true;
    type(value);
    enable(false);
    lock(true);
    fail('');
    const controller = new AbortController();
    active.current = controller;
    const timer = setTimeout(() => controller.abort(), 12000);
    try {
      const region = countryCode(prefs.country) || 'ZZ';
      const product = marketSearch(value, 1, region)[0];
      if (product?.needsReview) throw Error('Check the label');
      // A newly verified regional panel supersedes a prior online lookup.
      let item = labelFor(product || { barcode: value }, region) ||
        (await findCachedFood(namespace, value, undefined, region));
      if (item?.needsReview) throw Error('Check the label');
      if (!item) {
        const res = await fetch(
          'https://world.openfoodfacts.org/api/v2/product/' + value + '.json?fields=' + FIELDS,
          {
            signal: controller.signal,
            headers: { 'User-Agent': 'MFIT/1.0 (github.com/aprameya-official/Mfit)' },
          },
        );
        if (!res.ok) throw Error('No product');
        const { product } = await res.json();
        if (String(product?.code).padStart(14, '0') !== value.padStart(14, '0'))
          throw Error('Wrong barcode');
        item = {...fromCode(product, true),market:region};
        await cacheFood(namespace, item, value);
      }
      if (n.isFocused() && !controller.signal.aborted) open(displayFood(item));
    } catch {
      fail('No complete match. Scan the nutrition label or enter the values on the pack.');
    } finally {
      clearTimeout(timer);
      active.current = null;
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
      const label = mode === 'Food label';
      const scanKey =
        'scan:' +
        (label ? 'label:' : 'meal:') + (countryCode(prefs.country)||'XX')+':'+
        (await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, jpg.base64));
      const previous = await findCachedFood(namespace, scanKey);
      if (previous) {
        const { barcode: previousCode, ...reused } = previous;
        if (label && gtin(code)) reused.barcode = code;
        if (n.isFocused()) open({ ...reused, photo });
        return;
      }
      const data = await estimateMeal(
        mode === 'Food label'
          ? 'Read the nutrition label for one serving.'
          : 'Estimate this meal and its ingredients. Region: '+(countryCode(prefs.country)||'unspecified'),
        jpg.base64,
        label ? 'label' : 'photo',
      );
      const result = { ...data, scanKey };
      // Bind a fallback label to the barcode only when the user confirms Add.
      await cacheFood(namespace, result);
      if (label && gtin(code)) result.barcode = code;
      if (n.isFocused()) open({ ...result, photo });
    } catch (error) {
      fail(error?.code === 'food/attestation' ? error.message : 'No food details returned. Try a clearer photo or enter values manually.');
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
            <View
              style={{
                width: 180,
                height: 180,
                borderRadius: 90,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: t.primary + '10',
                borderWidth: 1,
                borderColor: t.primary + '25',
              }}
            >
              <Ionicons size={90} color={t.primary} name={tips[tutorial][0]} />
            </View>
            <View style={{ ...line, position: 'absolute', bottom: 22, gap: 5 }}>
              {tips.map((tip, i) => (
                <View
                  key={i}
                  style={{
                    height: 5,
                    width: i === tutorial ? 25 : 6,
                    borderRadius: 4,
                    backgroundColor: i === tutorial ? t.primary : t.borderLight,
                  }}
                />
              ))}
            </View>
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
          disabled={busy}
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
            type('');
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
        {(on || busy) && <ScanGuide busy={busy} t={t} barcode={barcode} />}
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
          <Button primary disabled={busy || !code.trim()} onPress={() => read(code)}>
            Look up product
          </Button>
          <Label muted onPress={() => Linking.openURL('https://world.openfoodfacts.org/')}>
            Unknown codes are checked on Open Food Facts · ODbL ↗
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
          {ai.available ? (
            <>
              <Label muted>
                Analyze just the food or label with Gemini. You can edit every serving before logging.
              </Label>
              <Button primary disabled={!uri || busy} onPress={() => ai.request(() => analyze(true))}>
                Analyze photo
              </Button>
            </>
          ) : (
            <Label muted>
              AI analysis is unavailable for this profile or build. Attach a photo and enter the values
              below.
            </Label>
          )}
        </>
      )}

      {!!error && <Label color={t.error}>{error}</Label>}
      {!!error && barcode && (
        <Button
          icon="document-text-outline"
          onPress={() => {
            reset();
            select('Food label');
            start();
          }}
        >
          Read the nutrition label
        </Button>
      )}
      <Button
        disabled={busy}
        onPress={() => (uri ? analyze(false) : open(gtin(code) ? { barcode: code } : {}))}
      >
        Enter manually
      </Button>
    </Page>
  );
}
