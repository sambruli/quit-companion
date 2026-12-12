import { useEffect, useMemo, useState } from 'react';
import { fmt, useT } from '../i18n';
import { useStore } from '../state';
import { useNow } from '../hooks';
import { newId } from '../lib/db';
import { mmss } from '../lib/format';
import type { CravingOutcome, LogEvent, Trigger } from '../lib/types';
import { go, href } from '../router';
import { TriggerPicker } from '../components/TriggerPicker';
import { Fox, FoxSays } from '../components/Fox';

export const SOS_MS = 5 * 60_000;
const BREATH_IN = 4000;
const BREATH_CYCLE = 10_000;

type Phase = 'running' | 'ask' | 'strong' | 'log';

export function Sos() {
  const L = useT();
  const { data, actions } = useStore();
  const [startedAt, setStartedAt] = useState(() => Date.now());
  const [phase, setPhase] = useState<Phase>('running');
  const [eventTs] = useState(() => Date.now());
  const [eventId, setEventId] = useState<string | null>(null);
  const [triggers, setTriggers] = useState<Trigger[]>([]);
  const [intensity, setIntensity] = useState<number | undefined>();
  const now = useNow(250).getTime();

  const reasons = data.profile?.reasons.filter(Boolean) ?? [];
  const distractions = data.profile?.distractions.length ? data.profile.distractions : L.defaults.distractions;
  const offset = useMemo(() => Math.floor(Math.random() * 100), []);

  const elapsed = now - startedAt;
  const remaining = SOS_MS - elapsed;
  useEffect(() => {
    if (phase === 'running' && remaining <= 0) setPhase('ask');
  }, [phase, remaining]);

  const breathingIn = elapsed % BREATH_CYCLE < BREATH_IN;
  const reason = reasons.length ? reasons[(Math.floor(elapsed / 20_000) + offset) % reasons.length] : null;
  const distraction = distractions[(Math.floor(elapsed / 60_000) + offset) % distractions.length];

  const record = async (outcome: CravingOutcome) => {
    const e: LogEvent = { id: eventId ?? newId(), type: 'craving', timestamp: eventTs, triggers: [], outcome };
    setEventId(e.id);
    await actions.addEvent(e);
  };

  const restart = () => {
    setStartedAt(Date.now());
    setPhase('running');
  };

  if (phase === 'running') {
    return (
      <div className="screen sos" data-testid="sos-running">
        <h1 className="center">{L.sos.title}</h1>
        <div className="breath-wrap" aria-hidden="true">
          <div className="breath-circle" key={startedAt}>
            {data.settings.showFox && <Fox mood="calm" label={L.fox.label} />}
          </div>
        </div>
        <p className="breath-label center" aria-live="polite" data-testid="breath-label">
          {breathingIn ? L.sos.breatheIn : L.sos.breatheOut}
        </p>
        <p className="timer center" data-testid="sos-timer" role="timer">
          {fmt(L.sos.remaining, { time: mmss(remaining) })}
        </p>
        {reason && (
          <section className="card reason tone tone-lavender">
            <h2 className="small muted">{L.sos.reasonLabel}</h2>
            <p>{reason}</p>
          </section>
        )}
        <section className="card tone tone-mint">
          <h2 className="small muted">{L.sos.tryLabel}</h2>
          <p data-testid="distraction">{distraction}</p>
        </section>
        <button className="secondary wide" onClick={() => record('passed').then(() => setPhase('log'))} data-testid="sos-end-early">
          {L.sos.endEarly}
        </button>
      </div>
    );
  }

  if (phase === 'ask' || phase === 'strong') {
    return (
      <div className="screen sos">
        <h1 className="center">{L.sos.didItPass}</h1>
        {phase === 'strong' && <p className="center">{L.sos.strongMsg}</p>}
        <div className="stack">
          {phase === 'ask' && (
            <>
              <button className="primary big" onClick={() => record('passed').then(() => setPhase('log'))} data-testid="sos-passed">
                {L.sos.yes}
              </button>
              <button className="secondary big" onClick={() => record('strong').then(() => setPhase('strong'))} data-testid="sos-strong">
                {L.sos.stillStrong}
              </button>
            </>
          )}
          {phase === 'strong' && (
            <>
              <button className="primary big" onClick={restart} data-testid="sos-again">{L.sos.anotherRound}</button>
              <a className="button secondary big" href={href('support')}>{L.home.hardMoment}</a>
            </>
          )}
          <button
            className="link"
            onClick={() => record('smoked').then(() => go('slip'))}
            data-testid="sos-smoked"
          >
            {L.sos.smoked}
          </button>
        </div>
      </div>
    );
  }

  {
    const save = async () => {
      if (eventId) await actions.addEvent({ id: eventId, type: 'craving', timestamp: eventTs, triggers, intensity, outcome: 'passed' });
      go('home');
    };
    return (
      <div className="screen sos">
        {data.settings.showFox && <FoxSays mood="cheer" text={L.fox.passed} label={L.fox.label} size={110} />}
        <p className="lead center" data-testid="sos-passed-msg">{L.sos.passedMsg}</p>
        <h2>{L.sos.logTitle}</h2>
        <p className="small muted">{L.sos.logHint}</p>
        <TriggerPicker value={triggers} onChange={setTriggers} legend={L.sos.triggerLabel} />
        <fieldset className="chips">
          <legend>{L.sos.intensityLabel} <span className="muted small">(1 = {L.sos.intensityLow}, 5 = {L.sos.intensityHigh})</span></legend>
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} type="button" className={`chip tone-${['mint', 'sky', 'sun', 'peach', 'rose'][n - 1]}${intensity === n ? ' on' : ''}`} aria-pressed={intensity === n} onClick={() => setIntensity(n)} data-testid={`intensity-${n}`}>
              {n}
            </button>
          ))}
        </fieldset>
        <div className="row gap">
          <button className="primary" onClick={save} data-testid="sos-log-save">{L.sos.save}</button>
          <button className="link" onClick={() => go('home')} data-testid="sos-log-skip">{L.sos.skip}</button>
        </div>
      </div>
    );
  }
}
