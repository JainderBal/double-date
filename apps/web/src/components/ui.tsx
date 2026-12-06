import { useEffect, useId, useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';
const VARIANTS: Record<Variant, string> = {
  primary: 'bg-ink text-white shadow-[0_10px_24px_-10px_rgb(21_22_28/0.6)] hover:bg-black disabled:bg-ink/35 disabled:shadow-none',
  secondary: 'glass text-ink hover:bg-white/80',
  ghost: 'text-ink/70 hover:bg-white/60 hover:text-ink',
  danger: 'glass text-red-600 hover:bg-red-50/80',
};

export function Button({ variant = 'primary', className, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      {...props}
      className={cx(
        'inline-flex items-center justify-center gap-2 rounded-full px-5 py-3 text-[15px] font-medium tracking-[-0.01em]',
        'transition duration-300 ease-out active:scale-[0.97] disabled:cursor-not-allowed',
        VARIANTS[variant],
        className,
      )}
    />
  );
}

/** Round dark button with an arrow, like a send button. */
export function SendButton({ className, ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      aria-label="Send"
      {...props}
      className={cx(
        'flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-ink text-white transition duration-300 ease-out',
        'hover:bg-black active:scale-90 disabled:scale-90 disabled:bg-ink/20',
        className,
      )}
    >
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M6 3l5 5-5 5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
    </button>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[13px] font-medium text-ink/80">{label}</span>
      {children}
      {hint && <span className="mt-1.5 block text-xs text-muted">{hint}</span>}
    </label>
  );
}

const inputCls =
  'w-full rounded-2xl border border-white/80 bg-white/60 px-4 py-3 text-[15px] outline-none backdrop-blur-xl transition duration-300 ' +
  'placeholder:text-muted/70 focus:bg-white/90 focus:shadow-[0_0_0_4px_rgb(79_99_245/0.14)]';

export const Input = (p: InputHTMLAttributes<HTMLInputElement>) => <input {...p} className={cx(inputCls, p.className)} />;
export const Select = (p: SelectHTMLAttributes<HTMLSelectElement>) => <select {...p} className={cx(inputCls, 'appearance-none', p.className)} />;
/** `bare` drops the field chrome, for a textarea sitting inside a glass composer. */
export const Textarea = ({ bare, ...p }: TextareaHTMLAttributes<HTMLTextAreaElement> & { bare?: boolean }) => (
  <textarea
    {...p}
    className={cx(bare ? 'w-full bg-transparent px-3 py-2.5 text-[15px] outline-none placeholder:text-muted/70' : inputCls, 'resize-none', p.className)}
  />
);

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cx('glass rounded-[28px] p-5', className)}>{children}</div>;
}

export function Chip({ children, tone = 'plain' }: { children: ReactNode; tone?: 'plain' | 'mint' | 'iris' }) {
  const tones = {
    plain: 'bg-white/60 text-ink/80 border-white/80',
    mint: 'bg-mint-soft/80 text-mint border-mint/10',
    iris: 'bg-iris/8 text-iris-deep border-iris/15',
  };
  return <span className={cx('inline-flex items-center rounded-full border px-3 py-1 text-xs font-medium backdrop-blur', tones[tone])}>{children}</span>;
}

/** Dotted particle halo, optionally around something. Slowly turns. */
export function Halo({ size = 120, children, className }: { size?: number; children?: ReactNode; className?: string }) {
  return (
    <div className={cx('relative flex items-center justify-center', className)} style={{ width: size, height: size }}>
      <span className="halo absolute inset-0 animate-halo rounded-full" />
      {children && <span className="relative">{children}</span>}
    </div>
  );
}

export function Spinner({ label }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-12 text-sm text-muted animate-rise">
      <Halo size={72}><span className="breathe block h-2.5 w-2.5 rounded-full bg-ink/70" /></Halo>
      {label}
    </div>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="glass flex flex-col items-center rounded-[28px] px-6 py-10 text-center">
      <Halo size={84}><span className="text-xl font-light text-ink/60">+</span></Halo>
      <p className="mt-3 font-display text-xl font-light tracking-tight">{title}</p>
      {children && <div className="mt-2 text-sm text-muted">{children}</div>}
    </div>
  );
}

export function ErrorNote({ error }: { error: unknown }) {
  if (!error) return null;
  return <p className="animate-rise-sm rounded-2xl border border-red-200/60 bg-red-50/80 px-4 py-2.5 text-sm text-red-700 backdrop-blur">{error instanceof Error ? error.message : String(error)}</p>;
}

/** Counts from 0 up to n once, on mount. */
function useCountUp(n: number, ms = 1100) {
  const [v, setV] = useState(0);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return setV(n);
    let raf = 0;
    const t0 = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / ms);
      setV(Math.round(n * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [n, ms]);
  return v;
}

/** Match score as an iridescent ring that fills on mount: 0–100. */
export function ScoreRing({ score, size = 60 }: { score: number; size?: number }) {
  const id = useId();
  const shown = useCountUp(score);
  const r = size / 2 - 4;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#f2a66e" />
            <stop offset="35%" stopColor="#f4a6c6" />
            <stop offset="70%" stopColor="#b9a8f5" />
            <stop offset="100%" stopColor="#6f8ff5" />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={r} fill="rgb(255 255 255 / 0.5)" stroke="rgb(21 22 28 / 0.06)" strokeWidth={4} />
        <circle
          cx={size / 2} cy={size / 2} r={r} fill="none" stroke={`url(#${id})`} strokeWidth={4} strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - shown / 100)}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-[17px] font-light tabular-nums tracking-tight">{shown}</span>
    </div>
  );
}

export function Bar({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex items-center gap-3 text-xs">
      <span className="w-16 text-muted">{label}</span>
      <span className="h-1 flex-1 overflow-hidden rounded-full bg-ink/6">
        <span
          className="grow-x block h-full rounded-full bg-gradient-to-r from-peach via-rose to-iris"
          style={{ width: `${Math.round(value * 100)}%` }}
        />
      </span>
      <span className="w-8 text-right tabular-nums text-muted">{Math.round(value * 100)}</span>
    </div>
  );
}

/** Big, light page title in the style of a greeting. */
export function PageHeader({ eyebrow, title, sub, action }: { eyebrow?: string; title: string; sub?: string; action?: ReactNode }) {
  return (
    <header className="mb-6 flex items-end justify-between gap-3 pt-6">
      <div>
        {eyebrow && <p className="mb-1 text-[13px] text-muted">{eyebrow}</p>}
        <h1 className="font-display text-[34px] font-light leading-[1.05] tracking-[-0.03em]">{title}</h1>
        {sub && <p className="mt-2 max-w-[30ch] text-[15px] leading-snug text-muted">{sub}</p>}
      </div>
      {action}
    </header>
  );
}

/** Small uppercase section label. */
export function Eyebrow({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cx('text-[11px] font-medium uppercase tracking-[0.14em] text-muted', className)}>{children}</p>;
}
