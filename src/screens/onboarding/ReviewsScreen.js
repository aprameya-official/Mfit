import React from 'react';
import { Button, Page, Label } from '../../training/ui';
import { useOnboarding } from '../../context/OnboardingContext';
export default function PlanReview({ navigation: n }) {
  const { prefs } = useOnboarding();
  return (
    <Page title="Review your setup" back={() => n.goBack()}>
      <Label bold size={24}>
        {prefs.workoutDays} training days per week
      </Label>
      <Label muted>
        You can change your schedule, equipment and preferences at any time in training settings.
      </Label>
      <Button
        primary
        onPress={() =>
          n.navigate(prefs.planType === 'ai' ? 'OnboardingAIGenerating' : 'OnboardingReminder')
        }
      >
        Continue
      </Button>
    </Page>
  );
}
