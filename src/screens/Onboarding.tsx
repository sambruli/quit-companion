import { useState } from 'react';
import { fmt, LOCALES } from '../i18n';
import { useStore } from '../state';
import { defaultProfile, suggestedQuitDate } from '../lib/defaults';
import type { Lang, TimeToFirstCig } from '../lib/types';
import { go, href } from '../router';
import { NumberField } from '../components/Fields';

export function Onboarding() {
  const { actions } = useStore();
  const [lang, setLang] = useState<Lang>('it');
  const L = LOCALES[lang];
  const base = defaultProfile(lang, L.defaults.distractions);
  const [quitDate, setQuitDate] = useState(suggestedQuitDate());
  const [cigsPerDay, setCigsPerDay] = useState<number | undefined>();
  const [packPrice, setPackPrice] = useState<number | undefined>(base.packPrice);
  const [cigsPerPack, setCigsPerPack] = useState<number | undefined>(base.cigsPerPack);
  const [ttfc, setTtfc] = useState<TimeToFirstCig | undefined>();
  const [reasons, setReasons] = useState(['', '', '']);

  const finish = async (skip: boolean) => {
    await actions.setProfile(
      skip
        ? base
        : {
            ...base,
            quitDate: quitDate || base.quitDate,
            cigsPerDay,
            packPrice,
            cigsPerPack,
            timeToFirstCig: ttfc,
            reasons: reasons.map((r) => r.trim()).filter(Boolean),
          },
    );
    go('home');
  };

  return (
    <div className="screen onboarding" lang={L.meta.htmlLang}>
      <header className="row between">
        <h1>{L.onboarding.title}</h1>
        <button className="link" onClick={() => finish(true)} data-testid="onboarding-skip">
          {L.onboarding.skip}
        </button>
      </header>
      <a className="sos-mini" href={href('sos')}>{L.home.sos}</a>
      <p className="muted">{L.onboarding.intro}</p>

      <fieldset className="seg" aria-label={L.onboarding.language}>
        <legend>{L.onboarding.language}</legend>
        {(Object.keys(LOCALES) as Lang[]).map((k) => (
          <label key={k} className={lang === k ? 'on' : ''}>
            <input type="radio" name="lang" checked={lang === k} onChange={() => setLang(k)} data-testid={`lang-${k}`} />
            {LOCALES[k].meta.name}
          </label>
        ))}
      </fieldset>

      <label className="field">
        <span>{L.onboarding.quitDate}</span>
        <input type="date" value={quitDate} onChange={(e) => setQuitDate(e.target.value)} required data-testid="quit-date" />
        <small>{L.onboarding.quitDateHint}</small>
      </label>

      <div className="grid3">
        <NumberField label={L.onboarding.cigsPerDay} value={cigsPerDay} onChange={setCigsPerDay} testId="cigs-per-day" />
        <NumberField label={fmt(L.onboarding.packPrice, { currency: base.currency })} value={packPrice} onChange={setPackPrice} step={0.05} />
        <NumberField label={L.onboarding.cigsPerPack} value={cigsPerPack} onChange={setCigsPerPack} />
      </div>

      <fieldset className="choices">
        <legend>{L.onboarding.firstCig}</legend>
        {(Object.keys(L.onboarding.firstCigOptions) as TimeToFirstCig[]).map((k) => (
          <label key={k} className={ttfc === k ? 'on' : ''}>
            <input type="radio" name="ttfc" checked={ttfc === k} onChange={() => setTtfc(k)} />
            {L.onboarding.firstCigOptions[k]}
          </label>
        ))}
      </fieldset>

      <fieldset>
        <legend>{L.onboarding.reasons}</legend>
        <small>{L.onboarding.reasonsHint}</small>
        {reasons.map((r, i) => (
          <input
            key={i}
            type="text"
            maxLength={140}
            value={r}
            placeholder={fmt(L.onboarding.reasonPlaceholder, { n: i + 1 })}
            onChange={(e) => setReasons(reasons.map((x, j) => (j === i ? e.target.value : x)))}
            data-testid={`reason-${i}`}
          />
        ))}
      </fieldset>

      <button className="primary big" onClick={() => finish(false)} disabled={!quitDate} data-testid="onboarding-start">
        {L.onboarding.start}
      </button>
    </div>
  );
}

