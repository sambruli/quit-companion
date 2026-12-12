import { fmt, money, useT } from '../i18n';
import { useStore } from '../state';
import { useNow } from '../hooks';
import { computeStats } from '../lib/stats';
import { duration } from '../lib/format';
import { href } from '../router';
import { Checklist } from '../components/Checklist';
import { InstallHint } from '../components/InstallHint';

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

      {status && <p className="status" data-testid="quit-status">{status}</p>}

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
