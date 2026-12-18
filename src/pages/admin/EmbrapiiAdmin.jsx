import React, { useEffect, useState } from 'react';
import { EMBRAPII_TEXTS } from '../../utils/pageTextDefaults';
import PageTextsForm from '../../components/admin/PageTextsForm';
import { Loader2, Plus, Info, Layers, FolderKanban, Megaphone, ListOrdered, Type, MapPin, LayoutGrid, PanelBottom } from 'lucide-react';
import { AdminPage, AdminCard, SecondaryButton, ItemActions, moveItem, useDirty, useConfirm, ImageField } from '../../components/admin/kit';
import PageHeaderForm from '../../components/admin/PageHeaderForm';
import ContentSections from '../../components/admin/ContentSections';
import LogosEditor from '../../components/admin/sections/LogosEditor';
import { API_BASE_URL } from '../../apiConfig';
import { savePageConfig, toastError, uploadImageNow } from '../../utils/adminApi';
import { EMBRAPII_DEFAULTS, EMBRAPII_HERO_DEFAULTS } from '../../utils/embrapiiDefaults';
import Field from '../../components/admin/kit/Field'; // campo padrão do painel
import SectionOrderForm from '../../components/admin/SectionOrderForm';
import { PAGE_SECTIONS } from '../../utils/sectionOrder';

const PAGE_KEY = 'embrapii';
const TABS = [
  { id: 'intro',    label: 'Apresentação', icon: Info },
  { id: 'secoes',   label: 'Seções',       icon: Layers },
  { id: 'solucoes', label: 'Soluções e parceiros', icon: LayoutGrid },
  { id: 'projetos', label: 'Projetos',     icon: FolderKanban },
  { id: 'sede',     label: 'Sede da unidade', icon: MapPin },
  { id: 'cta',      label: 'Fale conosco', icon: Megaphone },
  { id: 'rodape',   label: 'Rodapé', icon: PanelBottom },
  { id: 'ordem',    label: 'Ordem das seções', icon: ListOrdered },
  { id: 'textos',   label: 'Textos', icon: Type },
];
const KEYS = Object.keys(EMBRAPII_DEFAULTS);

// Painel › Páginas › Projetos SIF e EMBRAPII (/projetos-sif-embrapii)
export default function EmbrapiiAdmin() {
  const [tab, setTab] = useState('intro');
  const [cfg, setCfg] = useState(EMBRAPII_DEFAULTS);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false); // carregar falhou: Salvar travado
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [savedAt, setSavedAt] = useState(null);
  const { dirty, markClean } = useDirty(cfg, { ready: !loading, settleMs: 1200 });
  const confirm = useConfirm();

  useEffect(() => {
    fetch(`${API_BASE_URL}/page_content.php?page=${PAGE_KEY}`)
      .then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(data => {
        const inc = data && typeof data === 'object' && !Array.isArray(data) ? data : {};
        const next = { ...EMBRAPII_DEFAULTS };
        for (const k of KEYS) if (k in inc) next[k] = inc[k];
        setCfg(next);
      })
      .catch(() => { setLoadError(true); window.showToast?.('Não foi possível carregar os dados desta tela. Recarregue a página antes de salvar (para não apagar o conteúdo).', 'error'); })
      .finally(() => setLoading(false));
  }, []);

  const set = (k, v) => setCfg(p => ({ ...p, [k]: v }));
  const frentes = Array.isArray(cfg.frentes) ? cfg.frentes : [];
  const setFrente = (i, k, v) => setCfg(p => ({ ...p, frentes: (p.frentes || []).map((f, j) => j === i ? { ...f, [k]: v } : f) }));
  // Listas simples de título + texto (Nossas soluções e Como funciona)
  const listOf = (k) => (Array.isArray(cfg[k]) ? cfg[k] : []);
  const setItem = (k, i, f, v) => setCfg(p => ({ ...p, [k]: (p[k] || []).map((it, j) => (j === i ? { ...it, [f]: v } : it)) }));
  const textItems = (k) => listOf(k).map((it, i) => (
    <div key={i} className="flex flex-col md:flex-row md:items-start gap-3 p-3 bg-gray-50 rounded-xl">
      <div className="md:w-1/3"><Field label="Título" value={it.title} onChange={v => setItem(k, i, 'title', v)} /></div>
      <div className="flex-1"><Field label="Texto" type="textarea" rows={3} value={it.text} onChange={v => setItem(k, i, 'text', v)} /></div>
      <ItemActions onMove={d => set(k, moveItem(listOf(k), i, d))} isFirst={i === 0} isLast={i === listOf(k).length - 1}
        onDelete={async () => { if (await confirm({ title: 'Remover item?', message: it.title || '', confirmLabel: 'Remover', danger: true })) set(k, listOf(k).filter((_, j) => j !== i)); }} />
    </div>
  ));
  const destaques = Array.isArray(cfg.destaques) ? cfg.destaques : [];
  const setDestaque = (i, k, v) => setCfg(p => ({ ...p, destaques: (p.destaques || []).map((d, j) => j === i ? { ...d, [k]: v } : d) }));
  // Envia a foto na hora e grava o caminho no campo (k) ou no card (i)
  const sendImage = async (file, apply) => {
    setUploading(true);
    try { const url = await uploadImageNow(file); if (url) apply(url); }
    catch (err) { toastError(err); }
    finally { setUploading(false); }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const toSave = Object.fromEntries(KEYS.map(k => [k, cfg[k]]));
      await savePageConfig(PAGE_KEY, toSave);
      markClean(cfg);
      window.showToast?.('Página EMBRAPII salva.');
      setSavedAt(Date.now());
      setTimeout(() => setSavedAt(null), 3000);
    } catch (err) { toastError(err); }
    finally { setSaving(false); }
  };

  return (
    <AdminPage
      title="EMBRAPII"
      subtitle="Página /projetos-sif-embrapii. O cabeçalho tem botão próprio; o resto é salvo pelo botão do topo."
      save={tab !== 'textos' && tab !== 'ordem' ? { onSave: handleSave, saving, dirty, savedAt, disabled: loading || uploading || loadError } : undefined}
      tabs={TABS} activeTab={tab} onTabChange={setTab}
    >
      <div className={tab === 'intro' ? '' : 'hidden'}><PageHeaderForm pageKey={PAGE_KEY} defaults={EMBRAPII_HERO_DEFAULTS} title="Cabeçalho da página" /></div>
      {/* Sempre montado (só escondido): trocar de aba não perde a ordem não salva */}
      <div className={tab === 'textos' ? '' : 'hidden'}><PageTextsForm pageKey={PAGE_KEY} spec={EMBRAPII_TEXTS} title="Outros textos da página" /></div>
      <div className={tab === 'ordem' ? '' : 'hidden'}><SectionOrderForm pageKey={PAGE_KEY} sections={PAGE_SECTIONS.embrapii} /></div>

      {loading ? (
        <div className="text-center py-10"><Loader2 className="w-6 h-6 animate-spin text-emerald-600 mx-auto" /></div>
      ) : (
        <>
          {tab === 'intro' && (
            <>
              <AdminCard title="Apresentação">
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Field label="Etiqueta" value={cfg.intro_tag} onChange={v => set('intro_tag', v)} />
                    <Field label="Título" value={cfg.intro_title} onChange={v => set('intro_title', v)} />
                  </div>
                  <Field label="Texto (deixe uma linha em branco entre parágrafos; o primeiro aparece em destaque)" type="textarea" rows={6} value={cfg.intro_text} onChange={v => set('intro_text', v)} />
                  <p className="text-xs text-gray-500">O vídeo ao lado do texto é o primeiro bloco de vídeo da aba Seções. Sem vídeo, aparece a foto abaixo.</p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <ImageField label="Foto ao lado da apresentação (sem vídeo)" value={cfg.intro_image} onFile={f => sendImage(f, u => set('intro_image', u))} onRemove={() => set('intro_image', '')} aspect="h-40" />
                    <ImageField label="Foto ao lado dos passos da parceria" value={cfg.parceria_image} onFile={f => sendImage(f, u => set('parceria_image', u))} onRemove={() => set('parceria_image', '')} aspect="h-40" />
                  </div>
                </div>
              </AdminCard>
              <AdminCard title="Áreas de atuação (faixa com foto de fundo que troca sozinha)" actions={<SecondaryButton icon={Plus} onClick={() => set('frentes', [...frentes, { title: '', text: '', topics: '', image: '' }])}>Adicionar card</SecondaryButton>}>
                <div className="space-y-3">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <Field label="Etiqueta" value={cfg.frentes_tag} onChange={v => set('frentes_tag', v)} />
                    <div className="md:col-span-2"><Field label="Texto (aparece quando a área não tem texto próprio)" type="textarea" rows={2} value={cfg.frentes_text} onChange={v => set('frentes_text', v)} /></div>
                  </div>
                  {frentes.length === 0 && <p className="text-sm text-gray-400">Nenhum card — a faixa não aparece no site.</p>}
                  {frentes.map((f, i) => (
                    <div key={i} className="flex flex-col md:flex-row md:items-end gap-3 p-3 bg-gray-50 rounded-xl">
                      <div className="md:w-40 shrink-0"><ImageField value={f.image} onFile={file => sendImage(file, u => setFrente(i, 'image', u))} onRemove={() => setFrente(i, 'image', '')} aspect="h-24" /></div>
                      <div className="md:w-1/3"><Field label="Título" value={f.title} onChange={v => setFrente(i, 'title', v)} /></div>
                      <div className="flex-1 space-y-3">
                        <Field label="Texto" value={f.text} onChange={v => setFrente(i, 'text', v)} />
                        <Field label="Subtópicos (um por linha)" type="textarea" rows={4} value={f.topics} onChange={v => setFrente(i, 'topics', v)} />
                      </div>
                      <ItemActions onMove={d => set('frentes', moveItem(frentes, i, d))} isFirst={i === 0} isLast={i === frentes.length - 1}
                        onDelete={async () => { if (await confirm({ title: 'Remover card?', message: f.title || '', confirmLabel: 'Remover', danger: true })) set('frentes', frentes.filter((_, j) => j !== i)); }} />
                    </div>
                  ))}
                </div>
              </AdminCard>
            </>
          )}

          {tab === 'secoes' && (
            <AdminCard title="Seções da página" subtitle="Blocos de texto, abas, PDFs ou logos — na ordem em que aparecem no site.">
              <ContentSections sections={cfg.sections || []} onChange={s => set('sections', s)} onUploading={setUploading} />
            </AdminCard>
          )}

          {tab === 'projetos' && (
            <AdminCard title="Projetos em destaque" subtitle="Cards com foto e título. O clique abre o resumo e a logo da empresa. Sem nenhum projeto, a seção não aparece."
              actions={<SecondaryButton icon={Plus} onClick={() => set('destaques', [...destaques, { title: '', company: '', text: '', image: '', logo: '' }])}>Adicionar projeto</SecondaryButton>}>
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Field label="Etiqueta" value={cfg.destaques_tag} onChange={v => set('destaques_tag', v)} />
                  <Field label="Título" value={cfg.destaques_title} onChange={v => set('destaques_title', v)} />
                </div>
                {destaques.map((d, i) => (
                  <div key={i} className="p-4 bg-gray-50 rounded-xl space-y-3">
                    <div className="flex flex-col md:flex-row gap-4">
                      <div className="md:w-44 shrink-0 space-y-3">
                        <ImageField label="Foto" value={d.image} onFile={f => sendImage(f, u => setDestaque(i, 'image', u))} onRemove={() => setDestaque(i, 'image', '')} aspect="h-24" />
                        <ImageField label="Logo da empresa" value={d.logo} onFile={f => sendImage(f, u => setDestaque(i, 'logo', u))} onRemove={() => setDestaque(i, 'logo', '')} aspect="h-20" />
                      </div>
                      <div className="flex-1 space-y-3">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          <Field label="Título" value={d.title} onChange={v => setDestaque(i, 'title', v)} />
                          <Field label="Empresa" value={d.company} onChange={v => setDestaque(i, 'company', v)} />
                        </div>
                        <Field label="Resumo (deixe uma linha em branco entre parágrafos)" type="textarea" rows={6} value={d.text} onChange={v => setDestaque(i, 'text', v)} />
                      </div>
                    </div>
                    <ItemActions onMove={dir => set('destaques', moveItem(destaques, i, dir))} isFirst={i === 0} isLast={i === destaques.length - 1}
                      onDelete={async () => { if (await confirm({ title: 'Remover projeto?', message: d.title || '', confirmLabel: 'Remover', danger: true })) set('destaques', destaques.filter((_, j) => j !== i)); }} />
                  </div>
                ))}
              </div>
            </AdminCard>
          )}

          {tab === 'solucoes' && (
            <>
              <AdminCard title="Nossas soluções" subtitle="Tipos de projeto que a unidade faz. Sem nenhum card, a seção não aparece."
                actions={<SecondaryButton icon={Plus} onClick={() => set('solucoes', [...listOf('solucoes'), { title: '', text: '' }])}>Adicionar card</SecondaryButton>}>
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Field label="Etiqueta" value={cfg.solucoes_tag} onChange={v => set('solucoes_tag', v)} />
                    <Field label="Título" value={cfg.solucoes_title} onChange={v => set('solucoes_title', v)} />
                  </div>
                  <Field label="Texto de apoio (opcional)" type="textarea" rows={2} value={cfg.solucoes_text} onChange={v => set('solucoes_text', v)} />
                  {textItems('solucoes')}
                </div>
              </AdminCard>
              <AdminCard title="Como funciona" subtitle="Etapas para fazer um projeto, na ordem. Sem nenhuma etapa, a seção não aparece."
                actions={<SecondaryButton icon={Plus} onClick={() => set('passos', [...listOf('passos'), { title: '', text: '' }])}>Adicionar etapa</SecondaryButton>}>
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Field label="Etiqueta" value={cfg.passos_tag} onChange={v => set('passos_tag', v)} />
                    <Field label="Título" value={cfg.passos_title} onChange={v => set('passos_title', v)} />
                  </div>
                  {textItems('passos')}
                </div>
              </AdminCard>
              <AdminCard title="Nossos parceiros" subtitle="Logos das empresas que já fizeram projetos. Com 6 logos ou mais, elas passam sozinhas.">
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Field label="Etiqueta" value={cfg.parceiros_tag} onChange={v => set('parceiros_tag', v)} />
                    <Field label="Título" value={cfg.parceiros_title} onChange={v => set('parceiros_title', v)} />
                  </div>
                  <LogosEditor images={listOf('parceiros')} onChange={l => set('parceiros', l)} />
                </div>
              </AdminCard>
            </>
          )}

          {tab === 'sede' && (
            <AdminCard title="Sede da unidade" subtitle="Histórico, endereço, contato e redes sociais da unidade. O que ficar vazio não aparece.">
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Field label="Etiqueta" value={cfg.sede_tag} onChange={v => set('sede_tag', v)} />
                  <Field label="Título" value={cfg.sede_title} onChange={v => set('sede_title', v)} />
                </div>
                <Field label="Histórico (deixe uma linha em branco entre parágrafos)" type="textarea" rows={5} value={cfg.sede_text} onChange={v => set('sede_text', v)} />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Field label="Endereço" type="textarea" rows={4} value={cfg.sede_address} onChange={v => set('sede_address', v)} />
                  <ImageField label="Foto" value={cfg.sede_image} onFile={f => sendImage(f, u => set('sede_image', u))} onRemove={() => set('sede_image', '')} aspect="h-32" />
                  <Field label="Telefone" value={cfg.sede_phone} onChange={v => set('sede_phone', v)} />
                  <Field label="E-mail" value={cfg.sede_email} onChange={v => set('sede_email', v)} />
                  <Field label="Instagram (link)" value={cfg.sede_instagram} onChange={v => set('sede_instagram', v)} />
                  <Field label="LinkedIn (link)" value={cfg.sede_linkedin} onChange={v => set('sede_linkedin', v)} />
                  <Field label="Facebook (link)" value={cfg.sede_facebook} onChange={v => set('sede_facebook', v)} />
                  <Field label="YouTube (link)" value={cfg.sede_youtube} onChange={v => set('sede_youtube', v)} />
                </div>
              </div>
            </AdminCard>
          )}

          {tab === 'rodape' && (
            <AdminCard title="Rodapé da unidade" subtitle="Rodapé próprio desta página, separado do da SIF. Endereço, telefone, e-mail e redes em branco usam os da Sede da unidade. Os atalhos de “Nesta página” entram sozinhos.">
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <ImageField label="Logo clara (sobre o azul). Vazio usa a logo branca da unidade" value={cfg.rodape_logo} onFile={f => sendImage(f, u => set('rodape_logo', u))} onRemove={() => set('rodape_logo', '')} aspect="h-32" />
                  <Field label="Texto curto sobre a unidade" type="textarea" rows={5} value={cfg.rodape_text} onChange={v => set('rodape_text', v)} />
                  <Field label="Endereço" type="textarea" rows={4} value={cfg.rodape_address} onChange={v => set('rodape_address', v)} />
                  <Field label="Horário de atendimento" type="textarea" rows={4} value={cfg.rodape_hours} onChange={v => set('rodape_hours', v)} />
                  <Field label="Telefone" value={cfg.rodape_phone} onChange={v => set('rodape_phone', v)} />
                  <Field label="E-mail" value={cfg.rodape_email} onChange={v => set('rodape_email', v)} />
                  <Field label="Instagram (link)" value={cfg.rodape_instagram} onChange={v => set('rodape_instagram', v)} />
                  <Field label="LinkedIn (link)" value={cfg.rodape_linkedin} onChange={v => set('rodape_linkedin', v)} />
                  <Field label="Facebook (link)" value={cfg.rodape_facebook} onChange={v => set('rodape_facebook', v)} />
                  <Field label="YouTube (link)" value={cfg.rodape_youtube} onChange={v => set('rodape_youtube', v)} />
                </div>
                <Field label="Nome na linha de direitos (© ano ...)" value={cfg.rodape_copyright} onChange={v => set('rodape_copyright', v)} />
              </div>
            </AdminCard>
          )}

          {tab === 'projetos' && (
            <AdminCard title="Projetos em andamento">
              <div className="space-y-4">
                <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
                  <input type="checkbox" className="w-4 h-4 accent-[#007a3d]" checked={cfg.projects_enabled !== false} onChange={e => set('projects_enabled', e.target.checked)} />
                  Mostrar os projetos em andamento (vêm do cadastro em Projetos P&amp;D)
                </label>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <Field label="Etiqueta" value={cfg.projects_tag} onChange={v => set('projects_tag', v)} />
                  <Field label="Título" value={cfg.projects_title} onChange={v => set('projects_title', v)} />
                  <Field label="Quantos mostrar" value={String(cfg.projects_limit ?? 6)} onChange={v => set('projects_limit', v.replace(/\D/g, '').slice(0, 2))} />
                </div>
              </div>
            </AdminCard>
          )}

          {tab === 'cta' && (
            <AdminCard title="Fale conosco (texto ao lado do formulário)" subtitle="Fica no fim da página, abaixo de Realização e apoio. As mensagens chegam em Mensagens EMBRAPII.">
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <Field label="Etiqueta" value={cfg.cta_tag} onChange={v => set('cta_tag', v)} />
                  <div className="md:col-span-2"><Field label="Título" value={cfg.cta_title} onChange={v => set('cta_title', v)} /></div>
                </div>
                <Field label="Texto" type="textarea" rows={3} value={cfg.cta_text} onChange={v => set('cta_text', v)} />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Field label="Frase de apoio (abaixo do texto)" value={cfg.form_note} onChange={v => set('form_note', v)} />
                  <Field label="Texto do botão de enviar" value={cfg.form_button} onChange={v => set('form_button', v)} />
                </div>
              </div>
            </AdminCard>
          )}
        </>
      )}
    </AdminPage>
  );
}

