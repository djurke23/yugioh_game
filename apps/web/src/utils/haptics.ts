import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { useSettingsStore } from '../stores/settingsStore';

export type NativeGameHapticPattern =
  | 'card_snap'
  | 'summon_slam'
  | 'attack_impact'
  | 'lp_drain'
  | 'chain_pulse'
  | 'victory_fanfare';

interface WebKitHapticBridge {
  webkit?: {
    messageHandlers?: {
      ygoHaptics?: {
        postMessage: (pattern: string) => void;
      };
    };
  };
}

/**
 * Triggers custom Apple CoreHaptics (CHHapticEngine) patterns on iPhone via our Swift YgoGameViewController,
 * falling back cleanly to Capacitor Haptics when unavailable.
 */
export function triggerGameHaptic(pattern: NativeGameHapticPattern): void {
  if (!useSettingsStore.getState().hapticsEnabled) return;
  try {
    const bridge = (window as unknown as WebKitHapticBridge).webkit
      ?.messageHandlers?.ygoHaptics;
    if (bridge) {
      bridge.postMessage(pattern);
      return;
    }
  } catch {
    // ignore and fallback
  }

  if (pattern === 'victory_fanfare') {
    triggerHaptic('success');
  } else if (pattern === 'attack_impact' || pattern === 'summon_slam') {
    triggerHaptic('heavy');
  } else if (pattern === 'chain_pulse') {
    triggerHaptic('medium');
  } else {
    triggerHaptic('light');
  }
}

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
