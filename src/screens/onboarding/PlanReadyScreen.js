import React from 'react';
import { useOnboarding } from '../../context/OnboardingContext';
import PlanPreview from '../../components/PlanPreview';
import { Page, Button, Label } from '../../training/ui';

export default function PlanReadyScreen({ navigation }) {
  const { prefs } = useOnboarding();
  const plan = prefs.generatedPlan;
  return (
    <Page
      title="Your plan"
      back={() => navigation.goBack()}
      footer={
        <Button primary onPress={() => navigation.navigate('OnboardingReminder')}>
          Continue
        </Button>
      }
    >
      {!plan ? (
        <Label>Your plan is being prepared…</Label>
      ) : (
        <>
          <Label bold size={24}>
            {plan.summary?.planName || 'Your personalized plan'}
          </Label>
          <Label muted>Choose a day to see the workout and meals.</Label>
          <PlanPreview plan={plan} />
        </>
      )}
    </Page>
  );
}
