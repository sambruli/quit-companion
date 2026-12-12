import { useT } from '../i18n';
import { TRIGGERS, type Trigger } from '../lib/types';

export function TriggerPicker({ value, onChange, legend }: { value: Trigger[]; onChange: (v: Trigger[]) => void; legend: string }) {
  const L = useT();
  return (
    <fieldset className="chips">
      <legend>{legend}</legend>
      {TRIGGERS.map((t) => {
        const on = value.includes(t);
        return (
          <button
            key={t}
            type="button"
            className={on ? 'chip on' : 'chip'}
            aria-pressed={on}
            data-testid={`trigger-${t}`}
            onClick={() => onChange(on ? value.filter((x) => x !== t) : [...value, t])}
          >
            {L.triggers[t]}
          </button>
        );
      })}
    </fieldset>
  );
}
