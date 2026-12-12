import { useEffect, useState } from 'react';

/** Number input that allows empty (undefined) and commits parsed numbers. */
export function NumberField(props: {
  label: string;
  value: number | undefined;
  onChange: (v: number | undefined) => void;
  step?: number;
  min?: number;
  testId?: string;
}) {
  const [text, setText] = useState(props.value?.toString() ?? '');
  useEffect(() => setText(props.value?.toString() ?? ''), [props.value]);
  return (
    <label className="field">
      <span>{props.label}</span>
      <input
        type="number"
        inputMode="decimal"
        min={props.min ?? 0}
        step={props.step ?? 1}
        value={text}
        data-testid={props.testId}
        onChange={(e) => {
          setText(e.target.value);
          const n = parseFloat(e.target.value.replace(',', '.'));
          props.onChange(Number.isFinite(n) && n >= 0 ? n : undefined);
        }}
      />
    </label>
  );
}

export function TimeField(props: { label: string; value: string; onChange: (v: string) => void; testId?: string }) {
  return (
    <label className="field">
      <span>{props.label}</span>
      <input type="time" value={props.value} onChange={(e) => e.target.value && props.onChange(e.target.value)} data-testid={props.testId} />
    </label>
  );
}
