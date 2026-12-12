import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { AppData, ChecklistItem, LogEvent, Profile, Settings } from './types';
import { defaultChecklist, defaultSettings } from './defaults';

export const DB_NAME = 'quit-companion';
export const STORES = ['profile', 'checklist', 'events', 'settings'] as const;

interface QuitDB extends DBSchema {
  profile: { key: string; value: Profile };
  checklist: { key: string; value: ChecklistItem };
  events: { key: string; value: LogEvent; indexes: { byTime: number } };
  settings: { key: string; value: Settings };
}

let dbPromise: Promise<IDBPDatabase<QuitDB>> | null = null;

export function db(): Promise<IDBPDatabase<QuitDB>> {
  if (!dbPromise) {
    dbPromise = openDB<QuitDB>(DB_NAME, 1, {
      upgrade(d) {
        d.createObjectStore('profile', { keyPath: 'id' });
        d.createObjectStore('checklist', { keyPath: 'id' });
        const ev = d.createObjectStore('events', { keyPath: 'id' });
        ev.createIndex('byTime', 'timestamp');
        d.createObjectStore('settings', { keyPath: 'id' });
      },
    });
  }
  return dbPromise;
}

export async function loadAll(): Promise<AppData> {
  const d = await db();
  const [profile, checklist, events, settings] = await Promise.all([
    d.get('profile', 'profile'),
    d.getAll('checklist'),
    d.getAllFromIndex('events', 'byTime'),
    d.get('settings', 'settings'),
  ]);
  const merged = defaultChecklist().map((def) => checklist.find((c) => c.id === def.id) ?? def);
  return {
    profile: profile ?? null,
    checklist: merged,
    events,
    settings: { ...defaultSettings(), ...settings },
  };
}

export async function saveProfile(p: Profile) {
  await (await db()).put('profile', p);
}
export async function saveSettings(s: Settings) {
  await (await db()).put('settings', s);
}
export async function saveChecklistItem(c: ChecklistItem) {
  await (await db()).put('checklist', c);
}
export async function saveEvent(e: LogEvent) {
  await (await db()).put('events', e);
}
export async function deleteEvent(id: string) {
  await (await db()).delete('events', id);
}

export interface ExportFile {
  app: 'quit-companion';
  schemaVersion: 1;
  exportedAt: string;
  stores: { profile: Profile[]; checklist: ChecklistItem[]; events: LogEvent[]; settings: Settings[] };
}

export async function exportAll(now = new Date()): Promise<ExportFile> {
  const d = await db();
  return {
    app: 'quit-companion',
    schemaVersion: 1,
    exportedAt: now.toISOString(),
    stores: {
      profile: await d.getAll('profile'),
      checklist: await d.getAll('checklist'),
      events: await d.getAll('events'),
      settings: await d.getAll('settings'),
    },
  };
}

/** Clears every store. The database itself stays (empty) so the open connection remains valid. */
export async function wipeAll(): Promise<void> {
  const d = await db();
  const tx = d.transaction([...STORES], 'readwrite');
  await Promise.all([...STORES.map((s) => tx.objectStore(s).clear()), tx.done]);
}

export function newId(): string {
  return crypto.randomUUID();
}
