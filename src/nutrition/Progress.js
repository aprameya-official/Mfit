import React, { useState } from 'react';
import { ScrollView, View, Image, Platform, Pressable, Alert } from 'react-native';
import * as Picker from 'expo-image-picker';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import Svg, { Polyline, Circle } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { Page, Button, Label, line, Reveal } from '../training/ui';
import Sheet from '../training/Sheet';
import { confirmAction } from '../training/confirm';
import { dayKey, offset } from '../utils/training';
import { Card, Tabs, Link, Field, useDiary, dateLabel, share } from './ui';
import { compactPhoto } from './Food';
import { round, num } from './model';
export function Milestones({ navigation: n }) {
  const { stats, t } = useDiary();
  return (
    <Page
      back={() => n.goBack()}
      title="Milestones"
      trailing={
        <Button
          label="Share milestones"
          icon="share-outline"
          onPress={() =>
            share('MFIT · ' + stats.streak + ' day streak · ' + stats.earned.length + ' badges earned')
          }
        />
      }
    >
      <View style={line}>
        {[
          [stats.streak, 'Day streak', 'flame'],
          [stats.earned.length, 'Badges earned', 'trophy'],
        ].map(([value, label, icon]) => (
          <Card key={label} style={{ flex: 1 }}>
            <Ionicons name={icon} color={t.warning} size={34} />
            <Label bold size={26}>
              {value}
            </Label>
            <Label muted>{label}</Label>
          </Card>
        ))}
      </View>
      <Label muted>
        Longest streak · {stats.best} days / {stats.earned.length} of {stats.badges.length} badges
      </Label>
      <View style={{ ...line, flexWrap: 'wrap', gap: 8, alignItems: 'stretch' }}>
        {stats.badges.map((b) => (
          <View key={b.name} style={{ width: '31%', gap: 8, alignItems: 'center', paddingVertical: 10 }}>
            <View
              style={{
                alignItems: 'center',
                justifyContent: 'center',
                width: 64,
                height: 64,
                borderRadius: 24,
                backgroundColor: b.won ? t.primary + '22' : t.surface,
              }}
            >
              <Ionicons name={b.icon} color={b.won ? t.primary : t.textTertiary} size={30} />
            </View>
            <Label bold size={12} style={{ textAlign: 'center' }}>
              {b.name}
            </Label>
            <Label muted size={11}>
              {b.won ? 'Earned' : b.count + ' / ' + b.n}
            </Label>
          </View>
        ))}
      </View>
    </Page>
  );
}
function WeightChart({ rows }) {
  const { t } = useDiary(),
    values = rows.map((x) => x.kg),
    min = Math.min(...values),
    max = Math.max(...values);
  const points = values.map((v, i) => [
    8 + (i * 284) / Math.max(1, values.length - 1),
    94 - (80 * (v - min)) / Math.max(1, max - min),
  ]);
  const [selected, pick] = useState(null);
  const point = rows.find((r) => r.date === selected) || rows.at(-1);
  if (rows.length === 1)
    return <Label muted>{dateLabel(point.date)} · Log another weight to see your trend.</Label>;
  if (!rows.length) return <Label muted>Your chart will appear after your first weigh-in.</Label>;
  return (
    <>
      <View style={{ ...line, justifyContent: 'space-between' }}>
        <Label muted>{dateLabel(point.date)}</Label>
        <Label bold color={t.primary}>
          {point.kg} kg
        </Label>
      </View>
      <Svg width="100%" height={116} viewBox="0 0 300 106">
        <Polyline
          points={points.map((p) => p.join(',')).join(' ')}
          fill="none"
          stroke={t.primary}
          strokeWidth={3}
        />
        {points.map(([cx, cy], i) => (
          <Circle
            key={i}
            onPress={() => pick(rows[i].date)}
            cx={cx}
            cy={cy}
            r={rows[i] === point ? 7 : 4}
            stroke={t.surface}
            strokeWidth={2}
            fill={t.primary}
          />
        ))}
      </Svg>
      <Label muted size={12}>
        {rows[0].date} – {rows.at(-1).date} · {min}–{max} kg
      </Label>
    </>
  );
}
export function FoodProgress({ navigation: n, route }) {
  const {
    options,
    configure,
    t,
    prefs,
    getWeightHistory,
    getLatestWeight,
    logWeight,
    removeWeight,
    stats,
    day,
    logs,
  } = useDiary();
  const today = dayKey(),
    [date, pick] = useState(route.params?.date || today),
    [period, move] = useState(0),
    [highlight, inspect] = useState(null),
    [panel, show] = useState(route.params?.weigh ? 'Log weight' : ''),
    [error, fail] = useState('');
  const kg = getLatestWeight(options.setup || prefs.gender ? prefs.weight : 0),
    history = getWeightHistory(),
    [weight, type] = useState(String(kg || '')),
    goal = num(prefs.goalWeight),
    start = num(options.startWeight || history[0]?.kg || prefs.weight);
  const pct =
    goal !== start
      ? Math.max(0, Math.min(100, Math.round((100 * (kg - start)) / (goal - start))))
      : kg === goal
        ? 100
        : 0;
  const end = offset(today, -7 * period),
    rows = Array.from({ length: 7 }, (_, i) => {
      const date = offset(end, i - 6),
        d = day(date);
      return { date, burned: d.burned, cal: Math.round(d.total.calories), ...d.total };
    });
  const cal = rows.reduce((s, x) => s + x.cal, 0),
    burn = rows.reduce((s, x) => s + x.burned, 0),
    days = rows.filter((r) => logs[r.date]?.length).length,
    max = Math.max(1, ...rows.flatMap((r) => [r.cal, r.burned]));
  const periods = ['This week', '1w ago', '2w ago', '3w ago'];
  const bmi = kg && prefs.age >= 20 && prefs.height ? (kg / (prefs.height / 100) ** 2).toFixed(1) : null;
  const focus = rows.find((r) => r.date === highlight);
  const photos = options.progressPhotos || {};
  async function upload() {
    try {
      const res = await Picker.launchImageLibraryAsync({ mediaTypes: ['images'] });
      if (!res.canceled) {
        const photo = await compactPhoto(res.assets[0].uri);
        configure({ progressPhotos: { ...photos, [date]: photo } });
      }
    } catch {
      fail('Could not add photo.');
    }
  }
  async function report() {
    const html =
      '<html><head><meta charset="utf-8"><style>body{padding:32px;font-family:sans-serif;color:#102630}td,th{padding:9px;border-bottom:1px solid #ccc;text-align:left}</style></head><body><h1>MFIT · Weekly nutrition</h1><p>' +
      rows[0].date +
      ' – ' +
      end +
      '</p><table><tr><th>Date</th><th>kcal</th><th>Protein g</th><th>Carbs g</th><th>Fat g</th><th>Active kcal</th></tr>' +
      rows
        .map(
          (r) =>
            '<tr>' +
            [r.date, r.cal, r.protein, r.carbs, r.fat, r.burned]
              .map((x) => '<td>' + x + '</td>')
              .join('') +
            '</tr>',
        )
        .join('') +
      '</table><p>' +
      days +
      ' logged days · ' +
      cal +
      ' kcal logged · ' +
      burn +
      ' active kcal</p></body></html>';
    try {
      if (Platform.OS === 'web') {
        const win = window.open('', '_blank');
        if (!win) throw Error();
        win.document.write(html);
        win.document.close();
        win.print();
      } else {
        const result = await Print.printToFileAsync({ html });
        await Sharing.shareAsync(result.uri, { mimeType: 'application/pdf' });
      }
    } catch {
      fail('Could not open the report. Check pop-up or sharing permissions.');
    }
  }
  return (
    <Page
      title="Nutrition progress"
      back={() => n.goBack()}
      trailing={<Button icon="share-outline" label="Export PDF" onPress={report} />}
    >
      <Link
        icon="trophy"
        name={stats.streak + ' day streak · ' + stats.earned.length + ' badges'}
        onPress={() => n.navigate('Milestones')}
      />
      <Card>
        <View style={line}>
          <View style={{ flex: 1 }}>
            <Label muted>Current weight</Label>
            <Label bold size={25}>
              {kg ? kg + ' kg' : '—'}
            </Label>
          </View>
          <Button active onPress={() => show('Log weight')}>
            Log weight
          </Button>
        </View>
        {!!kg && (
          <Label muted>
            Start {start} kg · Goal {goal} kg · {pct}%
          </Label>
        )}
        <WeightChart rows={history.slice(-30)} />
        <Link name="Weight history" icon="time-outline" onPress={() => show('Weight history')} />
        <Button icon="camera-outline" onPress={upload}>
          Add progress photo
        </Button>
        <Label size={11} muted>
          Local photo · {dateLabel(date)}
        </Label>
        <ScrollView horizontal contentContainerStyle={{ gap: 12 }}>
          {Object.keys(photos)
            .sort()
            .reverse()
            .map((d) => (
              <View key={d} style={{ gap: 6 }}>
                <Image
                  source={{ uri: photos[d] }}
                  style={{ height: 166, width: 123, borderRadius: 17 }}
                />
                <Label>{d}</Label>
                <Button
                  onPress={() =>
                    confirmAction('Remove photo?', d, [
                      { text: 'Cancel' },
                      {
                        text: 'Remove',
                        onPress: () => {
                          const copy = { ...photos };
                          delete copy[d];
                          configure({ progressPhotos: copy });
                        },
                      },
                    ])
                  }
                >
                  Remove
                </Button>
              </View>
            ))}
        </ScrollView>
      </Card>
      <Tabs items={periods} active={periods[period]} select={(v) => move(periods.indexOf(v))} />
      <Reveal key={period} style={{ gap: 13 }}>
        <Card>
          <Label muted>Average calories · {days} logged days</Label>
          <Label bold size={27}>
            {days ? Math.round(cal / days) + ' kcal' : 'No meals logged'}
          </Label>
          <Label bold>Weekly energy</Label>
          <Label muted size={12}>
            {rows[0].date} – {end}
          </Label>
          <View style={{ ...line, alignItems: 'flex-end', height: 142 }}>
            {rows.map((r) => (
              <Pressable
                key={r.date}
                accessibilityRole="button"
                accessibilityLabel={dateLabel(r.date) + ', ' + r.cal + ' kcal, ' + r.burned + ' active'}
                accessibilityState={{ selected: focus === r }}
                onPress={() => inspect(focus === r ? null : r.date)}
                style={{
                  flex: 1,
                  justifyContent: 'flex-end',
                  height: 142,
                  alignItems: 'center',
                  gap: 8,
                  borderRadius: 10,
                  backgroundColor: focus === r ? t.glassLight : 'transparent',
                  opacity: focus && focus !== r ? 0.55 : 1,
                }}
              >
                <View style={{ ...line, alignItems: 'flex-end', gap: 3 }}>
                  {[
                    [r.cal, t.primary],
                    [r.burned, t.warning],
                  ].map(([v, c], i) => (
                    <View
                      key={i}
                      style={{
                        height: Math.max(3, (110 * v) / max),
                        backgroundColor: v ? c : t.borderLight,
                        borderRadius: 6,
                        width: 9,
                      }}
                    />
                  ))}
                </View>
                <Label muted size={11}>
                  {r.date.slice(-2)}
                </Label>
              </Pressable>
            ))}
          </View>
          <Label muted size={12}>
            {focus ? dateLabel(focus.date) : 'Week total · Tap a bar for daily details'}
          </Label>
          <Label color={t.primary}>Consumed · {focus ? focus.cal : cal} kcal</Label>
          <Label color={t.warning}>Active energy · {focus ? focus.burned : burn} kcal</Label>
          <Label muted size={12}>
            Activity excludes resting energy.
          </Label>
        </Card>
      </Reveal>
      <Card>
        <Label bold>Changes in active energy</Label>
        <Label muted size={12}>
          Average daily change against the preceding period, using days with activity data.
        </Label>
        {[3, 7, 14, 30, 90].map((length) => {
          const avg = (start) => {
            const list = Array.from({ length }, (_, i) => day(offset(end, -i - start)).burned).filter(
              Boolean,
            );
            return list.length ? list.reduce((a, b) => a + b) / list.length : null;
          };
          const a = avg(0),
            b = avg(length);
          return (
            <View key={length} style={line}>
              <Label style={{ flex: 1 }}>{length} days</Label>
              <Label bold>{a === null || b === null ? '—' : round(a - b) + ' kcal'}</Label>
            </View>
          );
        })}
      </Card>
      {bmi && (
        <Card>
          <Label bold size={18}>
            BMI · {bmi}
          </Label>
          <View style={{ height: 8, borderRadius: 4, backgroundColor: t.borderLight }}>
            <View
              style={{
                position: 'absolute',
                left: Math.min(98, Number(bmi) * 2) + '%',
                height: 14,
                top: -3,
                width: 5,
                backgroundColor: t.primary,
              }}
            />
          </View>
          <Label muted>
            Weight in kilograms divided by height in metres squared. This does not measure body
            composition.
          </Label>
        </Card>
      )}
      <Button onPress={report}>Export PDF summary</Button>
      {!!error && <Label color={t.error}>{error}</Label>}
      {!!panel && (
        <Sheet title={panel} close={() => show('')}>
          {panel === 'Weight history' ? (
            <>
              {!history.length && <Label muted>No entries yet.</Label>}
              {[...history].reverse().map((r) => (
                <View key={r.date} style={line}>
                  <Label style={{ flex: 1 }}>
                    {r.date} · {r.kg} kg
                  </Label>
                  <Button
                    icon="create-outline"
                    label="Edit weight"
                    onPress={() => {
                      pick(r.date);
                      type(String(r.kg));
                      show('Log weight');
                    }}
                  />
                  <Button
                    icon="trash-outline"
                    label="Remove weight"
                    onPress={() =>
                      confirmAction('Remove weight?', r.date, [
                        { text: 'Cancel' },
                        { text: 'Remove', onPress: () => removeWeight(r.date) },
                      ])
                    }
                  />
                </View>
              ))}
            </>
          ) : (
            <>
              <Field label="Date (YYYY-MM-DD)" value={date} onChange={pick} />
              <Field number label="Weight (kg)" value={weight} onChange={type} />
              <Button
                primary
                disabled={
                  !/^\d{4}-\d\d-\d\d$/.test(date) ||
                  offset(date, 0) !== date ||
                  date > today ||
                  num(weight) < 20 ||
                  num(weight) > 500
                }
                onPress={() => {
                  logWeight(num(weight), date);
                  show('');
                }}
              >
                Save weight
              </Button>
            </>
          )}
        </Sheet>
      )}
    </Page>
  );
}
