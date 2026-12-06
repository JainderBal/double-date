import { useEffect, useState, type ReactNode } from 'react';

const WIDE = '(min-width: 700px)';
/** The screen (852) plus the bezel on both sides. */
const FRAME_H = 876;

/**
 * On a wide screen, the app sits inside an iPhone-shaped frame in the middle of the page, so it reads like the
 * phone app it is and is easy to show off. The frame is the containing block for everything `fixed` inside it
 * (pop-ups, the drawer, full-screen cards), so nothing spills out. On a phone it gets out of the way.
 * Add ?noframe to the URL to turn it off.
 */
export function PhoneFrame({ children }: { children: ReactNode }) {
  const [wide, setWide] = useState(() => window.matchMedia(WIDE).matches);
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const mq = window.matchMedia(WIDE);
    // Shrink the phone to fit short windows, with a little room around it.
    const on = () => {
      setWide(mq.matches);
      setScale(Math.min(1, (window.innerHeight - 40) / FRAME_H));
    };
    on();
    mq.addEventListener('change', on);
    window.addEventListener('resize', on);
    return () => {
      mq.removeEventListener('change', on);
      window.removeEventListener('resize', on);
    };
  }, []);
  if (!wide || new URLSearchParams(window.location.search).has('noframe')) return <>{children}</>;

  return (
    <div className="phone-stage">
      <div className="phone" style={{ transform: `scale(${scale})` }}>
        <div className="phone-screen">
          <StatusBar />
          <div className="phone-scroll">{children}</div>
          <span className="phone-island" aria-hidden />
          <span className="phone-home" aria-hidden />
        </div>
      </div>
    </div>
  );
}

function StatusBar() {
  return (
    <div className="phone-status" aria-hidden>
      <span>9:41</span>
      <span className="flex items-center gap-1.5">
        <svg width="18" height="11" viewBox="0 0 18 11" fill="currentColor"><rect x="0" y="7" width="3" height="4" rx="1" /><rect x="5" y="5" width="3" height="6" rx="1" /><rect x="10" y="2.5" width="3" height="8.5" rx="1" /><rect x="15" y="0" width="3" height="11" rx="1" /></svg>
        <svg width="16" height="11" viewBox="0 0 16 11" fill="currentColor"><path d="M8 2.2c2.3 0 4.4.9 6 2.4l1.2-1.3A10.2 10.2 0 008 .4 10.2 10.2 0 00.8 3.3L2 4.6a8.4 8.4 0 016-2.4zm0 3.4c1.4 0 2.6.5 3.6 1.4l1.2-1.3A7 7 0 008 3.8a7 7 0 00-4.8 1.9L4.4 7A5.2 5.2 0 018 5.6zm0 3.3a1.8 1.8 0 011.3.5L8 10.8 6.7 9.4A1.8 1.8 0 018 8.9z" /></svg>
        <svg width="25" height="12" viewBox="0 0 25 12" fill="none"><rect x="0.5" y="0.5" width="21" height="11" rx="3.5" stroke="currentColor" opacity="0.4" /><rect x="2" y="2" width="18" height="8" rx="2" fill="currentColor" /><rect x="23" y="4" width="1.5" height="4" rx="0.75" fill="currentColor" opacity="0.4" /></svg>
      </span>
    </div>
  );
}
