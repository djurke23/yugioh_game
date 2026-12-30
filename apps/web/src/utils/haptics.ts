import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { useSettingsStore } from '../stores/settingsStore';

/**
 * Native iOS/Android tactile haptics wrapper — silently no-ops on desktop web.
 */
export function triggerHaptic(
  kind: 'light' | 'medium' | 'heavy' | 'success' | 'error',
): void {
  if (!useSettingsStore.getState().hapticsEnabled) return;
  if (!Capacitor.isNativePlatform()) return;
  try {
    if (kind === 'success') {
      void Haptics.notification({ type: NotificationType.Success });
    } else if (kind === 'error') {
      void Haptics.notification({ type: NotificationType.Error });
    } else if (kind === 'heavy') {
      void Haptics.impact({ style: ImpactStyle.Heavy });
    } else if (kind === 'medium') {
      void Haptics.impact({ style: ImpactStyle.Medium });
    } else {
      void Haptics.impact({ style: ImpactStyle.Light });
    }
  } catch {
    // ignore haptic errors
  }
}
