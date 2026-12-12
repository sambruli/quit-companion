import type { ChecklistItem, Lang, Profile, Settings } from './types';
import { addDays, toISODate } from './dates';

export function defaultSettings(): Settings {
  return {
    id: 'settings',
    notificationsEnabled: false,
    nudgesAfter12Weeks: false,
    sentNudgeSlots: [],
    nudgeCursor: 0,
    installHintDismissed: false,
    showFox: true,
  };
}

export function defaultChecklist(): ChecklistItem[] {
  return [
    { id: 'medication', status: 'open' },
    { id: 'counselling', status: 'open', sessions: Array.from({ length: 5 }, () => ({ done: false })) },
    { id: 'tellSomeone', status: 'open' },
    { id: 'removeItems', status: 'open' },
  ];
}

/** Suggest a quit date ~10 days out: enough time to see a GP/pharmacist and prepare. */
export function suggestedQuitDate(now = new Date()): string {
  return toISODate(addDays(now, 10));
}

export function defaultProfile(language: Lang, distractions: string[], now = new Date()): Profile {
  return {
    id: 'profile',
    language,
    cigsPerDay: undefined,
    packPrice: 9.5,
    cigsPerPack: 20,
    reasons: [],
    quitDate: suggestedQuitDate(now),
    currency: 'CHF',
    quietHours: { start: '22:00', end: '07:30' },
    morningTime: '08:30',
    hardTime: '19:30',
    distractions,
    createdAt: now.getTime(),
  };
}
