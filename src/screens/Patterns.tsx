import type { CSSProperties } from 'react';
import { fmt, useT } from '../i18n';
import { useStore } from '../state';
import { computePatterns, BUCKETS } from '../lib/patterns';
import { TRIGGERS } from '../lib/types';

function Bars({ rows }: { rows: { label: string; n: number }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.n));
  return (
    <ul className="bars">
      {rows.map((r, i) => (
        <li key={r.label} style={{ '--bar': `var(--c${i % 6})` } as CSSProperties}>
          <span className="bar-label">{r.label}</span>
          <span className="bar-track"><span className="bar-fill" style={{ width: `${(r.n / max) * 100}%` }} /></span>
          <span className="bar-n">{r.n}</span>
        </li>
      ))}
    </ul>
  );
}

export function Patterns() {
  const L = useT();
  const { data } = useStore();
  const p = computePatterns(data.events, new Date());

  if (!p.ready) {
    return (
      <div className="screen patterns">
        <h1>{L.patterns.title}</h1>
        <p data-testid="patterns-not-ready">{p.total === 0 ? L.patterns.empty : ''} {fmt(L.patterns.notYet, { n: p.daysLeft })}</p>
      </div>
    );
  }

  const insight = p.topBucket
    ? p.topTrigger
      ? fmt(L.patterns.insightBoth, { bucket: L.patterns.bucketPhrases[p.topBucket], trigger: L.triggers[p.topTrigger].toLowerCase() })
      : fmt(L.patterns.insightBucket, { bucket: L.patterns.bucketPhrases[p.topBucket] })
    : '';

  return (
    <div className="screen patterns">
      <h1>{L.patterns.title}</h1>
      <p className="lead" data-testid="patterns-insight">{insight}</p>
      <p className="small muted">{fmt(L.patterns.total, { n: p.total })}</p>
      <section className="card accent-sky">
        <h2>{L.patterns.byTime}</h2>
        <Bars rows={BUCKETS.map((b) => ({ label: L.patterns.buckets[b], n: p.byBucket[b] }))} />
      </section>
      <section className="card accent-peach">
        <h2>{L.patterns.byTrigger}</h2>
        <Bars rows={TRIGGERS.map((t) => ({ label: L.triggers[t], n: p.byTrigger[t] })).filter((r) => r.n > 0)} />
      </section>
    </div>
  );
}
