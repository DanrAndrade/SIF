import { useState, useEffect } from 'react';
import { API_BASE_URL } from '../apiConfig';

// Interruptores "esconder aba" de uma página (ex.: produtos_hidden...). O menu só precisa
// disso; baixar a página inteira em todo acesso pesava ~50 KB.
const PREFIX = 'pcflags_';
const only = (o) => Object.fromEntries(Object.entries(o || {}).filter(([k]) => k.endsWith('_hidden')));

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
