import { useEffect, useState, type CSSProperties } from 'react';
import { useLocation } from 'react-router';

/** Where the holographic band sits on each screen. It glides between these on navigation. */
const SCENES: [prefix: string, x: number, y: number, scale: number][] = [
  ['/invite', 0, 60, 1],
  ['/mom/new', 60, -60, 0.9],
  ['/interview', -50, 0, 0.95],
  ['/explore', 0, -20, 1],
  ['/mom', -60, -90, 0.9],
  ['/chats', 40, 180, 0.85],
  ['/me', -40, -60, 1],
];

type Scene = [x: number, y: number, scale: number];

/** A screen can move the band for one of its own stages: moveBackdrop([0, 200, 0.9]). Cleared on navigation. */
export function moveBackdrop(scene: Scene | null) {
  window.dispatchEvent(new CustomEvent<Scene | null>('dd-scene', { detail: scene }));
}

export function Backdrop() {
  const { pathname } = useLocation();
  const [override, setOverride] = useState<Scene | null>(null);

  useEffect(() => {
    const on = (e: Event) => setOverride((e as CustomEvent<Scene | null>).detail);
    window.addEventListener('dd-scene', on);
    return () => window.removeEventListener('dd-scene', on);
  }, []);
  useEffect(() => setOverride(null), [pathname]);

  const [, ...route] = SCENES.find(([p]) => pathname.startsWith(p)) ?? ['/', 0, 0, 1];
  const [x, y, s] = override ?? (route as Scene);
  const style = { '--cx': `${x}px`, '--cy': `${y}px`, '--cs': s } as CSSProperties;
  return (
    <div className="aurora" aria-hidden>
      <div className="aurora-cloud" style={style}>
        <span /><span /><span /><span /><span />
      </div>
    </div>
  );
}
