import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

function run(fn: () => void) {
  if (Platform.OS === 'web') return;
  void fn();
}

/** Light impact when the action circle pops into view. */
export function impactLightHaptic() {
  run(() => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  });
}

/** Medium impact when crossing the full-swipe commit threshold. */
export function impactMediumHaptic() {
  run(() => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  });
}
