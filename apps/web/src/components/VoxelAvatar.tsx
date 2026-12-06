import { useQuery } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { api } from '../lib/api';
import { FRAMES, onTick, stripFor } from '../lib/avatar/render';
import { hash, type Kind } from '../lib/avatar/spec';

const TURN_MS = 9000; // one slow 360° turn
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * A person's round avatar. Kids, who run the account, show their own photo when they have one. Moms (and kids
 * without a photo) get a little 3D voxel head, dressed for where the family is from, that slowly turns all the
 * way round. Drag it (mouse or finger) to spin it yourself; it carries on turning from where you let go.
 * Same id, same face, everywhere in the app.
 */
export function VoxelAvatar({ id, kind, name, size = 40, spin = true, className = '' }: {
  id: string;
  kind: Kind;
  name: string;
  size?: number;
  /** Turn on its own (it can always be dragged). */
  spin?: boolean;
  className?: string;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const drag = useRef<{ x: number; base: number; moved: boolean } | null>(null);
  const dragged = useRef(false); // a drag shouldn't also count as a tap on whatever the avatar sits in
  const offset = useRef(0); // frames added by dragging
  const seed = id || name; // never crash on a missing id: fall back to the name
  // Where each family is from, so the avatar can dress the part. One cached request for the whole app.
  const cultures = useQuery({ queryKey: ['cultures'], queryFn: api.cultures, staleTime: 5 * 60_000, retry: 1 });
  const culture = cultures.data?.[id];
  const settled = !cultures.isPending; // wait for it, so nobody's face changes after it appears
  const photo = kind === 'kid' ? culture?.photo : null; // kids run the account, so they show their own photo

  useEffect(() => {
    const el = canvas.current;
    if (!el || !settled || photo) return;
    const px = Math.round(size * Math.min(window.devicePixelRatio || 1, 2));
    el.width = px; el.height = px;
    const ctx = el.getContext('2d')!;
    const phase = (hash(seed) % 1000) / 1000; // everyone starts at their own angle
    const still = !spin || reduced();
    let strip: HTMLCanvasElement | null = null;
    let last = -1;
    let alive = true;
    const draw = (now: number) => {
      if (!strip) return;
      const auto = still ? 0 : ((now / TURN_MS + phase) % 1) * FRAMES;
      const f = (((Math.floor(auto + offset.current) % FRAMES) + FRAMES) % FRAMES);
      if (f === last) return;
      last = f;
      ctx.clearRect(0, 0, px, px);
      ctx.drawImage(strip, f * px, 0, px, px, 0, 0, px, px);
    };
    stripFor(seed, kind, px, (s) => {
      if (!alive) return;
      strip = s;
      setReady(!!s);
      draw(performance.now());
    }, culture);
    const stop = onTick(draw);
    return () => { alive = false; stop(); };
  }, [seed, kind, size, spin, settled, photo, culture?.country, culture?.community]);

  if (photo) {
    return (
      <span
        role="img"
        aria-label={name}
        data-avatar={seed}
        data-kind={kind}
        className={`relative inline-flex shrink-0 overflow-hidden rounded-full border-2 border-white bg-[#F7E5EF] ${className}`}
        style={{ width: size, height: size }}
      >
        <img src={photo} alt="" draggable={false} className="h-full w-full object-cover" />
      </span>
    );
  }

  return (
    <span
      role="img"
      aria-label={name}
      data-avatar={seed}
      data-kind={kind}
      className={`relative inline-flex shrink-0 touch-none select-none items-center justify-center overflow-hidden rounded-full border-2 border-white bg-[radial-gradient(circle_at_35%_30%,#ffffff,#F7E5EF_55%,#E4B2C8)] ${className}`}
      style={{ width: size, height: size, cursor: 'grab' }}
      onPointerDown={(e) => {
        e.stopPropagation();
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        drag.current = { x: e.clientX, base: offset.current, moved: false };
        dragged.current = false;
      }}
      onPointerMove={(e) => {
        if (!drag.current) return;
        // a full drag across the avatar is about one full turn
        if (Math.abs(e.clientX - drag.current.x) > 4) drag.current.moved = true;
        offset.current = drag.current.base - ((e.clientX - drag.current.x) / size) * FRAMES * 0.9;
      }}
      onPointerUp={() => { dragged.current = !!drag.current?.moved; drag.current = null; }}
      onPointerCancel={() => { drag.current = null; }}
      onClickCapture={(e) => { if (!dragged.current) return; dragged.current = false; e.preventDefault(); e.stopPropagation(); }}
    >
      {!ready && <span className="text-[0.4em] font-semibold text-[#997791]" style={{ fontSize: size * 0.4 }}>{name.slice(0, 1).toUpperCase()}</span>}
      <canvas ref={canvas} className="absolute inset-0 h-full w-full" style={{ opacity: ready ? 1 : 0 }} />
    </span>
  );
}
