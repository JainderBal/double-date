import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { cx } from './ui';

/** Runs a state change as a view transition, so named elements morph and the rest blurs away. */
export function transition(update: () => void) {
  const doc = document as Document & { startViewTransition?: (cb: () => void) => unknown };
  if (!doc.startViewTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return update();
  doc.startViewTransition(() => flushSync(update));
}

export const vt = (name: string) => ({ viewTransitionName: name }) as CSSProperties;

/** A small ringed dot where a line meets a card. */
export function Node({ className }: { className?: string }) {
  return <span className={cx('pop block h-2.5 w-2.5 rounded-full border border-white bg-white shadow-[0_0_0_3px_rgb(255_255_255/0.5),0_2px_6px_rgb(60_70_110/0.3)]', className)} />;
}

/** A thin vertical line that draws itself downward, with a node at each end. */
export function Wire({ height = 44, delay = 0 }: { height?: number; delay?: number }) {
  return (
    <div className="relative mx-auto flex flex-col items-center" style={{ height }}>
      <Node className="-mt-1.5" />
      <svg width="2" height={height - 8} className="overflow-visible">
        <line
          x1="1" y1="0" x2="1" y2={height - 8} stroke="rgb(255 255 255 / 0.95)" strokeWidth="1.2"
          className="draw" style={{ '--len': height, animationDelay: `${delay}ms` } as CSSProperties}
        />
      </svg>
    </div>
  );
}

/** One line splitting into two, with sparks travelling down each branch. */
export function Branch() {
  const left = 'M160 0 C160 34, 80 26, 80 64';
  const right = 'M160 0 C160 34, 240 26, 240 64';
  return (
    <svg viewBox="0 0 320 64" className="mx-auto block h-16 w-full max-w-[320px] overflow-visible" preserveAspectRatio="none">
      {[left, right].map((d, i) => (
        <g key={d}>
          <path d={d} fill="none" stroke="rgb(255 255 255 / 0.95)" strokeWidth="1.2" vectorEffect="non-scaling-stroke"
            className="draw" style={{ '--len': 130, animationDelay: `${150 + i * 120}ms` } as CSSProperties} />
          {[0, 0.8].map((begin) => (
            <circle key={begin} r="2.4" fill="#fff" style={{ filter: 'drop-shadow(0 0 4px #fff)' }}>
              <animateMotion dur="1.8s" begin={`${begin + i * 0.3}s`} repeatCount="indefinite" path={d} />
            </circle>
          ))}
        </g>
      ))}
    </svg>
  );
}

/** Viewfinder corners with the pearl in the middle and a percent counter: the agent at work. */
export function Thinking({ ready, onDone, statuses, minMs = 2600 }: {
  ready: boolean; onDone: () => void; statuses: string[]; minMs?: number;
}) {
  const [pct, setPct] = useState(0);
  const [i, setI] = useState(0);
  const done = useRef(onDone);
  done.current = onDone;

  useEffect(() => {
    const t0 = performance.now();
    let raf = 0;
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / minMs);
      // Ease toward 92% and hold there until the answer is in.
      setPct((cur) => Math.max(cur, Math.round((ready ? 100 : 92) * (1 - Math.pow(1 - p, 2)))));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [ready, minMs]);

  useEffect(() => {
    const id = setInterval(() => setI((n) => (n + 1) % statuses.length), 1100);
    return () => clearInterval(id);
  }, [statuses.length]);

  useEffect(() => {
    if (pct < 100) return;
    const t = setTimeout(() => done.current(), 250);
    return () => clearTimeout(t);
  }, [pct]);

  const corner = 'absolute h-5 w-5 border-white';
  return (
    <div className="flex flex-col items-center">
      <div className="materialize relative mx-auto aspect-[4/5] w-[62%]">
        <span className="absolute inset-0 rounded-[6px] border border-white/45" />
        <span className={cx(corner, 'left-0 top-0 border-l-[1.5px] border-t-[1.5px]')} />
        <span className={cx(corner, 'right-0 top-0 border-r-[1.5px] border-t-[1.5px]')} />
        <span className={cx(corner, 'bottom-0 left-0 border-b-[1.5px] border-l-[1.5px]')} />
        <span className={cx(corner, 'bottom-0 right-0 border-b-[1.5px] border-r-[1.5px]')} />
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
          <span className="pearl float block h-9 w-9 rounded-full" />
          <span className="text-[11px] tabular-nums text-muted">{pct}%</span>
        </div>
      </div>
      <p key={i} className="mt-6 animate-rise-sm text-[13px] text-muted">{statuses[i]}</p>
    </div>
  );
}

/** Two rows of glass chips floating sideways in opposite directions. */
export function Drift({ items, onPick }: { items: { key: string; label: string }[]; onPick?: (key: string) => void }) {
  if (!items.length) return null;
  const half = Math.ceil(items.length / 2);
  const rows = [items.slice(0, half), items.slice(half).length ? items.slice(half) : items];
  return (
    <div className="-mx-5 space-y-2 overflow-hidden py-2 [mask-image:linear-gradient(90deg,transparent,#000_14%,#000_86%,transparent)]">
      {rows.map((row, r) => {
        const loop = [...row, ...row, ...row, ...row];
        return (
          <div key={r} className="flex w-max animate-marquee gap-2 hover:[animation-play-state:paused]" style={r ? { animationDirection: 'reverse' } : undefined}>
            {loop.map((c, i) => (
              <button
                key={i} type="button" onClick={() => onPick?.(c.key)}
                // The loop repeats each chip for the endless scroll; only the first copy is for screen readers and Tab.
                aria-hidden={i >= row.length || undefined} tabIndex={i >= row.length ? -1 : undefined}
                className="glass whitespace-nowrap rounded-full px-4 py-2 text-[13px] text-ink/70 transition hover:bg-white/85 hover:text-ink active:scale-95"
              >
                {c.label}
              </button>
            ))}
          </div>
        );
      })}
    </div>
  );
}

const AVATAR_TONES = ['from-[#f3c7a8] to-[#e39b8f]', 'from-[#a9c4f2] to-[#6d8fe0]', 'from-[#d4bcd4] to-[#a98bc0]', 'from-[#b8d8c8] to-[#6fa594]'];

/** Overlapping initials in a glass bubble, like the badge cluster on the video's cards. */
export function Avatars({ names, className }: { names: string[]; className?: string }) {
  return (
    <div className={cx('glass flex items-center rounded-full p-1', className)}>
      {names.slice(0, 3).map((n, i) => (
        <span
          key={n + i}
          className={cx('flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-gradient-to-br text-[11px] font-semibold text-white', AVATAR_TONES[i % 4], i > 0 && '-ml-2')}
        >
          {n.slice(0, 1).toUpperCase()}
        </span>
      ))}
    </div>
  );
}

/** Dotted arc between two labelled ends, like the flight row in the video. */
export function ArcRow({ left, leftSub, right, rightSub, compact }: { left: string; leftSub: string; right: string; rightSub: string; compact?: boolean }) {
  return (
    <div className="flex items-end gap-3">
      <div>
        <p className={cx('font-medium tabular-nums tracking-tight', compact ? 'text-[13px]' : 'text-[19px]')}>{left}</p>
        <p className="text-[10px] uppercase tracking-wider text-muted">{leftSub}</p>
      </div>
      <svg viewBox="0 0 120 24" className="h-6 flex-1" preserveAspectRatio="none">
        <path d="M4 20 Q60 -6 116 20" fill="none" stroke="rgb(21 22 28 / 0.35)" strokeWidth="1" strokeDasharray="2 3" vectorEffect="non-scaling-stroke" />
        <circle cx="4" cy="20" r="2" fill="rgb(21 22 28 / 0.55)" />
      </svg>
      <div className="text-right">
        <p className={cx('font-medium tabular-nums tracking-tight', compact ? 'text-[13px]' : 'text-[19px]')}>{right}</p>
        <p className="text-[10px] uppercase tracking-wider text-muted">{rightSub}</p>
      </div>
    </div>
  );
}

const SCENES = ['scene-sky', 'scene-night', 'scene-mist', 'scene-sunset'];
/** A stable photo-like scene per mom. */
export function sceneFor(id: string) {
  let h = 0;
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return SCENES[h % SCENES.length];
}

export function Pill({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cx('glass inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] text-ink/70', className)}>{children}</span>;
}
