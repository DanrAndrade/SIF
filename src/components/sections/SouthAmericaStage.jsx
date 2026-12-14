import React, { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { SA_VIEWBOX, LAND, COUNTRIES } from './southAmericaShape';

// América do Sul no bloco "Mapa do Brasil", quando o Chile está na lista.
// Os países com atuação ficam em destaque. Ao escolher um país, os vizinhos somem e
// ele cresce até ficar do tamanho e na posição do mapa do país, que entra no lugar.
//   countries: [{ id: 'BR', name, sub: '6 estados' }]   onPick(id): pediu para abrir o país
//   target: país sendo aberto   onArrive(): terminou de crescer
//   from: país de onde se está voltando (faz o caminho inverso)

const [VX, VY, VW, VH] = SA_VIEWBOX.split(' ').map(Number);
const pct = (p) => ({ left: ((p.x - VX) / VW) * 100, top: ((p.y - VY) / VH) * 100 });
const ZOOM_MS = 850;
const EASE = 'cubic-bezier(.65,0,.25,1)';

// Mapa do país: largura do desenho e altura do contorno (viewBox de BrazilMapBlock)
const COUNTRY_VIEW_W = 633;
const OUTLINE_H = { BR: 639, CL: 634 };

// Balão ao lado do ponto do país (% do mapa)
const SIDE = { BR: { dx: 20, dy: 11, anchor: 'left' }, CL: { dx: -9, dy: -3, anchor: 'right' } };

export default function SouthAmericaStage({ countries, onPick, target, onArrive, from }) {
  const uid = useId().replace(/:/g, '');
  const [hover, setHover] = useState(null);
  const boxRef = useRef(null);
  const moverRef = useRef(null);
  const pathRefs = useRef({});
  const arrive = useRef(onArrive);
  arrive.current = onArrive;

  const list = countries.filter(c => COUNTRIES[c.id]).map(c => ({ ...c, ...COUNTRIES[c.id] }));

  // Transformação que leva o país ao tamanho e ao centro do mapa dele
  const zoomTo = useCallback((id) => {
    const box = boxRef.current;
    const path = pathRefs.current[id];
    const column = box?.closest('.bmap-map');
    if (!path?.getBBox || !column) return 'none';
    const b = path.getBBox();
    const unit = box.clientWidth / VW;
    const k = ((OUTLINE_H[id] / b.height) * (column.clientWidth / COUNTRY_VIEW_W)) / unit;
    const x = (b.x + b.width / 2 - (VX + VW / 2)) * unit;
    const y = (b.y + b.height / 2 - (VY + VH / 2)) * unit;
    return `translate(${-x * k}px, ${-y * k}px) scale(${k})`;
  }, []);

  const play = useCallback((id, back) => {
    const mover = moverRef.current;
    if (!mover?.animate) return null;
    const frames = [{ transform: 'none' }, { transform: zoomTo(id) }];
    const anim = mover.animate(back ? frames.reverse() : frames, { duration: ZOOM_MS, easing: EASE, fill: back ? 'none' : 'forwards' });
    mover.querySelectorAll(`[data-fade]:not([data-fade="${id}"])`).forEach(el => {
      const f = [{ opacity: 1 }, { opacity: 0 }];
      el.animate(back ? f.reverse() : f, { duration: ZOOM_MS * 0.5, delay: back ? ZOOM_MS * 0.5 : 0, easing: 'ease-out', fill: back ? 'backwards' : 'forwards' });
    });
    return anim;
  }, [zoomTo]);

  // volta: começa no tamanho do país e recua até mostrar o continente
  useLayoutEffect(() => {
    if (from) play(from, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!target) return undefined;
    // troca quando a animação acaba de verdade; o tempo é só garantia (aba em segundo plano)
    let done = false;
    const finish = () => { if (!done) { done = true; arrive.current(); } };
    const anim = play(target, false);
    if (anim) anim.onfinish = finish;
    const t = setTimeout(finish, anim ? ZOOM_MS * 2 : 0);
    return () => { done = true; clearTimeout(t); };
  }, [target, play]);

  return (
    <div ref={boxRef} className={`relative w-full select-none ${target ? 'pointer-events-none' : ''}`}>
      <div ref={moverRef}>
        <svg viewBox={SA_VIEWBOX} className="block h-auto w-full overflow-visible" aria-hidden="true">
          <defs>
            <path id={`land-${uid}`} d={LAND} />
            <filter id={`wblur-${uid}`} x="-5%" y="-5%" width="110%" height="115%"><feGaussianBlur stdDeviation="9" /></filter>
          </defs>
          <g data-fade="land">
            <use href={`#land-${uid}`} fill="#0b3320" opacity=".2" transform="translate(4 20)" filter={`url(#wblur-${uid})`} />
            <use href={`#land-${uid}`} fill="#9cb3a6" transform="translate(0 6)" />
            <use href={`#land-${uid}`} fill="#dfe9e2" stroke="#fff" strokeWidth="1" strokeLinejoin="round" />
          </g>
          {list.map(c => {
            const on = hover === c.id && !target;
            return (
              <g key={c.id} data-fade={c.id} style={{ cursor: 'pointer' }} onMouseEnter={() => setHover(c.id)} onMouseLeave={() => setHover(null)} onClick={() => onPick(c.id)}>
                <path d={c.d} fill="#0b3320" transform="translate(0 5)" />
                <path ref={el => { pathRefs.current[c.id] = el; }} d={c.d} fill={on ? '#0a9a4d' : '#007a3d'} stroke="#b5e05c" strokeWidth=".6" strokeLinejoin="round"
                  style={{ transform: `translateY(${on ? -9 : -5}px)`, transition: 'transform .3s, fill .3s' }} />
                <g data-fade="dot">
                  <circle className="bmap-ring" cx={c.point.x} cy={c.point.y - 5} r="6" fill="none" stroke="#b5e05c" strokeWidth="3" />
                  <circle cx={c.point.x} cy={c.point.y - 5} r="5.5" fill="#b5e05c" stroke="#0b3320" strokeWidth="2" />
                </g>
              </g>
            );
          })}
        </svg>

        {list.map(c => {
          const p = pct(c.point);
          const s = SIDE[c.id] || SIDE.BR;
          const x = p.left + s.dx;
          return (
            <button key={c.id} type="button" data-fade="label" onClick={() => onPick(c.id)} aria-label={`Ver ${c.name} no mapa: ${c.sub}`}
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
