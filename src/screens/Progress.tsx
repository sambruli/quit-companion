import { useState, type CSSProperties } from 'react';
import { dateLabel, fmt, money, useT } from '../i18n';
import { useStore } from '../state';
import { useNow } from '../hooks';
import { computeStats, MILESTONES } from '../lib/stats';
import { fromISODate } from '../lib/dates';
import { duration } from '../lib/format';
import { href } from '../router';
import { NumberField } from '../components/Fields';

export function Progress() {
  const L = useT();
  const { data, actions } = useStore();
  const now = useNow(30_000);
  const p = data.profile!;
  const s = computeStats(p, data.events, now);
  const goal = data.settings.savingsGoal;
  const [editing, setEditing] = useState(false);
  const [label, setLabel] = useState(goal?.label ?? '');
  const [amount, setAmount] = useState<number | undefined>(goal?.amount);
  const m = (n: number) => money(n, p.currency, L);

  return (
    <div className="screen progress">
      <h1>{L.progress.title}</h1>
      {s.beforeQuit && <p className="status">{fmt(L.progress.beforeQuit, { date: dateLabel(fromISODate(p.quitDate), L) })}</p>}

      <div className="tiles">
        <div className="tile tone tone-mint"><div className="big-number" data-testid="progress-smoke-free-days">{s.smokeFreeDays}</div><div className="small muted">{L.progress.smokeFreeDays}</div></div>
        <div className="tile tone tone-sky"><div className="mid-number">{duration(s.currentRunMs, L)}</div><div className="small muted">{L.progress.currentRun}</div></div>
        <div className="tile tone tone-lavender"><div className="mid-number">{duration(s.elapsedMs, L)}</div><div className="small muted">{L.progress.sinceQuit}</div></div>
        <div className="tile tone tone-peach"><div className="mid-number">{Math.floor(s.cigsNotSmoked)}</div><div className="small muted">{L.progress.notSmoked}</div></div>
        {s.moneySaved !== null && (
          <div className="tile tone tone-sun"><div className="mid-number" data-testid="money-saved">{m(s.moneySaved)}</div><div className="small muted">{L.progress.moneySaved}</div></div>
        )}
      </div>
      {s.moneySaved === null && <p className="small muted">{L.progress.setupMoney}</p>}

      <section className="card accent-sun">
        <h2>{L.progress.jarTitle}</h2>
        {goal && !editing ? (
          <>
            <p><strong>{goal.label}</strong></p>
            <div className="bar" role="progressbar" aria-valuemin={0} aria-valuemax={goal.amount} aria-valuenow={Math.min(goal.amount, s.moneySaved ?? 0)}>
              <div style={{ width: `${Math.min(100, ((s.moneySaved ?? 0) / goal.amount) * 100)}%` }} />
            </div>
            <p className="small">{(s.moneySaved ?? 0) >= goal.amount ? L.progress.jarReached : fmt(L.progress.jarProgress, { saved: m(s.moneySaved ?? 0), goal: m(goal.amount) })}</p>
            <button className="link" onClick={() => setEditing(true)}>{L.progress.jarEdit}</button>
          </>
        ) : (
          <>
            <p className="small muted">{L.progress.jarHint}</p>
            <label className="field"><span>{L.progress.jarLabel}</span><input type="text" value={label} maxLength={60} onChange={(e) => setLabel(e.target.value)} data-testid="jar-label" /></label>
            <NumberField label={`${L.progress.jarAmount} (${p.currency})`} value={amount} onChange={setAmount} testId="jar-amount" />
            <button
              className="secondary"
              disabled={!label.trim() || !amount}
              data-testid="jar-save"
              onClick={async () => {
                await actions.updateSettings({ savingsGoal: { label: label.trim(), amount: amount! } });
                setEditing(false);
              }}
            >
              {L.progress.jarSet}
            </button>
          </>
        )}
      </section>

      <section className="card accent-lavender">
        <h2>{L.progress.milestonesTitle}</h2>
        <ol className="timeline">
          {MILESTONES.map((ms, i) => {
            const reached = !s.beforeQuit && s.elapsedMs >= ms.ms;
            return (
              <li key={ms.key} className={reached ? 'reached' : ''} style={{ '--dot': `var(--c${i % 6})` } as CSSProperties}>
                <strong>{L.milestones[ms.key].when}</strong>
                <span>{L.milestones[ms.key].text}</span>
              </li>
            );
          })}
        </ol>
        <p className="small muted">{L.progress.milestonesNote} <a href={href('info')}>{L.progress.sources}</a></p>
      </section>
    </div>
  );
}
