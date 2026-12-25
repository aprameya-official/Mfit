import React from 'react';
import { View, Linking } from 'react-native';
import { Page, Label, Button } from '../training/ui';
const topics = [
  [
    'Choose your plan',
    'Use the sliders in My plan to change experience, equipment and weekly training days. The layers icon opens saved routines and programs.',
  ],
  [
    'Find a demo',
    'Exercises opens with video results. Turn off Videos only for the full written library. Tap a movement to watch, slow down or hear its instructions. Some clips are AI-generated and may contain errors.',
  ],
  [
    'Track a workout',
    'Tap a set type to cycle through normal, warm-up, drop and superset. Check a set to start rest. Tap it again to correct the entry. Use the back arrow to leave and resume later.',
  ],
  [
    'Understand progress',
    'Volume is the sum of reps × load in kilograms. Warm-ups and timed holds add no volume. Recovery colors show your own check-in for today.',
  ],
  [
    'Your training journal',
    'Open Progress → Calendar & measurements to edit duration, enter calories and track six body measurements. Muscle recovery lets you compare periods and set weekly goals.',
  ],
  [
    'Connections',
    'Export one workout as a TCX file. On supported iPhones, you can send a workout to Health and choose whether to show previews on your Watch or home screen. Disable previews before sharing a device.',
  ],
  [
    'Languages and voice',
    'Profile → Menus & voice changes common controls and rest announcements. Exercise instructions and some screens remain in English. Rest voice alerts play in the foreground.',
  ],
  [
    'Data on this device',
    'Guest history is shared by anyone using guest mode on this device. Profile → Erase guest data clears it. Workout and meal logs are stored locally, including for signed-in users. Removing the app can remove your history.',
  ],
  [
    'Accounts and sharing',
    'Signed-in preferences and routines may sync to Firebase. Sharing a recap opens the system share sheet. The optional photo is not part of your workout log.',
  ],
  [
    'Exercise sources',
    'Animated clips by GymPlan (CC0). Human demonstrations from wger are resized and muted under CC BY-SA 4.0. See each guide for credits. Additional written guides use Free Exercise DB.',
  ],
];
export default function Help({ navigation: n }) {
  return (
    <Page title="MFIT help" back={() => n.goBack()}>
      {topics.map(([title, body]) => (
        <View style={{ gap: 6 }} key={title}>
          <Label bold size={17}>
            {title}
          </Label>
          <Label muted style={{ lineHeight: 22 }}>
            {body}
          </Label>
        </View>
      ))}
      {[
        ['GymPlan', 'https://github.com/namnq/workout-free-videos'],
        ['wger', 'https://wger.de'],
        ['Free Exercise DB', 'https://github.com/yuhonas/free-exercise-db'],
      ].map(([name, url]) => (
        <Button key={name} icon="open-outline" onPress={() => Linking.openURL(url)}>
          {name}
        </Button>
      ))}
    </Page>
  );
}
