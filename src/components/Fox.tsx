import { useState } from 'react';

export type FoxMood = 'happy' | 'calm' | 'cheer' | 'comfort';

/**
 * Original fennec-fox mascot, pure inline SVG + CSS animation (no assets, works offline).
 * happy: blinks, twitches ears, wags tail. calm: eyes closed, breathes 4 s in / 6 s out with the SOS circle.
 * cheer: bounces with sparkles. comfort: gentle head tilt, soft eyes.
 */
export function Fox({ mood = 'happy', size = 120, label, onTap }: { mood?: FoxMood; size?: number; label: string; onTap?: () => void }) {
  const [hop, setHop] = useState(0);
  const closed = mood === 'calm';
  const svg = (
    <svg
      key={hop}
      className={`fox fox-${mood}${hop ? ' fox-hop' : ''}`}
      viewBox="0 0 200 200"
      width={size}
      height={size}
      role="img"
      aria-label={label}
    >
      {/* tail */}
      <g className="fox-tail">
        <path d="M122 176 C180 186 202 146 190 104 C185 86 166 84 158 98 C174 124 162 156 118 156 Z" fill="var(--fox-fur)" />
        <path d="M190 104 C185 86 166 84 158 98 C163 106 166 114 166 122 C178 124 190 118 190 104 Z" fill="var(--fox-tip)" />
      </g>
      <g className="fox-body">
        {/* body */}
        <ellipse cx="100" cy="156" rx="37" ry="33" fill="var(--fox-fur)" />
        <ellipse cx="100" cy="164" rx="21" ry="24" fill="var(--fox-cream)" />
        <ellipse cx="84" cy="188" rx="11" ry="7" fill="var(--fox-cream)" />
        <ellipse cx="116" cy="188" rx="11" ry="7" fill="var(--fox-cream)" />
        <g className="fox-head">
          {/* ears */}
          <g className="fox-ear fox-ear-l">
            <path d="M60 84 L30 4 Q80 12 100 68 Z" fill="var(--fox-fur)" />
            <path d="M67 76 L42 18 Q76 26 91 66 Z" fill="var(--fox-ear)" />
          </g>
          <g className="fox-ear fox-ear-r">
            <path d="M140 84 L170 4 Q120 12 100 68 Z" fill="var(--fox-fur)" />
            <path d="M133 76 L158 18 Q124 26 109 66 Z" fill="var(--fox-ear)" />
          </g>
          {/* head */}
          <path d="M60 98 L42 122 L74 114 Z" fill="var(--fox-fur)" />
          <path d="M140 98 L158 122 L126 114 Z" fill="var(--fox-fur)" />
          <ellipse cx="100" cy="96" rx="45" ry="34" fill="var(--fox-fur)" />
          <path d="M58 104 Q100 152 142 104 Q122 116 100 116 Q78 116 58 104 Z" fill="var(--fox-cream)" />
          <path d="M80 104 Q100 98 120 104 Q112 124 100 128 Q88 124 80 104 Z" fill="var(--fox-cream)" />
          {/* blush */}
          <ellipse cx="72" cy="106" rx="7" ry="4" fill="var(--fox-blush)" />
          <ellipse cx="128" cy="106" rx="7" ry="4" fill="var(--fox-blush)" />
          {/* eyes */}
          {closed ? (
            <g stroke="var(--fox-dark)" strokeWidth="3.5" strokeLinecap="round" fill="none">
              <path d="M78 94 Q85 100 92 94" />
              <path d="M108 94 Q115 100 122 94" />
            </g>
          ) : (
            <g className="fox-eyes">
              <ellipse cx="85" cy="93" rx={mood === 'comfort' ? 5 : 5.5} ry={mood === 'comfort' ? 5 : 7} fill="var(--fox-dark)" />
              <ellipse cx="115" cy="93" rx={mood === 'comfort' ? 5 : 5.5} ry={mood === 'comfort' ? 5 : 7} fill="var(--fox-dark)" />
              <circle cx="87" cy="90" r="2" fill="#fff" />
              <circle cx="117" cy="90" r="2" fill="#fff" />
            </g>
          )}
          {/* nose + mouth */}
          <path d="M94 109 Q100 104 106 109 Q100 115 94 109 Z" fill="var(--fox-dark)" />
          <path
            d={mood === 'cheer' ? 'M93 117 Q100 127 107 117 Z' : 'M94 118 Q100 122 106 118'}
            fill={mood === 'cheer' ? 'var(--fox-mouth)' : 'none'}
            stroke="var(--fox-dark)"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      </g>
      {mood === 'cheer' && (
        <g className="fox-sparkles" fill="var(--c4)">
          <path className="spark s1" d="M30 60 l4 10 10 4 -10 4 -4 10 -4 -10 -10 -4 10 -4 Z" />
          <path className="spark s2" d="M172 54 l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3 Z" fill="var(--c5)" />
          <path className="spark s3" d="M160 22 l2.5 6 6 2.5 -6 2.5 -2.5 6 -2.5 -6 -6 -2.5 6 -2.5 Z" fill="var(--c1)" />
        </g>
      )}
    </svg>
  );
  if (!onTap) return svg;
  return (
    <button
      type="button"
      className="fox-tap"
      aria-label={label}
      onClick={() => {
        setHop((h) => h + 1);
        onTap();
      }}
    >
      {svg}
    </button>
  );
}

/** Fox with a speech bubble. */
export function FoxSays({ text, mood, label, size, onTap, testId }: { text: string; mood?: FoxMood; label: string; size?: number; onTap?: () => void; testId?: string }) {
  return (
    <div className="fox-says" data-testid={testId}>
      <Fox mood={mood} label={label} size={size} onTap={onTap} />
      <p className="fox-bubble" aria-live="polite">{text}</p>
    </div>
  );
}
