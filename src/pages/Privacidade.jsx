import React, { useEffect } from 'react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import DetailHero from '../components/DetailHero';
import { usePageConfig } from '../hooks/usePageConfig';
import { usePageTitle } from '../hooks/usePageTitle';
import { cleanRichHtml, htmlToText } from '../apiConfig';
import { isRestoringScroll } from '../utils/scrollMemory';
import { PRIVACIDADE_DEFAULTS } from '../utils/privacidadeDefaults';

const prose = 'prose prose-lg max-w-none text-gray-600 prose-headings:font-semibold prose-headings:tracking-tight prose-headings:text-sif-dark prose-a:text-sif-green prose-strong:text-inherit prose-li:marker:text-sif-green';

export default function Privacidade() {
  usePageTitle('Termos de Uso e Política de Privacidade');
  const { config } = usePageConfig('privacidade');
  const c = { ...PRIVACIDADE_DEFAULTS, ...config };
  const parts = [
    { id: 'termos-de-uso', title: c.termos_title, html: c.termos_text },
    { id: 'politica-de-privacidade', title: c.privacidade_title, html: c.privacidade_text },
  ].filter(p => htmlToText(p.html || '').trim());

  useEffect(() => {
    if (isRestoringScroll()) return;
    const id = window.location.hash.slice(1);
    const el = id && document.getElementById(id);
    if (el) setTimeout(() => window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 110, behavior: 'smooth' }), 300);
  }, [parts.length]);

  return (
    <div className="sif-page min-h-screen flex flex-col font-sans overflow-x-hidden">
      <Navbar />
      <DetailHero eyebrow="Institucional" title={c.title} summary={c.summary} />
      <main className="flex-grow pt-12 pb-24 md:pt-20 md:pb-32">
        <div className="sif-container px-4 sm:px-6 md:px-10">
          <article className="max-w-3xl mx-auto">
            {c.updated && <p className="text-sm text-gray-400 mb-10">Última atualização: {c.updated}</p>}
            {parts.length === 0 && <p className="text-gray-500">Conteúdo em preparação.</p>}
            {parts.map((p, i) => (
              <section key={p.id} id={p.id} className={`scroll-mt-28 ${i ? 'mt-16 pt-16 border-t border-gray-200' : ''}`}>
                {p.title && <h2 className="text-3xl md:text-4xl font-semibold tracking-tight text-sif-dark mb-8">{p.title}</h2>}
                <div className={prose} dangerouslySetInnerHTML={{ __html: cleanRichHtml(p.html) }} />
              </section>
            ))}
          </article>
        </div>
      </main>
      <Footer />
    </div>
  );
}
