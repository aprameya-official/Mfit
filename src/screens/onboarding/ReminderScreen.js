import React from 'react';
import { useAuth } from '../../context/AuthContext';
import NotificationsScreen from '../NotificationsScreen';

export default function ReminderScreen({ navigation }) {
  const { completeOnboarding, hasCompletedOnboarding } = useAuth();
  async function finish() {
    if (!hasCompletedOnboarding) await completeOnboarding();
    else navigation.reset({ index: 0, routes: [{ name: 'Dashboard' }] });
  }
  return <NotificationsScreen navigation={navigation} onFinish={finish} />;
}
