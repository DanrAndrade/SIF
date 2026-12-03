import { useState, useEffect } from 'react';
import { API_BASE_URL } from '../apiConfig';

// O que o menu precisa de uma página: abas escondidas (ex.: germinar_hidden) e os
// submenus de cada aba (nav_menu). Baixar a página inteira em todo acesso pesava ~50 KB.
const PREFIX = 'pcflags_';
// Página inteira (vinda do boot) → mesmo formato da resposta com ?flags=1
const only = (o) => {
  const out = { nav_menu: {} };
  Object.entries(o || {}).forEach(([k, v]) => {
    if (k.endsWith('_hidden')) out[k] = v;
    if (!k.endsWith('_sections') || !Array.isArray(v)) return;
    const labels = v.filter(s => s && s.visible !== false).map(s => String(s.nav_label || '').trim()).filter(Boolean);
    if (labels.length) out.nav_menu[k.slice(0, -9)] = labels;
  });
  return out;
};

function initial(pageKey) {
  try {
    if (window.__BOOT__ && window.__BOOT_PAGE__ === pageKey) return only(window.__BOOT__);
    const raw = localStorage.getItem(PREFIX + pageKey);
    if (raw) return JSON.parse(raw) || {};
  } catch { /* sem cache: segue vazio */ }
  return {};
}

export function useTabFlags(pageKey) {
  const [flags, setFlags] = useState(() => initial(pageKey));
  useEffect(() => {
    let vivo = true;
    fetch(`${API_BASE_URL}/page_content.php?page=${pageKey}&flags=1`)
      .then(r => (r.ok ? r.json() : {}))
      .then(d => {
        if (!vivo || !d || typeof d !== 'object') return;
        setFlags(d);
        try { localStorage.setItem(PREFIX + pageKey, JSON.stringify(d)); } catch { /* ignora */ }
      })
      .catch(() => {});
    return () => { vivo = false; };
  }, [pageKey]);
  return flags;
}
