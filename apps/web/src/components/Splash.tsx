import { useEffect, useState } from 'react';

const HOLD_MS = 1900;
const LEAVE_MS = 700;

/** The opening loader: frosted screen, the pearl, the wordmark, then everything blurs away. */
export function Splash({ onLeaving, onDone }: { onLeaving: () => void; onDone: () => void }) {
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    const a = setTimeout(() => {
      setLeaving(true);
      onLeaving();
    }, HOLD_MS);
    const b = setTimeout(onDone, HOLD_MS + LEAVE_MS);
    return () => {
      clearTimeout(a);
      clearTimeout(b);
    };
  }, [onLeaving, onDone]);

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#F7E5EF]"
      style={leaving ? { animation: `dd-blur-out ${LEAVE_MS}ms var(--ease-out-soft) both` } : undefined}
    >
      <div className="absolute left-1/2 top-[30%] h-[380px] w-[560px] -translate-x-1/2 -translate-y-1/2 opacity-80 blur-[50px]" aria-hidden>
        <span className="absolute left-[42%] top-[28%] h-[30%] w-[42%] rounded-full bg-[#F5D7DE]" style={{ animation: 'dd-materialize 1.6s var(--ease-out-soft) 0.3s both' }} />
        <span className="absolute left-[50%] top-[42%] h-[26%] w-[36%] rounded-full bg-[#F1DBEB]" style={{ animation: 'dd-materialize 1.6s var(--ease-out-soft) 0.45s both' }} />
        <span className="absolute left-[14%] top-[52%] h-[28%] w-[52%] rounded-full bg-[#D39ABE]" style={{ animation: 'dd-materialize 1.6s var(--ease-out-soft) 0.6s both' }} />
      </div>

      <span className="pearl float relative block h-14 w-14 rounded-full" style={{ animation: 'dd-materialize 1s var(--ease-out-soft) 0.15s both, dd-float 3.2s ease-in-out 1.2s infinite' }} />
      <p className="relative mt-7 font-display text-[30px] font-light tracking-[-0.03em]" style={{ animation: 'dd-rise 0.9s var(--ease-out-soft) 0.5s both' }}>
        Double Date
      </p>
      <p className="relative mt-1 text-[13px] text-muted" style={{ animation: 'dd-rise 0.9s var(--ease-out-soft) 0.7s both' }}>
        A friend who speaks her language
      </p>
      <span className="relative mt-8 block h-px w-28 overflow-hidden rounded-full bg-ink/10" style={{ animation: 'dd-rise 0.9s var(--ease-out-soft) 0.8s both' }}>
        <span className="block h-full w-full origin-left bg-ink/50" style={{ animation: `dd-grow ${HOLD_MS - 600}ms var(--ease-out-soft) 0.6s both` }} />
      </span>
    </div>
  );
}
