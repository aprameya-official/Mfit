import { Sync, Participation } from './Sync';
import React, { useState } from 'react';
import { View, Linking, Platform } from 'react-native';
import * as Crypto from 'expo-crypto';
import { Page, Label, Button, line } from '../training/ui';
import Sheet from '../training/Sheet';
import { useTheme } from '../context/ThemeContext';
import { apple } from '../services/companion';
import { Link, Card, Field, Tabs, useDiary, share } from './ui';
import { dayKey, offset } from '../utils/training';
export function FoodSettings({ navigation: n }) {
  const { appearance, setAppearance } = useTheme();
  const { options: o, configure, prefs, updatePrefs, t, day } = useDiary();
  const [panel, show] = useState(''),
    [message, say] = useState('');
  async function live() {
    const d = day(dayKey());
    try {
      const enabled = await apple.liveNutrition(
        o.live ? '' : Math.round(d.total.calories) + ' kcal logged',
        'P ' +
          Math.round(d.total.protein) +
          'g · C ' +
          Math.round(d.total.carbs) +
          'g · F ' +
          Math.round(d.total.fat) +
          'g',
        true,
      );
      configure({ live: enabled });
      say(!enabled && !o.live ? 'Allow Live Activities in iOS settings.' : '');
    } catch {
      say('Live Activities require a compatible signed iOS build.');
    }
  }
  async function health() {
    if (o.readHealth) {
      configure({ readHealth: false });
      return;
    }
    try {
      await apple.requestActivity();
      configure({ readHealth: true });
      say('Health request completed. Data appears only for permitted categories.');
    } catch {
      say('Check Health permissions on your device.');
    }
  }
  return (
    <Page title="Nutrition settings" back={() => n.goBack()}>
      <Card>
        <Link
          icon="person-outline"
          name="Personal details & goals"
          sub={o.profile?.nickname}
          onPress={() => n.navigate('FuelSetup')}
        />
        <Link
          icon="nutrition-outline"
          name="Edit nutrition goals"
          onPress={() => n.navigate('Targets')}
        />
        <Link
          icon="scale-outline"
          name="Weight history & reports"
          onPress={() => n.navigate('FoodProgress')}
        />
        <Link
          icon="alarm-outline"
          name="Tracking reminders"
          onPress={() => n.navigate('Notifications', { nutrition: true })}
        />
        <Link icon="ellipse-outline" name="Ring colors explained" onPress={() => show('Ring colors')} />
        <Link icon="people-outline" name="Groups" onPress={() => n.navigate('Groups')} />
      </Card>
      <Label bold size={18}>
        Appearance
      </Label>
      <Tabs items={['system', 'light', 'dark']} active={appearance} select={setAppearance} />
      <Card>
        {[
          ['snow', 'Holiday snow', 'Show snowflakes on the diary.'],
          ['celebrate', 'Badge celebrations', 'Show new milestones when you return to Nutrition.', true],
          ['alerts', 'Daily score alerts', 'Show an in-app notice when your score changes.'],
          [
            'addBurn',
            'Add burned calories',
            'Add active energy to the calorie budget. Review your targets when changing this.',
          ],
          [
            'rollover',
            'Rollover calories',
            'Carry up to 200 unused base calories from yesterday if food was logged.',
          ],
          ['autoMacros', 'Auto adjust macros', 'Scale other macros when you change a food value.', true],
        ].map(([k, name, sub, fallback = false]) => (
          <Link
            key={k}
            name={name}
            sub={sub}
            checked={o[k] ?? fallback}
            onPress={() => configure({ [k]: !(o[k] ?? fallback) })}
          />
        ))}
      </Card>
      <Label bold size={18}>
        Menu language
      </Label>
      <Tabs
        items={['English', 'Español', 'हिन्दी']}
        active={{ es: 'Español', hi: 'हिन्दी' }[prefs.language] || 'English'}
        select={(v) => updatePrefs({ language: { English: 'en', Español: 'es', हिन्दी: 'hi' }[v] })}
      />
      <Label muted>Applies to common MFIT menus and workout voice alerts.</Label>
      <Card>
        {apple?.liveNutrition && (
          <Link
            icon="pulse"
            name="Live Activity"
            sub="Show calories and macros on the Lock Screen for this session."
            checked={!!o.live}
            onPress={live}
          />
        )}
        {apple?.requestActivity && (
          <Link
            icon="heart"
            name="Read Apple Health"
            sub="Read steps and active energy for the selected date. Turning this off stops new imports."
            checked={!!o.readHealth}
            onPress={health}
          />
        )}
        {!!message && <Label>{message}</Label>}
        <Link
          icon="watch-outline"
          name="Connected devices"
          onPress={() => n.navigate('ConnectedDevices')}
        />
        {apple && (
          <Link
            icon="grid-outline"
            name="Nutrition widget"
            sub="Show today's calories and macros on the Home Screen."
            checked={!!o.widget}
            onPress={() => configure({ widget: !o.widget })}
          />
        )}
        <Link name="How to add the widget" onPress={() => show('Home Screen widget')} />
        {Platform.OS === 'ios' && (
          <Button onPress={() => Linking.openSettings()}>Open iOS settings</Button>
        )}
      </Card>
      <Sync />
      {!!panel && (
        <Sheet title={panel} close={() => show('')}>
          {panel === 'Ring colors' ? (
            <>
              {[
                ['Within 100 kcal of target', t.primary],
                ['Within 200 kcal', t.warning],
                ['More than 200 kcal away', t.error],
                ['Logged without a goal', t.accent],
                ['Dashed · no meals logged', t.textSecondary],
              ].map(([name, c]) => (
                <Label key={name} color={c}>
                  ◯ {name}
                </Label>
              ))}
            </>
          ) : (
            [
              'Install the MFIT iOS build and enable Nutrition widget above.',
              'Touch and hold an empty area of the Home Screen.',
              'Choose Edit, then Add Widget.',
              'Search MFIT and select Nutrition.',
              'Tap Add Widget and finish with Done.',
            ].map((v, i) => (
              <Label key={i}>
                {i + 1}. {v}
              </Label>
            ))
          )}
        </Sheet>
      )}
    </Page>
  );
}
const topics = ['Fitness & workouts', 'New to tracking', 'Meal prep', 'Muscle gain', 'Consistency'];
export function Groups({ navigation: n }) {
  const { options, configure, t } = useDiary();
  const [name, type] = useState(''),
    [code, enter] = useState(''),
    [error, fail] = useState('');
  const groups = options.groups || [],
    today = dayKey();
  const join = (title, id) => {
    if (!groups.some((g) => g.id === id)) configure({ groups: [{ id, title, dates: [] }, ...groups] });
    type('');
    enter('');
    fail('');
  };
  return (
    <Page title="Groups" back={() => n.goBack()}>
      <Label muted>
        Join a challenge and share check-ins. Your diary stays private. Verified accounts can opt in to
        group participation counts.
      </Label>
      <Participation />
      {groups.map((g) => (
        <Card key={g.id}>
          <View style={line}>
            <Label bold size={19} style={{ flex: 1 }}>
              {g.title}
            </Label>
            <Button
              label="Leave challenge"
              icon="exit-outline"
              onPress={() => configure({ groups: groups.filter((x) => x.id !== g.id) })}
            />
          </View>
          <Label muted>{g.dates.filter((d) => d >= offset(today, -6)).length} of 7 days this week</Label>
          <View style={line}>
            {Array.from({ length: 7 }, (_, i) => (
              <View
                key={i}
                style={{
                  height: 8,
                  borderRadius: 5,
                  flex: 1,
                  backgroundColor: g.dates.includes(offset(today, i - 6)) ? t.primary : t.borderLight,
                }}
              />
            ))}
          </View>
          <Button
            active={g.dates.includes(today)}
            onPress={() =>
              configure({
                groups: groups.map((x) =>
                  x.id !== g.id
                    ? x
                    : {
                        ...x,
                        dates: x.dates.includes(today)
                          ? x.dates.filter((d) => d !== today)
                          : [...x.dates, today],
                      },
                ),
              })
            }
          >
            {g.dates.includes(today) ? 'Checked in today ✓' : 'Check in'}
          </Button>
          <View style={line}>
            <Button onPress={() => share('MFIT-' + g.id + ' ' + g.title)}>Invite</Button>
            <Button onPress={() => share('MFIT · ' + g.title + ' · ' + g.dates.length + ' days logged')}>
              Share progress
            </Button>
          </View>
        </Card>
      ))}
      <Label bold size={20}>
        Discover challenges
      </Label>
      {topics.map((x, i) => (
        <Card style={line} key={x}>
          <Label bold style={{ flex: 1 }}>
            {x}
          </Label>
          <Button disabled={groups.some((g) => g.id === 'club' + i)} onPress={() => join(x, 'club' + i)}>
            {groups.some((g) => g.id === 'club' + i) ? 'Joined' : 'Join +'}
          </Button>
        </Card>
      ))}
      <Card>
        <Label bold size={18}>
          Private challenge
        </Label>
        <Field label="Group name" value={name} onChange={type} />
        <Button
          primary
          disabled={!name.trim()}
          onPress={() => join(name.trim().slice(0, 50), Crypto.randomUUID())}
        >
          Create group
        </Button>
        <Field label="Invitation" value={code} onChange={enter} />
        <Button
          onPress={() => {
            const match = code.trim().match(/^MFIT-(club[0-4]|[a-f0-9-]{36}) (.{1,50})$/);
            if (match) join(match[2], match[1]);
            else fail('Paste the complete MFIT invitation.');
          }}
        >
          Join with invitation
        </Button>
        {!!error && <Label muted>{error}</Label>}
      </Card>
    </Page>
  );
}
