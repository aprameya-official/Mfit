import React from 'react';
import { Button, Page, Label } from '../../training/ui';
export default function TrainingIntro({ navigation: n }) {
  return (
    <Page title="Your training week" back={() => n.goBack()}>
      <Label bold size={24}>
        One workout at a time
      </Label>
      <Label muted>
        Log each set to track your progress. Leave a session and resume it from My plan whenever you’re
        ready.
      </Label>
      <Button primary onPress={() => n.navigate('OnboardingMotivation1')}>
        Continue
      </Button>
    </Page>
  );
}
