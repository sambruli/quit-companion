import type { Profile, Settings } from './types';
import { runNudge } from './nudges';
import type { Locale } from '../i18n';

export const notificationsSupported = () => typeof Notification !== 'undefined' && 'serviceWorker' in navigator;
export const isStandalone = () =>
  window.matchMedia?.('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
export const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

/** Page-side delivery: called on open, on becoming visible, and every minute while open. */
export async function deliverDueNudge(
  profile: Profile,
  settings: Settings,
  L: Locale,
  save: (s: Partial<Settings>) => Promise<void>,
  now = new Date(),
): Promise<void> {
  const res = runNudge(profile, settings, L.nudges, now);
  if (!res) return;
  await save(res.settings);
  if (!settings.notificationsEnabled || !notificationsSupported() || Notification.permission !== 'granted') return;
  const reg = await navigator.serviceWorker.getRegistration();
  if (document.visibilityState === 'visible') return; // she's in the app; the Today card shows it
  await reg?.showNotification(L.common.appName, { body: res.text, tag: 'nudge', icon: 'icon-192.png' });
}

/** Ask for permission and register periodic background sync where the browser supports it. */
export async function enableNotifications(): Promise<NotificationPermission | 'unsupported'> {
  if (!notificationsSupported()) return 'unsupported';
  const perm = await Notification.requestPermission();
  if (perm === 'granted') {
    try {
      const reg = (await navigator.serviceWorker.ready) as ServiceWorkerRegistration & {
        periodicSync?: { register(tag: string, o: { minInterval: number }): Promise<void> };
      };
      await reg.periodicSync?.register('nudges', { minInterval: 60 * 60 * 1000 });
    } catch {
      /* not installed or not supported: page-side delivery still works */
    }
  }
  return perm;
}
