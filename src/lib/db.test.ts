import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { exportAll, loadAll, saveChecklistItem, saveEvent, saveProfile, saveSettings, wipeAll, db, STORES } from './db';
import { defaultProfile, defaultSettings } from './defaults';

describe('db', () => {
  it('exports every store as valid JSON and wipe leaves every store empty', async () => {
    await saveProfile(defaultProfile('en', ['Water']));
    await saveSettings({ ...defaultSettings(), notificationsEnabled: true });
    await saveChecklistItem({ id: 'medication', status: 'done' });
    await saveEvent({ id: 'e1', type: 'slip', timestamp: 1, triggers: ['coffee'], count: 1 });

    const exp = JSON.parse(JSON.stringify(await exportAll()));
    expect(Object.keys(exp.stores).sort()).toEqual([...STORES].sort());
    expect(exp.stores.profile).toHaveLength(1);
    expect(exp.stores.events[0].triggers).toEqual(['coffee']);

    const loaded = await loadAll();
    expect(loaded.checklist).toHaveLength(4);
    expect(loaded.checklist.find((c) => c.id === 'medication')!.status).toBe('done');

    await wipeAll();
    const d = await db();
    for (const s of STORES) expect(await d.count(s)).toBe(0);
    expect((await loadAll()).profile).toBeNull();
  });
});
