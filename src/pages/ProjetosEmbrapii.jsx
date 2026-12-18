import React, { useEffect, useState } from 'react';
import { EMBRAPII_TEXTS, withTexts } from '../utils/pageTextDefaults';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import EmbrapiiFooter from '../components/embrapii/EmbrapiiFooter';
import EditablePageHero from '../components/EditablePageHero';
import ContentSectionsRenderer from '../components/ContentSectionsRenderer';
import { visibleSections, isSectionEmpty } from '../components/sections/sectionTypes';
import { EmbIntro, EmbAreas, EmbSteps, EmbTextDoc, EmbTeam, EmbNumbers, EmbHighlights, EmbSolutions, EmbProcess, EmbPartners, EmbSede, hasSede, EmbCommittee, EmbLogos, EmbContact, matchBios } from '../components/embrapii/EmbrapiiBlocks';
import { usePageTitle } from '../hooks/usePageTitle';
import { usePageConfig } from '../hooks/usePageConfig';
import { pageSectionOrder } from '../utils/sectionOrder';
import { API_BASE_URL, getImageUrl, heroW, cardImageOf } from '../apiConfig';
import { getEffectiveProjectStatus } from '../utils/helpers';
import { EMBRAPII_DEFAULTS, EMBRAPII_HERO_DEFAULTS } from '../utils/embrapiiDefaults';
import { buttonClass, BtnArrow } from '../components/ui/Button';
import PageNav, { scrollToSection } from '../components/detail/PageNav';

const namedPeople = (sec) => (sec?.items || []).filter(p => p && p.name);

// Junta os blocos do painel em "cenas" com desenho próprio desta página:
//   cards                             → passos da parceria (lista ao lado da foto)
//   vídeo                             → vai para a apresentação (ao lado do texto)
//   texto + arquivos (sem título)     → texto com o documento em destaque
//   pessoas (com título)              → grade da equipe
//   texto + pessoas (sem título) [+ abas com os nomes] → comitê com minibios
//   números                           → faixa própria abaixo da apresentação
//   logos                             → grade de logos sobre fundo branco (fim da página)
// Qualquer outro bloco usa o desenho padrão (ContentSectionsRenderer).
function buildScenes(sections) {
  const list = visibleSections(sections).filter(s => !isSectionEmpty(s));
  const scenes = [];
  for (let i = 0; i < list.length; i++) {
    const s = list[i];
    const next = list[i + 1];
    const after = list[i + 2];
    if (s.type === 'editor' && next?.type === 'pdfs' && !next.title) {
      scenes.push({ kind: 'textdoc', sec: s, docs: next }); i += 1; continue;
    }
    if (s.type === 'editor' && next?.type === 'people' && !next.title) {
      const bios = after?.type === 'tabs' && matchBios(namedPeople(next), after.tabs).size > 0 ? after : null;
      scenes.push({ kind: 'committee', intro: s, people: next, bios }); i += bios ? 2 : 1; continue;
    }
    if (s.type === 'people' && next?.type === 'tabs' && matchBios(namedPeople(s), next.tabs).size > 0) {
      scenes.push({ kind: 'committee', people: s, bios: next }); i += 1; continue;
    }
    if (s.type === 'cards') { scenes.push({ kind: 'steps', sec: s }); continue; }
    if (s.type === 'people') { scenes.push({ kind: 'team', sec: s }); continue; }
    if (s.type === 'stats') { scenes.push({ kind: 'stats', sec: s }); continue; }
    if (s.type === 'logos') { scenes.push({ kind: 'logos', sec: s }); continue; }
    scenes.push({ kind: 'default', sec: s });
  }
  return scenes;
}

// Nome curto do bloco no menu "Nesta página": o título; se for longo, a etiqueta
const navTitle = (title, tag) => {
  const t = String(title || '').trim();
  const e = String(tag || '').trim();
  return t && t.length <= 24 ? t : (e || t);
};
const sceneNav = (s) => {
  const sec = s.sec || s.intro || s.people;
  return { id: `secao-${sec.id}`, title: navTitle(sec.title, sec.eyebrow), ok: !!sec.title };
};

// Página "EMBRAPII" — editável em Painel › Páginas.
export default function ProjetosEmbrapii() {
  usePageTitle('EMBRAPII');
  const { config } = usePageConfig('embrapii');
  const c = { ...EMBRAPII_DEFAULTS, ...config };
  const tx = withTexts(EMBRAPII_TEXTS, config); // Painel › Projetos SIF e EMBRAPII › Textos da página
  const frentes = Array.isArray(c.frentes) ? c.frentes.filter(f => f && f.title) : [];
  const sections = Array.isArray(c.sections) ? c.sections : [];
  const [projetos, setProjetos] = useState([]);
  const [activeId, setActiveId] = useState('');

  useEffect(() => {
    if (c.projects_enabled === false) return;
    fetch(`${API_BASE_URL}/projetos.php`)
      .then(r => r.json())
      .then(d => setProjetos((Array.isArray(d) ? d : []).filter(p => getEffectiveProjectStatus(p) !== 'Concluído')))
      .catch(() => setProjetos([]));
  }, [c.projects_enabled]);

  const shownProjects = projetos.slice(0, Number(c.projects_limit) || 6);
  const bandPhoto = [c.band_photo, c.hero_image, c.intro_image].filter(Boolean).map(p => getImageUrl(p, heroW(1600)));
  // O primeiro vídeo fica na apresentação, ao lado do texto (como na página de referência)
  const video = visibleSections(sections).find(s => s.type === 'video' && !isSectionEmpty(s));
  // Lado verde do formulário: mesma foto do painel da página de Contato
  const contactPhoto = getImageUrl('https://images.unsplash.com/photo-1639051119236-475ab61f5bc3?q=80&w=1600&auto=format&fit=crop', 1200);
  const scenes = buildScenes(sections.filter(s => !video || s.id !== video.id));
  // Logos no fim; o "Fale conosco" (formulário) vem logo abaixo deles
  const logoScenes = scenes.filter(s => s.kind === 'logos');
  const statScenes = scenes.filter(s => s.kind === 'stats');
  const bodyScenes = scenes.filter(s => s.kind !== 'logos' && s.kind !== 'stats');
  const comTitulo = (l) => (Array.isArray(l) ? l : []).filter(i => i && String(i.title || '').trim());
  const solucoes = comTitulo(c.solucoes);
  const passos = comTitulo(c.passos);
  const parceiros = (Array.isArray(c.parceiros) ? c.parceiros : []).filter(i => (typeof i === 'string' ? i : i?.url));
  const destaques = (Array.isArray(c.destaques) ? c.destaques : []).filter(p => p && p.title);

  const renderScene = (s, i) => {
    switch (s.kind) {
      case 'steps': return <EmbSteps key={s.sec.id} sec={s.sec} photo={c.parceria_image} />;
      case 'textdoc': return <EmbTextDoc key={s.sec.id} sec={s.sec} docs={s.docs} />;
      case 'team': return <EmbTeam key={s.sec.id} sec={s.sec} />;
      case 'committee': return <EmbCommittee key={(s.intro || s.people).id} intro={s.intro} people={s.people} bios={s.bios} photo={bandPhoto} labels={tx} />;
      case 'stats': return <EmbNumbers key={s.sec.id} sec={s.sec} />;
      case 'logos': return <EmbLogos key={s.sec.id} sec={s.sec} />;
      default: return <ContentSectionsRenderer key={s.sec.id || i} sections={[s.sec]} layout="page" bgPhoto={bandPhoto} />;
    }
  };

  // Seções fixas da página, na ordem de Painel › EMBRAPII › Ordem das seções
  // (a chave é a mesma salva em section_order). Topo e rodapé não se movem.
  // Os blocos da aba Seções andam juntos, como um conjunto, na ordem da aba.
  const order = pageSectionOrder('embrapii', c);
  const blocks = {
    intro: <EmbIntro c={c} video={video} />,
    stats: statScenes.length > 0 ? statScenes.map(renderScene) : null,
    areas: frentes.length === 0 ? null : <EmbAreas c={c} frentes={frentes} />,
    sections: bodyScenes.length > 0 ? bodyScenes.map(renderScene) : null,

    solucoes: solucoes.length > 0 ? <EmbSolutions c={c} items={solucoes} /> : null,
    passos: passos.length > 0 ? <EmbProcess c={c} items={passos} /> : null,
    parceiros: parceiros.length > 0 ? <EmbPartners c={c} images={parceiros} /> : null,
    destaques: destaques.length > 0 ? <EmbHighlights c={c} items={destaques} /> : null,
    sede: hasSede(c) ? <EmbSede c={c} /> : null,

    // PROJETOS EM ANDAMENTO (vêm do cadastro de Projetos)
    projects: (
      c.projects_enabled !== false && shownProjects.length > 0 ? (
        <section id="embrapii-projetos" className="py-12 md:py-28 scroll-mt-28">
          <div className="container mx-auto px-6 max-w-7xl">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
              <div>
                {c.projects_tag && <span className="sif-eyebrow mb-3">{c.projects_tag}</span>}
                {c.projects_title && <h2 className="sif-title sif-h2 text-[#1f2937]">{c.projects_title}</h2>}
              </div>
              <Link to="/projetos" className={`shrink-0 self-start md:self-auto ${buttonClass('outline', 'sm')}`}>
                <span className="py-2">{tx.projects_all_btn}</span>
                <BtnArrow variant="outline" size="sm" />
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {shownProjects.map(p => (
                <Link key={p.id} to={`/projetos/${p.slug}`} className="group bg-white rounded-card overflow-hidden shadow-card hover:shadow-card-hover hover:-translate-y-1 transition-all duration-500 flex flex-col">
                  {cardImageOf(p) && (
                    <div className="h-44 overflow-hidden bg-gray-100">
                      <img src={getImageUrl(cardImageOf(p), 800)} alt={p.title} loading="lazy" className="w-full h-full object-cover" />
                    </div>
                  )}
                  <div className="p-7 flex-grow flex flex-col">
                    {p.tag && <span className="text-[9px] font-black uppercase tracking-widest text-gray-400 mb-3">{p.tag}</span>}
                    <h3 className="text-lg font-semibold text-[#1f2937] group-hover:text-sif-green transition-colors leading-snug">{p.title}</h3>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      ) : null
    ),

    logos: logoScenes.length > 0 ? logoScenes.map(renderScene) : null,

    // FALE CONOSCO: texto + formulário próprio (mensagens em Painel › Mensagens EMBRAPII)
    contact: (c.cta_title || c.cta_text) ? <EmbContact c={c} photo={contactPhoto} labels={tx} /> : null,
  };

  // Menu "Nesta página": só o que aparece, na mesma ordem da página
  const navByBlock = {
    intro: [{ id: 'embrapii-intro', title: 'A unidade', ok: true }],
    areas: [{ id: 'embrapii-areas', title: navTitle('', c.frentes_tag) || 'Áreas de atuação', ok: frentes.length > 0 }],
    stats: statScenes.map(sceneNav),
    solucoes: [{ id: 'embrapii-solucoes', title: navTitle(c.solucoes_title, c.solucoes_tag), ok: solucoes.length > 0 }],
    passos: [{ id: 'embrapii-como-funciona', title: navTitle(c.passos_title, c.passos_tag), ok: passos.length > 0 }],
    parceiros: [{ id: 'embrapii-parceiros', title: navTitle(c.parceiros_title, c.parceiros_tag), ok: parceiros.length > 0 }],
    destaques: [{ id: 'embrapii-destaques', title: navTitle(c.destaques_title, c.destaques_tag), ok: destaques.length > 0 }],
    sede: [{ id: 'embrapii-sede', title: navTitle(c.sede_title, c.sede_tag), ok: hasSede(c) }],
    sections: bodyScenes.map(sceneNav),
    projects: [{ id: 'embrapii-projetos', title: navTitle(c.projects_title, c.projects_tag), ok: c.projects_enabled !== false && shownProjects.length > 0 }],
    logos: logoScenes.map(sceneNav),
    contact: [{ id: 'fale-conosco', title: 'Fale conosco', ok: !!(c.cta_title || c.cta_text) }],
  };
  const navItems = order.flatMap(k => navByBlock[k] || []).filter(n => n.ok && n.title);
  const navKey = navItems.map(n => n.id).join('|');

  useEffect(() => {
    if (!navKey || typeof IntersectionObserver === 'undefined') return undefined;
    const ids = navKey.split('|');
    const inView = new Set(); // na passagem de uma seção para outra as duas aparecem: vale a de baixo
    const io = new IntersectionObserver((entries) => {
      entries.forEach(e => (e.isIntersecting ? inView.add(e.target.id) : inView.delete(e.target.id)));
      const current = ids.filter(id => inView.has(id)).pop();
      if (current) setActiveId(current);
    }, { rootMargin: '-30% 0px -60% 0px' });
    ids.map(id => document.getElementById(id)).filter(Boolean).forEach(el => io.observe(el));
    return () => io.disconnect();
  }, [navKey]);

  return (
    <div className="sif-page min-h-screen flex flex-col font-sans overflow-x-clip selection:bg-[#1268b3] selection:text-white">
      <Navbar />
      {/* Azul fixo só nesta página; o menu é o do site e o rodapé é o da unidade */}
      <div className="theme-azul flex-grow flex flex-col">
      <EditablePageHero pageKey="embrapii" defaults={EMBRAPII_HERO_DEFAULTS} scrollTargetId="embrapii-intro" />

      {navItems.length > 1 && (
        <div className="sif-subnav sticky z-30 mt-6">
          <div className="max-w-7xl mx-auto px-6">
            <PageNav items={navItems} activeId={activeId} onSelect={scrollToSection} />
          </div>
        </div>
      )}

      <main className="flex-grow">
        {order.map((k) => <React.Fragment key={k}>{blocks[k]}</React.Fragment>)}
      </main>
      </div>

      <EmbrapiiFooter c={c} nav={navItems} onNav={scrollToSection} />
    </div>
  );
}
