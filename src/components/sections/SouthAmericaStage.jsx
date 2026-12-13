import React, { useEffect, useId, useRef, useState } from 'react';
import { SA_VIEWBOX, LAND, COUNTRIES } from './southAmericaShape';

// América do Sul no bloco "Mapa do Brasil", quando o Chile está na lista.
// Os países com atuação ficam em destaque; o clique aproxima e abre o país.
// countries: [{ id: 'BR', sub: '6 estados' }]   onPick(id): abre o mapa do país

const [VX, VY, VW, VH] = SA_VIEWBOX.split(' ').map(Number);
const pct = (p) => ({ left: ((p.x - VX) / VW) * 100, top: ((p.y - VY) / VH) * 100 });
const ZOOM_MS = 550;

// Balão ao lado do ponto do país (% do mapa)
const SIDE = { BR: { dx: 20, dy: 11, anchor: 'left' }, CL: { dx: -9, dy: -3, anchor: 'right' } };

export default function SouthAmericaStage({ countries, onPick, reduced }) {
  const uid = useId().replace(/:/g, '');
  const [hover, setHover] = useState(null);
  const [zoom, setZoom] = useState(null);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);

  const list = countries.filter(c => COUNTRIES[c.id]).map(c => ({ ...c, ...COUNTRIES[c.id] }));
  const pick = (id) => {
    if (zoom) return;
    if (reduced) { onPick(id); return; }
    setZoom(id);
    timer.current = setTimeout(() => onPick(id), ZOOM_MS);
  };
  const origin = zoom ? pct(COUNTRIES[zoom].point) : null;

  return (
    <div className={`relative w-full select-none ${zoom ? 'overflow-hidden' : ''}`}>
      <div style={origin ? {
        transform: 'scale(2.2)', opacity: 0, transformOrigin: `${origin.left}% ${origin.top}%`,
        transition: `transform ${ZOOM_MS}ms cubic-bezier(.5,0,.75,.4), opacity ${ZOOM_MS}ms ease-in`,
      } : undefined}>
        <svg viewBox={SA_VIEWBOX} className="block h-auto w-full overflow-visible" aria-hidden="true">
          <defs>
            <path id={`land-${uid}`} d={LAND} />
            <filter id={`wblur-${uid}`} x="-5%" y="-5%" width="110%" height="115%"><feGaussianBlur stdDeviation="9" /></filter>
          </defs>
          <use href={`#land-${uid}`} fill="#0b3320" opacity=".2" transform="translate(4 20)" filter={`url(#wblur-${uid})`} />
          <use href={`#land-${uid}`} fill="#9cb3a6" transform="translate(0 6)" />
          <use href={`#land-${uid}`} fill="#dfe9e2" stroke="#fff" strokeWidth="1" strokeLinejoin="round" />
          {list.map(c => {
            const on = hover === c.id;
            return (
              <g key={c.id} style={{ cursor: 'pointer' }} onMouseEnter={() => setHover(c.id)} onMouseLeave={() => setHover(null)} onClick={() => pick(c.id)}>
                <path d={c.d} fill="#0b3320" transform="translate(0 5)" />
                <path d={c.d} fill={on ? '#0a9a4d' : '#007a3d'} stroke="#b5e05c" strokeWidth=".6" strokeLinejoin="round"
                  style={{ transform: `translateY(${on ? -9 : -5}px)`, transition: 'transform .3s, fill .3s' }} />
                <circle className="bmap-ring" cx={c.point.x} cy={c.point.y - 5} r="6" fill="none" stroke="#b5e05c" strokeWidth="3" />
                <circle cx={c.point.x} cy={c.point.y - 5} r="5.5" fill="#b5e05c" stroke="#0b3320" strokeWidth="2" />
              </g>
            );
          })}
        </svg>

        {list.map(c => {
          const p = pct(c.point);
          const s = SIDE[c.id] || SIDE.BR;
          const x = p.left + s.dx;
          return (
            <button key={c.id} type="button" onClick={() => pick(c.id)} aria-label={`Ver ${c.name} no mapa: ${c.sub}`}
              onMouseEnter={() => setHover(c.id)} onMouseLeave={() => setHover(null)} onFocus={() => setHover(c.id)} onBlur={() => setHover(null)}
              className={`absolute -translate-y-1/2 whitespace-nowrap rounded-xl border bg-white px-2.5 py-2 text-left shadow-[0_8px_24px_rgba(11,51,32,.22)] transition-colors sm:px-4 sm:py-2.5 ${hover === c.id ? 'border-sif-green' : 'border-sif-green/20'}`}
              style={{ top: `${p.top + s.dy}%`, ...(s.anchor === 'left' ? { left: `${x}%` } : { right: `${100 - x}%` }) }}>
              <span className="block text-xs font-extrabold leading-tight text-sif-dark sm:text-base">{c.name}</span>
              <span className="block text-[10px] leading-snug text-gray-600 sm:text-sm">{c.sub}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
