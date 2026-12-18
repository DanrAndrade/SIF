import React, { useState, useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import { AdminPage, AdminCard, SaveButton, SaveStatus, useDirty } from '../../components/admin/kit';
import Field from '../../components/admin/kit/Field';
import QuillEditor from '../../components/admin/QuillEditor';
import { API_BASE_URL } from '../../apiConfig';
import { savePageConfig, toastError } from '../../utils/adminApi';
import { PRIVACIDADE_DEFAULTS } from '../../utils/privacidadeDefaults';

const PAGE_KEY = 'privacidade';

export default function PrivacidadeAdmin() {
  const [cfg, setCfg] = useState(PRIVACIDADE_DEFAULTS);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState(null);
  const { dirty, markClean } = useDirty(cfg, { ready: !loading });

  useEffect(() => {
    fetch(`${API_BASE_URL}/page_content.php?page=${PAGE_KEY}`)
      .then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(data => {
        const next = { ...PRIVACIDADE_DEFAULTS };
        if (data && typeof data === 'object' && !Array.isArray(data)) for (const [k, v] of Object.entries(data)) if (k in next) next[k] = v;
        setCfg(next);
      })
      .catch(() => { setLoadError(true); window.showToast?.('Não foi possível carregar os dados desta tela. Recarregue a página antes de salvar (para não apagar o conteúdo).', 'error'); })
      .finally(() => setLoading(false));
  }, []);

  const set = (k, v) => setCfg(p => ({ ...p, [k]: v }));

  const save = async () => {
    setSaving(true);
    try {
      await savePageConfig(PAGE_KEY, cfg);
      markClean(cfg);
      window.showToast?.('Página salva.');
      setSavedAt(Date.now());
      setTimeout(() => setSavedAt(null), 3000);
    } catch (err) { toastError(err); } finally { setSaving(false); }
  };

  const actions = <><SaveStatus dirty={dirty} savedAt={savedAt} /><SaveButton onSave={save} saving={saving} disabled={loading || loadError} label="Salvar alterações" /></>;

  return (
    <AdminPage title="Termos e privacidade" subtitle="Página /privacidade, com os termos de uso e a política de privacidade do site. Um texto vazio não aparece no site." actions={actions}>
      {loading ? <div className="text-center py-10"><Loader2 className="w-6 h-6 animate-spin text-emerald-600 mx-auto" /></div> : (<>
        <AdminCard title="Topo da página">
          <div className="space-y-4">
            <Field label="Título" value={cfg.title} onChange={v => set('title', v)} />
            <Field label="Texto de apoio" type="textarea" rows={2} value={cfg.summary} onChange={v => set('summary', v)} />
            <Field label="Última atualização (ex.: 15 de dezembro de 2026)" value={cfg.updated} onChange={v => set('updated', v)} />
          </div>
        </AdminCard>
        <AdminCard title="Termos de uso">
          <div className="space-y-4">
            <Field label="Título" value={cfg.termos_title} onChange={v => set('termos_title', v)} />
            <QuillEditor value={cfg.termos_text} onChange={v => set('termos_text', v)} height="h-[480px]" />
          </div>
        </AdminCard>
        <AdminCard title="Política de privacidade">
          <div className="space-y-4">
            <Field label="Título" value={cfg.privacidade_title} onChange={v => set('privacidade_title', v)} />
            <QuillEditor value={cfg.privacidade_text} onChange={v => set('privacidade_text', v)} height="h-[480px]" />
          </div>
        </AdminCard>
      </>)}
    </AdminPage>
  );
}
