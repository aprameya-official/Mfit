import { Platform, Alert } from 'react-native';
export function confirmAction(title, message, actions) {
  if (Platform.OS !== 'web') return Alert.alert(title, message, actions);
  const [cancel, ...choices] = actions;
  for (const choice of choices)
    if (window.confirm(title + '\n' + message + '\n' + choice.text + '?')) return choice.onPress?.();
  cancel.onPress?.();
}
