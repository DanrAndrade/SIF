import React from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Phone, Mail, Clock, Instagram, Linkedin, Facebook, Youtube, ArrowUpRight } from 'lucide-react';
import { getImageUrl, toExternalUrl } from '../../apiConfig';
import logoBranca from '../../assets/embrapii/logo-embrapii-branca.webp';
import onda from '../../assets/embrapii/onda-embrapii.webp';

// Rodapé próprio da página EMBRAPII, para separar a unidade da SIF.
// Conteúdo em Painel › EMBRAPII › Rodapé. Endereço, telefone, e-mail e redes
// vazios usam os da Sede da unidade.
const SOCIALS = [['instagram', Instagram, 'Instagram'], ['linkedin', Linkedin, 'LinkedIn'], ['facebook', Facebook, 'Facebook'], ['youtube', Youtube, 'YouTube']];

export default function EmbrapiiFooter({ c, nav = [], onNav }) {
  const year = new Date().getFullYear();
  const pick = (k) => String(c[`rodape_${k}`] || c[`sede_${k}`] || '').trim();
  const address = pick('address');
  const phone = pick('phone');
  const email = pick('email');
  const hours = String(c.rodape_hours || '').trim();
  const socials = SOCIALS.map(([k, Icon, label]) => ({ url: pick(k), Icon, label })).filter(s => s.url);
  const muted = 'text-white/70';
  const logo = c.rodape_logo ? getImageUrl(c.rodape_logo, 480) : logoBranca;

  return (
    <footer className="bg-transparent pt-0 pb-8 flex justify-center w-full">
      <div className="w-[95%] max-w-[1600px] rounded-panel relative overflow-hidden text-white shadow-2xl" style={{ backgroundColor: '#0b3a63' }}>
        <img src={onda} alt="" aria-hidden="true" className="pointer-events-none select-none absolute -right-16 -bottom-6 w-[520px] max-w-[70%] opacity-[.14]" />
        <div className="relative z-10 p-8 md:p-16">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-12 border-b border-white/10 pb-12 mb-12">

            <div className="md:col-span-4 space-y-6">
              <img src={logo} alt={c.rodape_copyright || 'Unidade EMBRAPII Fibras Florestais'} className="h-24 w-auto object-contain" />
              {c.rodape_text && <p className={`${muted} leading-relaxed max-w-sm whitespace-pre-line`}>{c.rodape_text}</p>}
              {socials.length > 0 && (
                <div className="flex gap-4 pt-2">
                  {socials.map(({ url, Icon, label }) => (
                    <a key={label} href={toExternalUrl(url)} target="_blank" rel="noopener noreferrer" aria-label={label}
                      className="w-10 h-10 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-white hover:bg-[#39bb9d] hover:border-[#39bb9d] hover:text-[#0b3a63] transition-colors duration-300">
                      <Icon size={20} />
                    </a>
                  ))}
                </div>
              )}
            </div>

            {nav.length > 0 && (
              <div className="md:col-span-4 space-y-6">
                <h4 className="text-lg font-semibold tracking-wide text-white/90">Nesta página</h4>
                <ul className="grid grid-cols-2 gap-x-6 gap-y-1 md:gap-y-3">
                  {nav.map(n => (
                    <li key={n.id}>
                      <a href={`#${n.id}`} onClick={(e) => { if (onNav) { e.preventDefault(); onNav(n.id); } }}
                        className={`${muted} text-[15px] hover:text-[#39bb9d] transition-colors inline-block py-1.5 md:py-0`}>{n.title}</a>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className={`${nav.length > 0 ? 'md:col-span-4' : 'md:col-span-8'} space-y-6`}>
              <h4 className="text-lg font-semibold tracking-wide text-white/90">Contato da unidade</h4>
              <ul className="space-y-4">
                {address && (
                  <li className={`flex items-start gap-3 ${muted}`}>
                    <MapPin className="text-[#39bb9d] shrink-0 mt-1" size={20} />
                    <span className="whitespace-pre-line">{address}</span>
                  </li>
                )}
                {phone && (
                  <li className={`flex items-center gap-3 ${muted}`}>
                    <Phone className="text-[#39bb9d] shrink-0" size={20} />
                    <a href={`tel:${phone.replace(/[^\d+]/g, '')}`} className="inline-block py-1.5 md:py-0 hover:text-white">{phone}</a>
                  </li>
                )}
                {email && (
                  <li className={`flex items-center gap-3 ${muted}`}>
                    <Mail className="text-[#39bb9d] shrink-0" size={20} />
                    <a href={`mailto:${email}`} className="inline-block py-1.5 md:py-0 hover:text-white break-all">{email}</a>
                  </li>
                )}
                {hours && (
                  <li className={`flex items-start gap-3 ${muted}`}>
                    <Clock className="text-[#39bb9d] shrink-0 mt-1" size={20} />
                    <span className="whitespace-pre-line">{hours}</span>
                  </li>
                )}
              </ul>
            </div>
          </div>

          <div className="flex flex-col md:flex-row justify-between items-center gap-4 text-sm text-white/50 font-medium">
            <p className="text-center md:text-left">&copy; {year} {c.rodape_copyright}</p>
            <div className="flex flex-wrap justify-center gap-x-6 gap-y-1">
              <Link to="/" className="inline-flex items-center gap-1 py-1.5 md:py-0 hover:text-white transition-colors">Site da SIF <ArrowUpRight size={14} aria-hidden="true" /></Link>
              <Link to="/privacidade" className="py-1.5 md:py-0 hover:text-white transition-colors">Termos de uso e privacidade</Link>
            </div>
            <p className="flex items-center gap-1">
              Desenvolvido por
              <a href="https://www.avdasoftware.com.br" target="_blank" rel="noopener noreferrer" className="text-[#39bb9d] font-bold hover:text-white transition-colors ml-1">AVDA Software</a>
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
