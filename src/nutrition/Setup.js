import React, { useState, useEffect } from 'react';
import { View, Pressable, ScrollView, Linking } from 'react-native';
import Svg, { Path, Circle } from 'react-native-svg';
import { Button, Label, Page, line, Reveal, useMotion } from '../training/ui';
import { Card, Link, Field, Tabs, Ring, useDiary, dateLabel } from './ui';
import { dayKey, offset } from '../utils/training';
import { goals, num, macros, micros, unit, title } from './model';
const diets = [
  'Balanced',
  'Whole-food focus',
  'Mediterranean',
  'Flexitarian',
  'Pescetarian',
  'Vegetarian',
  'Vegan',
  'Low-carb',
  'Keto',
  'Paleo',
  'Halal',
  'Carnivore',
];
export function NutritionSetup({ navigation: n, route }) {
  const { prefs, updatePrefs, options, configure, targets, t, logWeight, getLatestWeight } = useDiary();
  const initial = route.name === 'OnboardingNutrition',
    editOnly = route.name === 'Targets';
  const [p, patch] = useState({
    ...prefs,
    ...options.profile,
    weight: getLatestWeight(prefs.weight),
    pace: options.pace || 0.25,
    addBurn: !!options.addBurn,
    steps: options.steps || 10000,
    diet: prefs.diet === 'any' ? 'Balanced' : prefs.diet,
    workoutDays: prefs.workoutDays || 4,
  });
  const edit = (x) => patch({ ...p, ...x });
  const [step, go] = useState(editOnly ? 5 : 0),
    [data, change] = useState(targets),
    [more, expand] = useState(false),
    [percent, set] = useState(0);
  const motion = useMotion(),
    estimated = goals(p),
    delta = Number(p.goalWeight) - Number(p.weight);
  const days = Math.round((7 * Math.abs(delta)) / p.pace);
  const end = Number.isFinite(days) && days <= 3650 ? offset(dayKey(), days) : null;
  const valid =
    num(p.weight) >= 30 &&
    num(p.weight) <= 300 &&
    num(p.height) >= 91 &&
    num(p.height) <= 250 &&
    num(p.age) >= 14 &&
    num(p.age) <= 100 &&
    num(p.goalWeight) >= 30 &&
    num(p.goalWeight) <= 300 &&
    num(p.steps) <= 200000;
  const titles = [
    'Your nutrition profile',
    'Your goal',
    'Your routine',
    'Daily budget',
    'Building your plan',
    'Daily targets',
  ];
  const done = () => (initial ? n.navigate('Ready') : n.goBack());
  function save() {
    const values = Object.fromEntries([...macros, ...micros].map((k) => [k, num(data[k])]));
    if (editOnly) {
      updatePrefs({ nutritionTargets: values });
      return done();
    }
    const {
      nickname,
      obstacle,
      motivation,
      coach,
      manualOnly,
      gender,
      diet,
      age,
      height,
      weight,
      goalWeight,
      steps,
      pace,
      addBurn,
    } = p;
    if (getLatestWeight(0) && num(weight) !== getLatestWeight(0)) logWeight(num(weight));
    configure({
      profile: { nickname, obstacle, motivation, coach, manualOnly },
      pace,
      steps: num(steps),
      addBurn,
      setup: true,
      startWeight: options.startWeight || num(weight),
    });
    updatePrefs({
      age: num(age),
      height: num(height),
      weight: num(weight),
      goalWeight: num(goalWeight),
      diet: diet?.toLowerCase(),
      gender,
      nutritionTargets: values,
    });
    done();
  }
  useEffect(() => {
    if (step !== 4) return;
    if (!motion) {
      go(5);
      return;
    }
    const start = Date.now(),
      id = setInterval(() => {
        const v = Math.min(100, Math.floor((Date.now() - start) / 16));
        set(v);
        if (v === 100) {
          clearInterval(id);
          go(5);
        }
      }, 40);
    return () => clearInterval(id);
  }, [step]);
  function next() {
    if (step === 5) return save();
    if (step === 3) {
      set(0);
      change({ ...targets, ...(estimated || {}) });
    }
    go(step + 1);
  }
  const back = () => (step === 0 || editOnly ? n.goBack() : go(step >= 4 ? 3 : step - 1));
  const input = (key, label, number = true) => (
    <Field
      style={{ flex: 1 }}
      label={label}
      number={number}
      value={p[key]}
      onChange={(v) => edit({ [key]: v })}
    />
  );
  const choices = (key, items) => (
    <Card>
      {items.map((s) => (
        <Pressable
          accessibilityRole="radio"
          accessibilityState={{ checked: p[key] === s }}
          key={s}
          style={{ ...line, minHeight: 40 }}
          onPress={() => edit({ [key]: s })}
        >
          <Label bold style={{ flex: 1 }}>
            {s}
          </Label>
          <Label size={20} color={p[key] === s ? t.primary : t.textSecondary}>
            {p[key] === s ? '●' : '○'}
          </Label>
        </Pressable>
      ))}
    </Card>
  );
  return (
    <Page
      key={step}
      title={titles[step]}
      back={back}
      trailing={initial && <Button onPress={done}>Skip</Button>}
      footer={
        step !== 4 && (
          <Button primary disabled={!editOnly && !valid} onPress={next}>
            {step === 5 ? 'Save targets' : 'Continue'}
          </Button>
        )
      }
    >
      {!editOnly && (
        <View style={{ height: 5, borderRadius: 4, backgroundColor: t.surfaceLight }}>
          <View
            style={{
              width: ((step + 1) * 100) / 6 + '%',
              height: 5,
              borderRadius: 4,
              backgroundColor: t.primary,
            }}
          />
        </View>
      )}
      <Reveal key={step} style={{ gap: 16 }}>
        {step === 0 && (
          <>
            <Label bold size={25}>
              Let’s plan your meals
            </Label>
            <Label muted>
              Use your MFIT details or make changes here. Skip to track without a calorie target.
            </Label>
            {input('nickname', 'What should we call you?', false)}
            <Label bold>Sex for the estimate</Label>
            <Tabs
              items={['male', 'female', 'other']}
              active={p.gender}
              select={(gender) => edit({ gender })}
            />
            <View style={line}>
              {input('age', 'Age')}
              {input('height', 'Height (cm)')}
            </View>
            <View style={line}>
              {input('weight', 'Current kg')}
              {input('goalWeight', 'Goal kg')}
            </View>
            {input('steps', 'Daily step goal')}
            <Card>
              <Link
                name="Use my own targets"
                checked={!!p.manualOnly}
                sub="Choose this during pregnancy, breastfeeding or if you have specific dietary needs."
                onPress={() => edit({ manualOnly: !p.manualOnly })}
              />
            </Card>
            {!valid && <Label color={t.error}>Check your age, height, weights and step goal.</Label>}
          </>
        )}
        {step === 1 && (
          <>
            <Label bold size={28}>
              {delta === 0
                ? 'Maintain your weight'
                : (delta > 0 ? 'Gain ' : 'Lose ') + Math.abs(delta).toFixed(1) + ' kg'}
            </Label>
            {!!delta && estimated && (
              <>
                <Label muted>
                  Choose a planning pace. The date is a projection based on a constant weekly change.
                </Label>
                <Tabs
                  items={['0.25 kg / week', '0.5 kg / week']}
                  active={p.pace + ' kg / week'}
                  select={(v) => edit({ pace: parseFloat(v) })}
                />
              </>
            )}
            <Card>
              <Label bold>Weight goal</Label>
              <Svg viewBox="0 0 300 105" height={110} width="100%">
                <Path
                  d={
                    'M10 ' +
                    (delta > 0 ? 90 : 15) +
                    ' C 120 ' +
                    (delta > 0 ? 90 : 15) +
                    ' 160 ' +
                    (delta < 0 ? 90 : 15) +
                    ' 288 ' +
                    (delta < 0 ? 90 : 15)
                  }
                  stroke={t.primary}
                  fill="none"
                  strokeWidth={4}
                />
                <Circle cx="288" cy={delta < 0 ? 90 : 15} r="7" fill={t.primary} />
              </Svg>
              <View style={{ ...line, justifyContent: 'space-between' }}>
                <Label>{p.weight} kg</Label>
                <Label bold>{p.goalWeight} kg</Label>
              </View>
              {!!delta && estimated && end && <Label muted>Projected · {dateLabel(end)}</Label>}
            </Card>
            <Label bold>Diet preference</Label>
            <View style={{ ...line, flexWrap: 'wrap' }}>
              {diets.map((d) => (
                <Button
                  key={d}
                  active={p.diet?.toLowerCase() === d.toLowerCase()}
                  onPress={() => edit({ diet: d })}
                >
                  {d}
                </Button>
              ))}
            </View>
          </>
        )}
        {step === 2 && (
          <>
            <Label bold size={22}>
              What gets in the way?
            </Label>
            {choices('obstacle', [
              'Consistency',
              'Eating habits',
              'Finding support',
              'Busy schedule',
              'Meal ideas',
            ])}
            <Label bold size={22}>
              What matters most?
            </Label>
            {choices('motivation', ['Eat healthier', 'More energy', 'Stay motivated', 'Feel better'])}
            <Link
              name="I work with a coach or dietitian"
              checked={!!p.coach}
              onPress={() => edit({ coach: !p.coach })}
            />
          </>
        )}
        {step === 3 && (
          <>
            <Label bold size={25}>
              Add active calories to your budget?
            </Label>
            <Label muted>
              Use calories entered with workouts or activity. With this on, the starting estimate uses a
              lower baseline to reduce double counting.
            </Label>
            <Card>
              <Link
                icon="flame"
                name="Add active calories"
                checked={p.addBurn}
                onPress={() => edit({ addBurn: !p.addBurn })}
              />
              <Label muted>{p.workoutDays} planned workouts per week</Label>
              <Label bold size={24}>
                {estimated ? estimated.calories + ' kcal' : 'Manual targets'}
              </Label>
            </Card>
            <Label muted>
              Review all estimates before saving. Use your own targets if you have individual needs.
            </Label>
          </>
        )}
        {step === 4 && (
          <View style={{ gap: 18, alignItems: 'center', paddingVertical: 60 }}>
            <Ring size={144} value={percent} target={100}>
              <Label bold size={28}>
                {percent}%
              </Label>
            </Ring>
            <Label bold size={23}>
              Preparing your daily goals
            </Label>
            {macros.map((k, i) => (
              <Label key={k}>
                {percent > i * 23 ? '✓  ' : ''}
                {title(k)}
              </Label>
            ))}
          </View>
        )}
        {step === 5 && (
          <>
            <Label bold size={23}>
              {p.nickname ? p.nickname + ', your daily goals' : 'Your daily goals'}
            </Label>
            <Label muted>
              Enter your own daily goals. Leave a field blank to track intake without a target.
            </Label>
            <Card>
              {[...macros, ...(more ? micros : [])].map((k) => (
                <View key={k} style={line}>
                  <Label bold style={{ flex: 1 }}>
                    {title(k)} · {unit(k)}
                  </Label>
                  <Field
                    number
                    style={{ width: 110 }}
                    placeholder={k}
                    value={data[k] || ''}
                    onChange={(v) => change({ ...data, [k]: v })}
                  />
                </View>
              ))}
            </Card>
            <Button onPress={() => expand(!more)}>
              {more ? 'Hide micronutrients' : 'View micronutrients'}
            </Button>
            <View style={line}>
              <Button onPress={() => change(targets)}>Revert</Button>
              <Button
                disabled={!estimated}
                style={{ flex: 1 }}
                onPress={() => change({ ...data, ...estimated })}
              >
                Auto generate goals
              </Button>
            </View>
            <Label muted>
              {estimated
                ? 'Estimate uses resting energy, MFIT activity and pace assumptions, then splits calories 25% protein, 50% carbs and 25% fat. Adjust to your needs.'
                : 'Automatic estimates are limited to supported adult profiles and goal ranges. Use targets from your clinician or leave them blank.'}
            </Label>
            <Label
              color={t.primary}
              onPress={() => Linking.openURL('https://pubmed.ncbi.nlm.nih.gov/2305711/')}
            >
              About the resting energy calculation ↗
            </Label>
          </>
        )}
      </Reveal>
    </Page>
  );
}
