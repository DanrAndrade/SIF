import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

// Rola até uma seção deixando o título logo abaixo do menu fixo "Nesta página".
// Descendo, o menu principal some (o menu da página fica a 12px do topo); subindo,
// o menu principal volta e o da página desce para ficar abaixo dele.
export function scrollToSection(id) {
  const el = document.getElementById(id);
  if (!el) return;
  const bar = document.querySelector('.sif-subnav');
  const barH = bar ? bar.offsetHeight : 0;
  const navH = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sif-nav-h')) || 76;
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let top = el.getBoundingClientRect().top + window.pageYOffset - (12 + barH + 16);
  if (top < window.pageYOffset) top -= navH - 6; // subindo: o menu volta e empurra a barra para baixo
  window.scrollTo({ top: Math.max(0, top), behavior: reduce ? 'auto' : 'smooth' });
}

// Menu "Nesta página" (pílula branca translúcida). Quando há itens escondidos
// nas pontas, mostra um esfumado e uma seta que rola o menu. A pílula do item ativo
// desliza de um para o outro e o item é trazido para o meio. Rola com o dedo no celular.
// items: [{ id, title }]   activeClass / idleClass: cores do item ativo e dos demais
export default function PageNav({
  items,
  activeId,
  onSelect,
  activeClass = 'bg-sif-green text-white',
  idleClass = 'text-gray-600 hover:text-sif-green',
}) {
  const scrollRef = useRef(null);
  const [edges, setEdges] = useState({ left: false, right: false });

  const measure = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const left = el.scrollLeft > 4;
    const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 4;
    setEdges(prev => (prev.left === left && prev.right === right ? prev : { left, right }));
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return undefined;
    measure();
    el.addEventListener('scroll', measure, { passive: true });
    window.addEventListener('resize', measure);
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    ro?.observe(el);
    return () => {
      el.removeEventListener('scroll', measure);
      window.removeEventListener('resize', measure);
      ro?.disconnect();
    };
  }, [measure, items]);

  // Ao clicar, a pílula vai direto para o item escolhido, sem parar nas seções por
  // onde a página passa. Solta quando a rolagem termina ou a pessoa rola por conta própria.
  const [picked, setPicked] = useState(null);
  const current = picked && items.some(n => n.id === picked) ? picked : activeId;
  useEffect(() => {
    if (!picked) return undefined;
    const release = () => setPicked(null);
    const limit = setTimeout(release, 2500);
    const events = ['scrollend', 'wheel', 'touchmove'];
    // espera um instante: o "scrollend" de uma rolagem anterior não pode soltar antes da hora
    const arm = setTimeout(() => events.forEach(e => window.addEventListener(e, release, { passive: true })), 120);
    return () => { clearTimeout(limit); clearTimeout(arm); events.forEach(e => window.removeEventListener(e, release)); };
  }, [picked]);

  // Pílula: uma cópia colorida do menu, recortada no item ativo. Só o recorte se move,
  // então o fundo desliza e a cor do texto troca junto, no ponto exato da borda.
  const rowRef = useRef(null);
  const [clip, setClip] = useState(null);
  const [slide, setSlide] = useState(false); // a primeira posição aparece sem deslizar
  const place = useCallback(() => {
    const row = rowRef.current;
    const btn = row && current ? row.querySelector(`[data-nav-id="${String(current).replace(/"/g, '\\"')}"]`) : null;
    setClip(btn ? `inset(0px ${row.offsetWidth - btn.offsetLeft - btn.offsetWidth}px 0px ${btn.offsetLeft}px round 999px)` : null);
  }, [current]);
  useLayoutEffect(() => { place(); }, [place, items]);
  useEffect(() => {
    const row = rowRef.current;
    if (!row || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(place); // fonte que chega depois, mudança de largura
    ro.observe(row);
    return () => ro.disconnect();
  }, [place]);
  useEffect(() => {
    if (!clip || slide) return undefined;
    const r = requestAnimationFrame(() => setSlide(true));
    return () => cancelAnimationFrame(r);
  }, [clip, slide]);

  // Item ativo: traz para o meio do menu (sem mexer na rolagem da página)
  useEffect(() => {
    const el = scrollRef.current;
    const btn = current && rowRef.current?.querySelector(`[data-nav-id="${String(current).replace(/"/g, '\\"')}"]`);
    if (!el || !btn || el.scrollWidth <= el.clientWidth) return;
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollTo({ left: Math.max(0, btn.offsetLeft + btn.offsetWidth / 2 - el.clientWidth / 2), behavior: reduce ? 'auto' : 'smooth' });
  }, [current]);

  const scrollBy = (dir) => {
    const el = scrollRef.current;
    if (el) el.scrollBy({ left: dir * Math.max(120, el.clientWidth * 0.6), behavior: 'smooth' });
  };

  const arrow = 'absolute top-1/2 z-10 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-600 shadow-card transition-colors hover:text-sif-green';

  return (
    <div className="relative w-fit max-w-full rounded-full border border-gray-100 bg-white/85 shadow-card backdrop-blur-md">
      <nav ref={scrollRef} aria-label="Nesta página" className="no-scrollbar relative overflow-x-auto rounded-full p-1.5">
        <div ref={rowRef} className="relative flex w-max gap-1">
          {items.map(n => (
            <button key={n.id} type="button" data-nav-id={n.id} aria-current={current === n.id ? 'true' : undefined}
              onClick={() => { setPicked(n.id); onSelect(n.id); }}
              className={`shrink-0 rounded-full px-4 py-2 text-xs font-semibold transition-colors ${idleClass}`}>
              {n.title}
            </button>
          ))}
          <div aria-hidden="true" style={{ clipPath: clip || 'inset(0 100% 0 0)' }}
            className={`pointer-events-none absolute inset-0 flex gap-1 ${slide ? 'transition-[clip-path] duration-[600ms] ease-[cubic-bezier(.5,0,.2,1)] motion-reduce:transition-none' : ''} ${activeClass}`}>
            {items.map(n => <span key={n.id} className="shrink-0 px-4 py-2 text-xs font-semibold">{n.title}</span>)}
          </div>
        </div>
      </nav>

      {edges.left && (
        <>
          <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 z-[5] w-14 rounded-l-full bg-gradient-to-r from-white via-white/80 to-transparent" />
          <button type="button" aria-label="Ver itens anteriores" onClick={() => scrollBy(-1)} className={`${arrow} left-1.5`}>
            <ChevronLeft size={16} />
          </button>
        </>
      )}
      {edges.right && (
        <>
          <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 z-[5] w-14 rounded-r-full bg-gradient-to-l from-white via-white/80 to-transparent" />
          <button type="button" aria-label="Ver mais itens" onClick={() => scrollBy(1)} className={`${arrow} right-1.5`}>
            <ChevronRight size={16} />
          </button>
        </>
      )}
    </div>
  );
}
