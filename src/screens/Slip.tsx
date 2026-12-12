import { useState } from 'react';
import { useT } from '../i18n';
import { useStore } from '../state';
import { newId } from '../lib/db';
import { toLocalInput } from '../lib/dates';
import { shouldSuggestHelp } from '../lib/stats';
import type { Trigger } from '../lib/types';
import { href } from '../router';
import { TriggerPicker } from '../components/TriggerPicker';
import { QUITLINE_TEL } from '../components/Checklist';
import { FoxSays } from '../components/Fox';

export function Slip() {
  const L = useT();
  const { data, actions } = useStore();
  const [when, setWhen] = useState(() => toLocalInput(Date.now()));
  const [count, setCount] = useState(1);
  const [triggers, setTriggers] = useState<Trigger[]>([]);
  const [note, setNote] = useState('');
  const [saved, setSaved] = useState(false);
  const [suggestHelp, setSuggestHelp] = useState(false);

  const save = async () => {
    const ts = new Date(when).getTime();
    const ev = { id: newId(), type: 'slip' as const, timestamp: Number.isFinite(ts) ? ts : Date.now(), count, triggers, note: note.trim() || undefined };
    await actions.addEvent(ev);
    const now = new Date();
    if (shouldSuggestHelp([...data.events, ev], data.settings, now)) {
      setSuggestHelp(true);
      await actions.updateSettings({ slipHelpShownAt: now.getTime() });
    }
    setSaved(true);
  };

  if (saved) {
    return (
      <div className="screen slip-done" data-testid="slip-response">
        {data.settings.showFox && <FoxSays mood="comfort" text={L.fox.slip} label={L.fox.label} size={110} testId="slip-fox" />}
        <h1>{L.slip.responseTitle}</h1>
        <p className="lead">{L.slip.responseBody}</p>
        {suggestHelp && (
          <section className="card hint tone tone-sky" data-testid="slip-help">
            <p>{L.home.slipHelp}</p>
            <a className="button secondary" href={QUITLINE_TEL}>{L.home.slipHelpCall}</a>
          </section>
        )}
        <a className="button primary" href={href('home')} data-testid="slip-back">{L.slip.backHome}</a>
      </div>
    );
  }

  return (
    <div className="screen slip">
      <h1>{L.slip.title}</h1>
      <label className="field">
        <span>{L.slip.when}</span>
        <input type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} data-testid="slip-when" />
      </label>
      <div className="field">
        <span>{L.slip.howMany}</span>
        <div className="stepper">
          <button type="button" className="secondary" onClick={() => setCount(Math.max(1, count - 1))} aria-label="-">−</button>
          <output data-testid="slip-count">{count}</output>
          <button type="button" className="secondary" onClick={() => setCount(count + 1)} aria-label="+">+</button>
        </div>
      </div>
      <TriggerPicker value={triggers} onChange={setTriggers} legend={L.slip.what} />
      <label className="field">
        <span>{L.slip.helpNext} <span className="muted small">({L.common.optional})</span></span>
        <input type="text" maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} />
      </label>
      <button className="primary big" onClick={save} data-testid="slip-save">{L.slip.save}</button>
    </div>
  );
}
