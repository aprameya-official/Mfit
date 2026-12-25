import React from 'react';
import { Button, Page, Label } from '../../training/ui';
import HealthAccess from '../../components/HealthAccess';
import { apple } from '../../services/companion';
export default function HealthConnectScreen({ navigation: n }) {
  return (
    <Page
      title="Workout exports"
      back={() => n.goBack()}
      footer={
        <Button primary onPress={() => n.navigate('OnboardingAge')}>
          Continue
        </Button>
      }
    >
      <HealthAccess />
      <Label muted>
        {apple
          ? 'You can change access later in Profile → Connections.'
          : 'Open Profile → Connections after training to export a workout file.'}
      </Label>
    </Page>
  );
}
