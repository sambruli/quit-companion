export type Lang = 'it' | 'en';

export type TimeToFirstCig = 'le5' | '6to30' | '31to60' | 'gt60';

export type Trigger = 'stress' | 'coffee' | 'alcohol' | 'meal' | 'boredom' | 'social' | 'other';
export const TRIGGERS: Trigger[] = ['stress', 'coffee', 'alcohol', 'meal', 'boredom', 'social', 'other'];

export interface SupportContact {
  name: string;
  phone: string;
}

export interface Profile {
  id: 'profile';
  language: Lang;
  cigsPerDay?: number;
  packPrice?: number;
  cigsPerPack?: number;
  timeToFirstCig?: TimeToFirstCig;
  reasons: string[];
  /** ISO date (yyyy-mm-dd), local calendar day. */
  quitDate: string;
  currency: string;
  /** "HH:MM" */
  quietHours: { start: string; end: string };
  morningTime: string;
  hardTime: string;
  supportContact?: SupportContact;
  distractions: string[];
  createdAt: number;
}

export type ChecklistId = 'medication' | 'counselling' | 'tellSomeone' | 'removeItems';
export const CHECKLIST_IDS: ChecklistId[] = ['medication', 'counselling', 'tellSomeone', 'removeItems'];
export type ChecklistStatus = 'open' | 'done' | 'dismissed';

export interface CounsellingSession {
  done: boolean;
  date?: string;
}

export interface ChecklistItem {
  id: ChecklistId;
  status: ChecklistStatus;
  /** Only used by 'counselling': five sessions. */
  sessions?: CounsellingSession[];
}

export type EventType = 'craving' | 'slip';
export type CravingOutcome = 'passed' | 'strong' | 'smoked';

export interface LogEvent {
  id: string;
  type: EventType;
  timestamp: number;
  intensity?: number;
  triggers: Trigger[];
  outcome?: CravingOutcome;
  /** For slips: how many cigarettes. */
  count?: number;
  note?: string;
}

export interface Settings {
  id: 'settings';
  notificationsEnabled: boolean;
  nudgePausedUntil?: number;
  nudgesAfter12Weeks: boolean;
  savingsGoal?: { label: string; amount: number };
  /** Slot ids of nudges already delivered (most recent last, capped). */
  sentNudgeSlots: string[];
  nudgeCursor: number;
  lastNudgeAt?: number;
  lastNudgeText?: string;
  slipHelpShownAt?: number;
  installHintDismissed: boolean;
  showFox: boolean;
}

export interface AppData {
  profile: Profile | null;
  checklist: ChecklistItem[];
  events: LogEvent[];
  settings: Settings;
}
