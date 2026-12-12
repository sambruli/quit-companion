import { useState } from 'react';
import { dateLabel, fmt, LOCALES, useT } from '../i18n';
import { useStore } from '../state';
import { exportAll } from '../lib/db';
import { enableNotifications, isIOS, isStandalone, notificationsSupported } from '../lib/notify';
import { isPaused } from '../lib/nudges';
import { MS_DAY, toISODate } from '../lib/dates';
import type { Lang, TimeToFirstCig } from '../lib/types';
import { href, go } from '../router';
import { NumberField, TimeField } from '../components/Fields';

export function SettingsScreen() {
  const L = useT();
  const { data, actions } = useStore();
  const p = data.profile!;
  const st = data.settings;
  const up = actions.updateProfile;
  const [newDistraction, setNewDistraction] = useState('');
  const [permMsg, setPermMsg] = useState<string | null>(null);
  const now = new Date();

  const reasons = [...p.reasons, '', '', ''].slice(0, 3);

  const doExport = async () => {
    const json = JSON.stringify(await exportAll(), null, 2);
    const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `respiro-export-${toISODate(new Date())}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const doWipe = async () => {
    if (!confirm(L.settings.wipeConfirm)) return;
    await actions.wipe();
    go('home');
  };

  const toggleNotifications = async (on: boolean) => {
    setPermMsg(null);
    if (!on) return actions.updateSettings({ notificationsEnabled: false });
    if (isIOS() && !isStandalone()) setPermMsg(L.settings.iosInstallFirst);
    const perm = await enableNotifications();
    if (perm === 'denied') setPermMsg(L.settings.permissionDenied);
    // Enabled even without OS permission: the message of the day still appears on the Today screen.
    await actions.updateSettings({ notificationsEnabled: true });
  };

  return (
    <div className="screen settings">
      <h1>{L.settings.title}</h1>

      <fieldset className="seg">
        <legend>{L.settings.language}</legend>
        {(Object.keys(LOCALES) as Lang[]).map((k) => (
          <label key={k} className={p.language === k ? 'on' : ''}>
            <input type="radio" name="lang" checked={p.language === k} onChange={() => up({ language: k })} data-testid={`settings-lang-${k}`} />
            {LOCALES[k].meta.name}
          </label>
        ))}
      </fieldset>

      <label className="inline toggle card">
        <input type="checkbox" checked={st.showFox} onChange={(e) => actions.updateSettings({ showFox: e.target.checked })} data-testid="fox-toggle" />
        {L.settings.showFox}
      </label>

      <section className="card">
        <h2>{L.settings.profile}</h2>
        <label className="field">
          <span>{L.onboarding.quitDate}</span>
          <input type="date" value={p.quitDate} onChange={(e) => e.target.value && up({ quitDate: e.target.value })} data-testid="settings-quit-date" />
        </label>
        <div className="grid3">
          <NumberField label={L.onboarding.cigsPerDay} value={p.cigsPerDay} onChange={(v) => up({ cigsPerDay: v })} />
          <NumberField label={fmt(L.onboarding.packPrice, { currency: p.currency })} value={p.packPrice} step={0.05} onChange={(v) => up({ packPrice: v })} />
          <NumberField label={L.onboarding.cigsPerPack} value={p.cigsPerPack} onChange={(v) => up({ cigsPerPack: v })} />
        </div>
        <label className="field">
          <span>{L.settings.currency}</span>
          <select value={p.currency} onChange={(e) => up({ currency: e.target.value })}>
            {['CHF', 'EUR', 'GBP', 'USD'].map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>
        <label className="field">
          <span>{L.onboarding.firstCig}</span>
          <select value={p.timeToFirstCig ?? ''} onChange={(e) => up({ timeToFirstCig: (e.target.value || undefined) as TimeToFirstCig | undefined })}>
            <option value="">–</option>
            {(Object.keys(L.onboarding.firstCigOptions) as TimeToFirstCig[]).map((k) => (
              <option key={k} value={k}>{L.onboarding.firstCigOptions[k]}</option>
            ))}
          </select>
        </label>
      </section>

      <section className="card">
        <h2>{L.settings.reasons}</h2>
        {reasons.map((r, i) => (
          <input
            key={i}
            type="text"
            maxLength={140}
            defaultValue={r}
            placeholder={fmt(L.onboarding.reasonPlaceholder, { n: i + 1 })}
            onBlur={(e) => {
              const next = reasons.map((x, j) => (j === i ? e.target.value : x)).map((x) => x.trim()).filter(Boolean);
              up({ reasons: next });
            }}
          />
        ))}
      </section>

      <section className="card">
        <h2>{L.settings.distractions}</h2>
        <ul className="plain">
          {p.distractions.map((d, i) => (
            <li key={d + i} className="row between">
              <span>{d}</span>
              <button className="link" onClick={() => up({ distractions: p.distractions.filter((_, j) => j !== i) })}>{L.common.remove}</button>
            </li>
          ))}
        </ul>
        <form
          className="row gap"
          onSubmit={(e) => {
            e.preventDefault();
            if (newDistraction.trim()) up({ distractions: [...p.distractions, newDistraction.trim()] });
            setNewDistraction('');
          }}
        >
          <input type="text" maxLength={80} value={newDistraction} placeholder={L.settings.distractionPlaceholder} onChange={(e) => setNewDistraction(e.target.value)} />
          <button className="secondary" type="submit">{L.common.add}</button>
        </form>
      </section>

      <section className="card">
        <h2>{L.settings.notifications}</h2>
        <label className="inline toggle">
          <input type="checkbox" checked={st.notificationsEnabled} onChange={(e) => toggleNotifications(e.target.checked)} data-testid="notifications-toggle" />
          {L.settings.notificationsOn}
        </label>
        <p className="small muted">{L.settings.notificationsExplain}</p>
        {permMsg && <p className="small emph">{permMsg}</p>}
        {!notificationsSupported() && <p className="small emph">{L.settings.permissionDenied}</p>}
        <div className="grid2">
          <TimeField label={L.settings.morningTime} value={p.morningTime} onChange={(v) => up({ morningTime: v })} />
          <TimeField label={L.settings.hardTime} value={p.hardTime} onChange={(v) => up({ hardTime: v })} />
          <TimeField label={L.settings.quietStart} value={p.quietHours.start} onChange={(v) => up({ quietHours: { ...p.quietHours, start: v } })} />
          <TimeField label={L.settings.quietEnd} value={p.quietHours.end} onChange={(v) => up({ quietHours: { ...p.quietHours, end: v } })} />
        </div>
        {isPaused(st, now) ? (
          <p className="row between">
            <span data-testid="paused-until">{fmt(L.settings.pausedUntil, { date: dateLabel(st.nudgePausedUntil!, L) })}</span>
            <button className="link" onClick={() => actions.updateSettings({ nudgePausedUntil: undefined })}>{L.settings.resume}</button>
          </p>
        ) : (
          <button className="secondary" onClick={() => actions.updateSettings({ nudgePausedUntil: Date.now() + 7 * MS_DAY })} data-testid="pause-week">
            {L.settings.pauseWeek}
          </button>
        )}
        <label className="inline toggle">
          <input type="checkbox" checked={st.nudgesAfter12Weeks} onChange={(e) => actions.updateSettings({ nudgesAfter12Weeks: e.target.checked })} />
          {L.settings.after12Weeks}
        </label>
        <p className="small muted">{L.settings.notificationsReliability}</p>
      </section>

      <section className="card">
        <h2>{L.settings.support}</h2>
        <p className="small muted">{L.support.noContact}</p>
        <label className="field">
          <span>{L.settings.supportName}</span>
          <input type="text" defaultValue={p.supportContact?.name ?? ''} maxLength={40} data-testid="support-name"
            onBlur={(e) => up({ supportContact: { name: e.target.value.trim(), phone: p.supportContact?.phone ?? '' } })} />
        </label>
        <label className="field">
          <span>{L.settings.supportPhone}</span>
          <input type="tel" defaultValue={p.supportContact?.phone ?? ''} maxLength={30} data-testid="support-phone"
            onBlur={(e) => up({ supportContact: { name: p.supportContact?.name ?? '', phone: e.target.value.trim() } })} />
        </label>
        {p.supportContact && <button className="link" onClick={() => up({ supportContact: undefined })}>{L.settings.supportRemove}</button>}
      </section>

      <section className="card">
        <h2>{L.settings.logs}</h2>
        {data.events.length === 0 && <p className="small muted">{L.settings.logsEmpty}</p>}
        <ul className="plain logs">
          {[...data.events].reverse().slice(0, 30).map((e) => (
            <li key={e.id} className="row between">
              <span className="small">
                {dateLabel(e.timestamp, L, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })} ·{' '}
                {e.type === 'slip' ? fmt(L.settings.slipLabel, { n: e.count ?? 1 }) : L.settings.craving}
                {e.triggers.length > 0 && ` · ${e.triggers.map((t) => L.triggers[t]).join(', ')}`}
              </span>
              <button className="link small" onClick={() => actions.removeEvent(e.id)}>{L.settings.deleteLog}</button>
            </li>
          ))}
        </ul>
      </section>

      <section className="card">
        <h2>{L.settings.data}</h2>
        <p className="small muted">{L.settings.dataNote}</p>
        <div className="stack">
          <button className="secondary" onClick={doExport} data-testid="export">{L.settings.export}</button>
          <button className="danger" onClick={doWipe} data-testid="wipe">{L.settings.wipe}</button>
        </div>
      </section>

      <a className="button link" href={href('info')} data-testid="info-link">{L.settings.info}</a>
    </div>
  );
}
