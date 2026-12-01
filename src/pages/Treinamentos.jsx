import React, { useState, useEffect } from 'react';
import LoadError from '../components/ui/LoadError';
import { usePageTitle } from '../hooks/usePageTitle';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import EditablePageHero from '../components/EditablePageHero';
import { TREINAMENTOS_TEXTS, withTexts } from '../utils/pageTextDefaults';
import { usePageConfig } from '../hooks/usePageConfig';
import { Calendar, MapPin, ArrowRight, BookOpen, Clock, Award, X, MessageSquare, Play, ChevronDown } from 'lucide-react';
import Button from '../components/ui/Button';
import { API_BASE_URL, getImageUrl, cardImageOf } from '../apiConfig';

const HERO_DEFAULTS = {
  hero_image: '',
  hero_badge: 'Educação Executiva & Técnica',
  hero_title_line1: 'Nossos',
  hero_title_highlight: 'Treinamentos',
  hero_subtitle: 'Capacitação técnica de alto nível para os desafios contínuos do setor florestal brasileiro.',
  hero_scroll_label: 'Explorar Cursos',
};

export default function Treinamentos() {
  // Textos da chamada final (Painel › Treinamentos › Textos da página)
  const { config: pageCfg } = usePageConfig('treinamentos');
  const t = withTexts(TREINAMENTOS_TEXTS, pageCfg);
  const [loadError, setLoadError] = useState(false);
  usePageTitle('Treinamentos'); // título da aba do navegador / Google
  const [trainings, setTrainings] = useState([]);
  const [segments, setSegments] = useState(['Todos']);
  const [selectedSegment, setSelectedSegment] = useState('Todos');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTrainings();
  }, []);

  const fetchTrainings = async () => {
    try {
      setLoadError(false);
      const res = await fetch(`${API_BASE_URL}/treinamentos.php`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const list = Array.isArray(data) ? data : [];
      setTrainings(list);
      
      // Gerar lista de segmentos únicos
      const uniqueSegments = ['Todos', ...new Set(list.map(t => t.segment).filter(Boolean))];
      setSegments(uniqueSegments);
    } catch (err) {
      console.error("Erro ao carregar treinamentos:", err);
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  };

  const filteredTrainings = selectedSegment === 'Todos' 
    ? trainings 
    : trainings.filter(t => t.segment === selectedSegment);

  return (
    <div className="sif-page min-h-screen flex flex-col font-sans overflow-x-hidden selection:bg-[#007a3d] selection:text-white">
      <Navbar />
      
      <EditablePageHero pageKey="treinamentos" defaults={HERO_DEFAULTS} scrollTargetId="treinamentos-content" />

      <main id="treinamentos-content" className="flex-grow py-14 md:py-24">
        <div className="container mx-auto px-6 max-w-7xl">
          
          {/* SELEÇÃO DE SEGMENTO / FILTRO DINÂMICO */}
          <div className="flex flex-col md:flex-row justify-between items-center mb-16 gap-8">
             <div className="flex flex-wrap gap-3 justify-center md:justify-start">
               {segments.map(segment => (
                 <button
                   key={segment}
                   onClick={() => setSelectedSegment(segment)}
                   className={`px-8 py-3 rounded-full text-[10px] font-black uppercase tracking-widest transition-all border ${
                     selectedSegment === segment 
                       ? 'bg-sif-dark text-white border-sif-dark shadow-xl' 
                       : 'bg-white text-gray-400 border-gray-100 hover:border-[#007a3d] hover:text-[#007a3d]'
                   }`}
                 >
                   {segment}
                 </button>
               ))}
             </div>
             
             <div className="hidden lg:flex items-center gap-4 text-gray-400">
                <span className="text-[10px] font-bold uppercase tracking-widest italic">{filteredTrainings.length} {t.count_label}</span>
             </div>
          </div>

          {/* GRID DE TREINAMENTOS */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
            {loading ? (
               Array(3).fill(0).map((_, i) => (
                 <div key={i} className="bg-white h-96 rounded-panel animate-pulse"></div>
               ))
            ) : (
              filteredTrainings.length > 0 ? (
                filteredTrainings.map((training) => (
                  <Link 
                    key={training.id} 
                    to={`/treinamentos/${training.slug}`}
                    className="group bg-white rounded-panel overflow-hidden shadow-sm border border-gray-100 hover:shadow-2xl hover:-translate-y-2 transition-all duration-500 cursor-pointer flex flex-col h-full relative"
                  >
                    <div className="h-64 relative overflow-hidden bg-gray-100">
                      <img
                        src={getImageUrl(cardImageOf(training), 800)}
                        alt={training.title}
                        className="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-110"
                        loading="lazy"
                        decoding="async"
                      />
                      <div className="absolute top-6 left-6 bg-white/90 backdrop-blur-md px-4 py-2 rounded-full text-[9px] font-black uppercase tracking-widest text-[#007a3d] shadow-md">{training.segment}</div>
                      {training.video_url && (
                        <div className="absolute bottom-6 right-6 w-10 h-10 bg-[#007a3d] rounded-full flex items-center justify-center text-white shadow-lg animate-pulse">
                           <Play size={16} fill="white" />
                        </div>
                      )}
                    </div>
                    
                    <div className="p-10 flex flex-col flex-grow">
                      <h3 className="text-2xl font-semibold font-heading text-[#1f2937] leading-tight mb-8 group-hover:text-[#007a3d] transition-colors">{training.title}</h3>
                      
                      <div className="mt-auto space-y-4">
                        {training.date && (
                          <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-[#007a3d]">
                            <Calendar size={14} /> {training.date}
                          </div>
                        )}
                        <div className="flex items-center justify-between pt-6 border-t border-gray-50">
                           <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-lg bg-gray-50 flex items-center justify-center text-[#007a3d]">
                                 <Clock size={16} />
                              </div>
                              <span className="text-[10px] font-bold uppercase tracking-widest text-gray-500">{training.hours}</span>
                           </div>
                           <div className="w-12 h-12 rounded-2xl bg-gray-50 flex items-center justify-center text-gray-300 group-hover:bg-[#007a3d] group-hover:text-white transition-all shadow-inner">
                              <ArrowRight size={20} />
                           </div>
                        </div>
                      </div>
                    </div>
                  </Link>
                ))
              ) : loadError ? (
                <LoadError onRetry={() => { setLoading(true); fetchTrainings(); }} />
              ) : (
                <div className="col-span-full py-40 text-center">
                   <BookOpen size={48} className="mx-auto text-gray-200 mb-6" />
                   <p className="text-gray-400 font-bold uppercase tracking-widest">Nenhum treinamento encontrado nesta categoria.</p>
                </div>
              )
            )}
          </div>
        </div>
      </main>

      {/* CTA IN-COMPANY */}
      <section className="py-14 md:py-24 bg-sif-dark relative overflow-hidden">
         <div className="absolute top-0 left-0 w-full h-full opacity-10 pointer-events-none">
         </div>
         <div className="container mx-auto px-6 max-w-5xl text-center relative z-10">
            <h2 className="sif-title sif-h2 text-white tracking-tight mb-8">{t.cta_title}{t.cta_highlight && <><br /><span className="text-sif-lime">{t.cta_highlight}</span></>}</h2>
            {t.cta_text && <p className="text-white/70 text-base mb-12 max-w-2xl mx-auto font-medium whitespace-pre-line">{t.cta_text}</p>}
            {t.cta_btn_label && <Button href={t.cta_btn_link || '/treinamentos-in-company'} variant="light">{t.cta_btn_label}</Button>}
         </div>
      </section>

      <Footer />
    </div>
  );
}
