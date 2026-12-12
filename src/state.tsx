import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { AppData, ChecklistItem, LogEvent, Profile, Settings } from './lib/types';
import * as store from './lib/db';
import { defaultChecklist, defaultSettings } from './lib/defaults';

interface Actions {
  setProfile(p: Profile): Promise<void>;
  updateProfile(patch: Partial<Profile>): Promise<void>;
  updateSettings(patch: Partial<Settings>): Promise<void>;
  setChecklistItem(c: ChecklistItem): Promise<void>;
  /** Insert or replace by id. */
  addEvent(e: LogEvent): Promise<void>;
  removeEvent(id: string): Promise<void>;
  wipe(): Promise<void>;
  reload(): Promise<void>;
}

const Ctx = createContext<{ data: AppData; actions: Actions } | null>(null);

/** In-memory copy of IndexedDB; every change is written through. */
export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData | null>(null);
  const ref = useRef<AppData | null>(null);
  const commit = (next: AppData) => {
    ref.current = next;
    setData(next);
  };

  const actions = useMemo<Actions>(() => {
    const cur = () => ref.current!;
    return {
      async setProfile(p) {
        commit({ ...cur(), profile: p });
        await store.saveProfile(p);
      },
      async updateProfile(patch) {
        const p = cur().profile;
        if (!p) return;
        const next = { ...p, ...patch };
        commit({ ...cur(), profile: next });
        await store.saveProfile(next);
      },
      async updateSettings(patch) {
        const next = { ...cur().settings, ...patch };
        commit({ ...cur(), settings: next });
        await store.saveSettings(next);
      },
      async setChecklistItem(c) {
        commit({ ...cur(), checklist: cur().checklist.map((x) => (x.id === c.id ? c : x)) });
        await store.saveChecklistItem(c);
      },
      async addEvent(e) {
        commit({ ...cur(), events: [...cur().events.filter((x) => x.id !== e.id), e].sort((a, b) => a.timestamp - b.timestamp) });
        await store.saveEvent(e);
      },
      async removeEvent(id) {
        commit({ ...cur(), events: cur().events.filter((e) => e.id !== id) });
        await store.deleteEvent(id);
      },
      async wipe() {
        await store.wipeAll();
        commit({ profile: null, checklist: defaultChecklist(), events: [], settings: defaultSettings() });
      },
      async reload() {
        commit(await store.loadAll());
      },
    };
  }, []);

  useEffect(() => {
    actions.reload();
  }, [actions]);

  if (!data) return null;
  return <Ctx.Provider value={{ data, actions }}>{children}</Ctx.Provider>;
}

export function useStore() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useStore outside provider');
  return c;
}
