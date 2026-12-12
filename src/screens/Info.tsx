import { useT } from '../i18n';
import { href } from '../router';

export function Info() {
  const L = useT();
  return (
    <div className="screen info">
      <a className="link" href={href('settings')}>← {L.common.back}</a>
      <h1>{L.info.title}</h1>
      <p>{L.info.notMedical}</p>
      <p>{L.info.privacy}</p>
      <h2>{L.info.sourcesTitle}</h2>
      <ul className="sources">
        {L.info.sources.map((s) => <li key={s}>{s}</li>)}
      </ul>
    </div>
  );
}
