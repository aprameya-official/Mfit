import { useOnboarding } from '../context/OnboardingContext';
import React, { useState, useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo-modules-core';
import { Button, Label, Reveal } from '../training/ui';
import { Field } from './ui';
import Sheet from '../training/Sheet';
export default function Voice({ close, accept }) {
  const { prefs } = useOnboarding();
  const lang = { es: 'es-ES', hi: 'hi-IN' }[prefs.language] || 'en-IN';
  const [value, type] = useState(''),
    [busy, set] = useState(false),
    [error, fail] = useState('');
  const active = useRef(null),
    live = useRef(true);
  function stop() {
    active.current?.();
    active.current = null;
    set(false);
  }
  useEffect(() => {
    live.current = true;
    return () => {
      live.current = false;
      active.current?.();
    };
  }, []);
  function problem() {
    fail('Speech unavailable. Check microphone access or use keyboard dictation.');
    stop();
  }
  async function listen() {
    stop();
    set(true);
    fail('');
    try {
      if (Platform.OS === 'web') {
        const Recognizer = window.SpeechRecognition || window.webkitSpeechRecognition;
        const r = new Recognizer();
        r.interimResults = true;
        r.lang = lang;
        r.onresult = (e) => type(e.results[0][0].transcript);
        r.onend = () => set(false);
        r.onerror = problem;
        active.current = () => {
          r.onerror = null;
          r.onend = null;
          r.onresult = null;
          r.abort();
        };
        r.start();
      } else {
        const r = requireOptionalNativeModule('ExpoSpeechRecognition');
        if (!r || !(await r.requestPermissionsAsync()).granted) return problem();
        if (!live.current) return;
        const events = [
          r.addListener('result', (e) => type(e.results[0]?.transcript || '')),
          r.addListener('end', () => set(false)),
          r.addListener('error', problem),
        ];
        active.current = () => {
          events.forEach((x) => x.remove());
          r.abort();
        };
        r.start({ lang, interimResults: true });
      }
    } catch {
      problem();
    }
  }
  return (
    <Sheet title="Voice log" close={close}>
      <Label muted>
        Your device’s speech service may process audio remotely. MFIT keeps only the food you choose to
        log.
      </Label>
      {busy && (
        <Reveal>
          <Label bold size={24}>
            Listening…
          </Label>
        </Reveal>
      )}
      <Field label="Meal description" value={value} onChange={type} placeholder="2 chapatis and dal" />
      {!!error && <Label>{error}</Label>}
      <Button icon={busy ? 'stop' : 'mic'} onPress={busy ? stop : listen}>
        {busy ? 'Stop' : 'Start listening'}
      </Button>
      <Button primary disabled={!value.trim()} onPress={() => accept(value)}>
        Review description
      </Button>
    </Sheet>
  );
}
