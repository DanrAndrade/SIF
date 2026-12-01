import React, { useState, useEffect } from 'react';
import LoadError from '../components/ui/LoadError';
import { buttonClass, BtnArrow } from '../components/ui/Button';
import { usePageTitle } from '../hooks/usePageTitle';
import { STATUS_DOT } from '../utils/helpers';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import EditablePageHero from '../components/EditablePageHero';
import { EVENTOS_TEXTS, withTexts } from '../utils/pageTextDefaults';
import { usePageConfig } from '../hooks/usePageConfig';
import { Calendar, MapPin, ArrowRight, Clock, Sparkles } from 'lucide-react';
import { API_BASE_URL, getImageUrl, cardImageOf } from '../apiConfig';
import { useEincolActive } from '../hooks/useEincolActive';

const HERO_DEFAULTS = {
  hero_image: '',
  hero_badge: 'Networking & Negócios',
  hero_title_line1: 'Nossos',
  hero_title_highlight: 'Eventos',
  hero_subtitle: 'Conectando lideranças e transformando o conhecimento em prática nos maiores fóruns florestais.',
  hero_scroll_label: 'Ver Agenda',
};


// Determina se evento está ativo: respeita status manual, usa event_date como fallback
const isEventoAtivo = (ev) => {
  // Se status for "Concluído" explicitamente, sempre concluído
  if (ev.status === 'Concluído') return false;
  // Se status for "Em Andamento" explicitamente, sempre em andamento
  if (ev.status === 'Em Andamento') return true;
  // Se status for "Automático" ou vazio, usa event_date
  if (!ev.status || ev.status === 'Automático (por data)') {
    if (!ev.event_date) return true;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const d = new Date(ev.event_date + 'T12:00:00');
    return !isNaN(d) && d >= today;
  }
  return true;
};

// event_date vem como AAAA-MM-DD, então comparar o texto já ordena por data
const porData = (sentido) => (a, b) => {
  if (!a.event_date || !b.event_date) return (a.event_date ? -1 : 0) + (b.event_date ? 1 : 0);
  return sentido * a.event_date.localeCompare(b.event_date);
};

// Formato amigável: "20 Out 2026"
function formatEventDate(ev) {
  if (ev.event_date) {
    const d = new Date(ev.event_date + 'T12:00:00');
    if (!isNaN(d)) return d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });
  }
  return ev.date || '';
}

function EventoCard({ ev, faded = false, badgeOpen = 'Inscrições Abertas', badgeDone = 'Concluído' }) {
  return (
    <Link
      to={`/eventos/${ev.slug}`}
      className={`bg-white rounded-panel overflow-hidden shadow-sm border border-gray-100 hover:shadow-xl hover:-translate-y-2 transition-all duration-500 group flex flex-col block ${faded ? 'opacity-80 hover:opacity-100' : ''}`}
    >
      {cardImageOf(ev) && (
        <div className="h-48 overflow-hidden bg-gray-100">
          <img
            src={getImageUrl(cardImageOf(ev), 800)}
            alt={ev.title}
            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
            loading="lazy"
          />
        </div>
      )}
      <div className="p-8 flex flex-col flex-grow">
        <div className="flex flex-wrap items-center gap-3 mb-5">
          {ev.location && (
            <span className="flex items-center gap-1.5 text-[9px] font-black uppercase tracking-widest text-gray-500">
              <MapPin size={10} /> {ev.location}
            </span>
          )}
          {ev.status && ev.status !== 'Automático (por data)' && (
            <span className="flex items-center gap-1.5 text-[9px] font-black uppercase tracking-widest text-gray-500">
              <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${STATUS_DOT[ev.status] || 'bg-gray-400'}`}></span>
              {ev.status}
            </span>
          )}
        </div>

        <h3 className="text-xl font-semibold font-heading text-[#1f2937] mb-4 leading-tight group-hover:text-[#007a3d] transition-colors flex-grow">
          {ev.title}
        </h3>

        {formatEventDate(ev) && (
          <div className="flex items-center gap-2 mb-4 text-[10px] font-black uppercase tracking-widest text-gray-400">
            <Calendar size={12} />
            {formatEventDate(ev)}
            {ev.time && <span className="text-gray-300">• {ev.time}</span>}
          </div>
        )}

        <div className="flex items-center justify-between pt-5 border-t border-gray-50 mt-auto">
          <span className="text-[10px] font-black uppercase text-gray-400 tracking-widest">{faded ? badgeDone : badgeOpen}</span>
          <span className="flex items-center gap-1 text-[#007a3d] text-[10px] font-black uppercase tracking-wider group-hover:text-[#007a3d] transition-all">
            Ver Detalhes <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
          </span>
        </div>
      </div>
    </Link>
  );
}

const PAGINA = 9;

function VerMais({ total, shown, onMore }) {
  if (total <= shown) return null;
  return (
    <div className="mt-12 flex flex-col items-center gap-3">
      <p className="text-xs font-bold uppercase tracking-widest text-gray-400">Mostrando {shown} de {total}</p>
      <button type="button" onClick={onMore} className={buttonClass('primary', 'md')}>
        <span className="py-2">Ver mais eventos</span>
        <BtnArrow variant="primary" size="md" />
      </button>
    </div>
  );
}

function SectionTitle({ title, accent }) {
  return (
    <div className="mb-16 border-b border-gray-100 pb-10">
      <h2 className="sif-title sif-h2 text-[#1f2937] tracking-tighter">
        {title} <span className="text-[#007a3d]">{accent}</span>
      </h2>
    </div>
  );
}

export default function Eventos() {
  // Textos do card do EINCOL (Painel › Eventos › Textos da página)
  const { config: evCfg } = usePageConfig('eventos');
  const et = withTexts(EVENTOS_TEXTS, evCfg);
  const [loadError, setLoadError] = useState(false);
  usePageTitle('Eventos'); // título da aba do navegador / Google
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const eincolActive = useEincolActive();

  useEffect(() => { fetchEvents(); }, []);

  const fetchEvents = async () => {
    try {
      setLoadError(false);
      const res = await fetch(`${API_BASE_URL}/eventos.php`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setEvents(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Erro ao carregar eventos:', err);
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  };

  // Separa por status/data (automático)
  // Ordem pela data do evento: próximos do mais perto ao mais distante;
  // concluídos do mais recente ao mais antigo. Sem data fica no fim.
  const todosAtivos     = events.filter(isEventoAtivo).sort(porData(1));
  const todosConcluidos = events.filter(ev => !isEventoAtivo(ev)).sort(porData(-1));
  // A página não cresce sem limite: mostra os primeiros e o resto abre em "Ver mais"
  const [verAtivos, setVerAtivos] = useState(PAGINA);
  const [verConcluidos, setVerConcluidos] = useState(PAGINA);
  const ativos = todosAtivos.slice(0, verAtivos);
  const concluidos = todosConcluidos.slice(0, verConcluidos);

  return (
    <div className="sif-page min-h-screen flex flex-col font-sans overflow-x-hidden selection:bg-[#007a3d] selection:text-white">
      <Navbar />

      <EditablePageHero pageKey="eventos" defaults={HERO_DEFAULTS} scrollTargetId="eventos-content" />

      <main id="eventos-content" className="flex-grow">

        {/* ── CARD DESTAQUE EINCOL (some quando desativado no admin) ── */}
        {eincolActive && (
          <section className="pt-14 md:pt-24 pb-8 md:pb-12 bg-transparent scroll-mt-24">
            <div className="container mx-auto px-6 max-w-4xl">
              <Link
                to="/eincol"
                className="group block relative overflow-hidden rounded-panel bg-gradient-to-br from-[#0f1f11] via-[#1a3d20] to-[#007a3d] p-10 md:p-14 shadow-xl hover:shadow-2xl hover:-translate-y-1 transition-all duration-500"
              >
                <div className="absolute top-0 right-0 w-72 h-72 bg-[#7FBA00]/20 rounded-full blur-[80px] translate-x-1/3 -translate-y-1/3 pointer-events-none" />
                <div className="absolute bottom-0 left-0 w-56 h-56 bg-[#007a3d]/40 rounded-full blur-[80px] -translate-x-1/3 translate-y-1/3 pointer-events-none" />

                <div className="relative flex flex-col md:flex-row items-center justify-between gap-8">
                  <div className="flex-1 text-center md:text-left">
                    {et.eincol_card_tag && <span className="block text-xs font-bold uppercase tracking-[0.25em] text-sif-lime mb-4">{et.eincol_card_tag}</span>}
                    <h2 className="sif-title sif-h2 text-white tracking-tighter leading-[0.95] mb-3">{et.eincol_card_title}</h2>
                    {et.eincol_card_text && <p className="text-sm md:text-base text-white/80 leading-relaxed max-w-xl font-medium">{et.eincol_card_text}</p>}
                  </div>
                  <div className={`${buttonClass('light', 'lg')} flex-shrink-0`}>
                    <span className="py-2">{et.eincol_card_btn || 'Acessar página'}</span>
                    <BtnArrow variant="light" size="lg" />
                  </div>
                </div>
              </Link>
            </div>
          </section>
        )}

        {/* ── EVENTOS EM ANDAMENTO / PRÓXIMOS ── */}
        <section className={`${eincolActive ? 'pt-8 md:pt-12 pb-14 md:pb-24' : 'py-14 md:py-24'} bg-transparent scroll-mt-24`}>
          <div className="container mx-auto px-6 max-w-7xl">
            <SectionTitle title={et.list_open_title} accent={et.list_open_accent} />

            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {Array(6).fill(0).map((_, i) => (
                  <div key={i} className="bg-white h-80 rounded-panel animate-pulse" />
                ))}
              </div>
            ) : loadError ? (
              <LoadError onRetry={() => { setLoading(true); fetchEvents(); }} />
            ) : ativos.length === 0 ? (
              <div className="py-16 text-center text-gray-400 font-bold uppercase tracking-widest italic">
                Nenhum evento agendado no momento.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {ativos.map(ev => <EventoCard key={ev.id} ev={ev} badgeOpen={et.badge_open} badgeDone={et.badge_done} />)}
              </div>
            )}
            <VerMais total={todosAtivos.length} shown={ativos.length} onMore={() => setVerAtivos(n => n + PAGINA)} />

          </div>
        </section>

        {/* ── EVENTOS CONCLUÍDOS ── */}
        {!loading && concluidos.length > 0 && (
          <section className="py-14 md:py-24 pb-16 md:pb-32">
            <div className="container mx-auto px-6 max-w-7xl">
              <SectionTitle title={et.list_done_title} accent={et.list_done_accent} />
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {concluidos.map(ev => <EventoCard key={ev.id} ev={ev} faded badgeOpen={et.badge_open} badgeDone={et.badge_done} />)}
              </div>
              <VerMais total={todosConcluidos.length} shown={concluidos.length} onMore={() => setVerConcluidos(n => n + PAGINA)} />
            </div>
          </section>
        )}
      </main>

      <Footer />
    </div>
  );
}
