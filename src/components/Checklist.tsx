import { fmt, useT } from '../i18n';
import { useStore } from '../state';
import type { ChecklistItem } from '../lib/types';
import { HIGH_DEPENDENCE } from '../lib/stats';

export const QUITLINE_TEL = 'tel:+41848000181';

const CHECK_TONE = { medication: 'sky', counselling: 'lavender', tellSomeone: 'peach', removeItems: 'sun' } as const;

export function Checklist() {
  const L = useT();
  const { data, actions } = useStore();
  const open = data.checklist.filter((c) => c.status === 'open');
  if (open.length === 0) return null;
  const set = (c: ChecklistItem, patch: Partial<ChecklistItem>) => actions.setChecklistItem({ ...c, ...patch });

  return (
    <section className="card checklist accent-sky" data-testid="checklist">
      <h2>{L.checklist.title}</h2>
      <p className="muted small">{L.checklist.subtitle}</p>
      <ul>
        {open.map((c) => {
          const copy = L.checklist[c.id];
          return (
            <li key={c.id} className={`check-item tone-${CHECK_TONE[c.id]}`} data-testid={`check-${c.id}`}>
              <h3>{copy.title}</h3>
              <p className="small">{copy.body}</p>
              {c.id === 'medication' && HIGH_DEPENDENCE(data.profile) && <p className="small emph">{L.checklist.medication.highDependence}</p>}
              {c.id === 'counselling' && (
                <>
                  <a className="button secondary" href={QUITLINE_TEL} data-testid="quitline-call">
                    {L.checklist.counselling.call}
                  </a>
                  <ol className="sessions">
                    {(c.sessions ?? []).map((s, i) => (
                      <li key={i}>
                        <label className="inline">
                          <input
                            type="checkbox"
                            checked={s.done}
                            onChange={(e) =>
                              set(c, { sessions: c.sessions!.map((x, j) => (j === i ? { ...x, done: e.target.checked } : x)) })
                            }
                          />
                          {fmt(L.checklist.counselling.session, { n: i + 1 })}
                        </label>
                        <input
                          type="date"
                          aria-label={`${fmt(L.checklist.counselling.session, { n: i + 1 })} ${L.checklist.counselling.date}`}
                          value={s.date ?? ''}
                          onChange={(e) =>
                            set(c, { sessions: c.sessions!.map((x, j) => (j === i ? { ...x, date: e.target.value || undefined } : x)) })
                          }
                        />
                      </li>
                    ))}
                  </ol>
                </>
              )}
              <div className="row gap">
                <button className="secondary" onClick={() => set(c, { status: 'done' })} data-testid={`done-${c.id}`}>
                  {L.checklist.done}
                </button>
                <button className="link" onClick={() => set(c, { status: 'dismissed' })} data-testid={`dismiss-${c.id}`}>
                  {L.checklist.dismiss}
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
