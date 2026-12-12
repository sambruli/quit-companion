/// <reference lib="webworker" />
import { precacheAndRoute, createHandlerBoundToURL, cleanupOutdatedCaches } from 'workbox-precaching';
import { NavigationRoute, registerRoute } from 'workbox-routing';
import { openDB } from 'idb';
import { runNudge } from './lib/nudges';
import { LOCALES } from './i18n';
import type { Profile, Settings } from './lib/types';
import { defaultSettings } from './lib/defaults';
import { DB_NAME } from './lib/db';

declare const self: ServiceWorkerGlobalScope & { __WB_MANIFEST: Array<{ url: string; revision: string | null }> };

// Everything the app needs is precached at install; after that it never touches the network.
cleanupOutdatedCaches();
precacheAndRoute(self.__WB_MANIFEST);
registerRoute(new NavigationRoute(createHandlerBoundToURL('index.html')));

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

/** Same scheduler as the page; runs when the browser grants a periodic background sync (Android, installed app). */
async function checkNudge() {
  const db = await openDB(DB_NAME, 1);
  try {
    const profile = (await db.get('profile', 'profile')) as Profile | undefined;
    const stored = (await db.get('settings', 'settings')) as Settings | undefined;
    if (!profile) return;
    const settings = { ...defaultSettings(), ...stored };
    const L = LOCALES[profile.language] ?? LOCALES.it;
    const res = runNudge(profile, settings, L.nudges, new Date());
    if (!res) return;
    await db.put('settings', res.settings);
    if (settings.notificationsEnabled && Notification.permission === 'granted') {
      await self.registration.showNotification(L.common.appName, { body: res.text, tag: 'nudge', icon: 'icon-192.png' });
    }
  } finally {
    db.close();
  }
}

self.addEventListener('periodicsync', ((e: Event & { tag: string; waitUntil(p: Promise<unknown>): void }) => {
  if (e.tag === 'nudges') e.waitUntil(checkNudge());
}) as EventListener);

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(
    (async () => {
      const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      if (all[0]) return (all[0] as WindowClient).focus();
      return self.clients.openWindow('./');
    })(),
  );
});
