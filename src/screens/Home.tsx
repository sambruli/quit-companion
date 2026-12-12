import { fmt, money, useT } from '../i18n';
import { useStore } from '../state';
import { useNow } from '../hooks';
import { computeStats } from '../lib/stats';
import { duration } from '../lib/format';
import { href } from '../router';
import { Checklist } from '../components/Checklist';
import { InstallHint } from '../components/InstallHint';
import { FoxSays } from '../components/Fox';
import { useState } from 'react';

export function Home() {
  const L = useT();
  const { data } = useStore();
  const now = useNow(30_000);
  const profile = data.profile!;
  const s = computeStats(profile, data.events, now);

  const status = s.beforeQuit
    ? s.daysUntilQuit === 1
      ? L.home.dayUntilOne
      : fmt(L.home.daysUntil, { n: s.daysUntilQuit })
    : s.elapsedMs < 86_400_000
      ? L.home.quitDayToday
      : null;

  // First line fits today; tapping the fox cycles through her own reasons and a few gentle lines.
  const [foxIdx, setFoxIdx] = useState(0);
  const lead = s.beforeQuit
    ? s.daysUntilQuit === 1 ? L.fox.beforeQuitOne : fmt(L.fox.beforeQuit, { n: s.daysUntilQuit })
    : s.smokeFreeDays === 0 ? L.fox.quitDay
    : s.smokeFreeDays === 1 ? L.fox.dayOne
    : fmt(L.fox.days, { n: s.smokeFreeDays });
  const foxLines = [lead, ...profile.reasons.filter(Boolean).map((r) => fmt(L.fox.reason, { reason: r })), ...L.fox.idle];

  return (
    <div className="screen home">
      <a className="sos-button" href={href('sos')} data-testid="sos-button">
        <span className="sos-title">{L.home.sos}</span>
        <span className="sos-sub">{L.home.sosSub}</span>
      </a>

      <div className="row gap wrap quick">
        <a className="button tone tone-peach" href={href('slip')} data-testid="log-slip">{L.home.logSlip}</a>
        <a className="button tone tone-lavender" href={href('support')} data-testid="hard-moment">{L.home.hardMoment}</a>
      </div>

      {data.settings.showFox ? (
        <FoxSays text={foxLines[foxIdx % foxLines.length]} label={`${L.fox.label}. ${L.fox.tapHint}`} size={104} onTap={() => setFoxIdx((i) => i + 1)} testId="home-fox" />
      ) : (
        status && <p className="status" data-testid="quit-status">{status}</p>
      )}

      <Checklist />

      {!s.beforeQuit && (
        <a className="card stats link-card" href={href('progress')}>
          <div>
            <div className="big-number ink-mint" data-testid="smoke-free-days">{s.smokeFreeDays}</div>
            <div className="small muted">{L.home.smokeFreeDays}</div>
          </div>
          <div>
            <div className="mid-number ink-sky">{duration(s.currentRunMs, L)}</div>
            <div className="small muted">{L.progress.currentRun}</div>
          </div>
          {s.moneySaved !== null && (
            <div>
              <div className="mid-number ink-sun">{money(s.moneySaved, profile.currency, L)}</div>
              <div className="small muted">{L.progress.moneySaved}</div>
            </div>
          )}
        </a>
      )}

      {data.settings.lastNudgeText && (
        <section className="card message tone tone-sun" data-testid="message-of-day">
          <h2 className="small muted">{L.home.messageTitle}</h2>
          <p>{data.settings.lastNudgeText}</p>
        </section>
      )}

      <InstallHint />
    </div>
  );
}
