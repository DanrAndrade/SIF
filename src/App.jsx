import React, { Suspense, lazy, useState, useEffect } from 'react';
import { Routes, Route, Navigate, useLocation, useParams } from 'react-router-dom';
import ErrorBoundary from './components/ErrorBoundary';
import { AuthProvider } from './contexts/AuthContext';
import AutoReveal from './components/ui/AutoReveal';
import { API_BASE_URL } from './apiConfig';

// --- CARREGAMENTO IMEDIATO: só a Home; o resto carrega quando for aberto ---
import Home from './pages/Home';
const Blog                = lazy(() => import('./pages/Blog'));
const BlogPost            = lazy(() => import('./pages/BlogPost'));
const AdminLogin          = lazy(() => import('./pages/admin/AdminLogin'));

// --- LAZY LOADING (carregamento sob demanda) ---
const Contact             = lazy(() => import('./pages/Contact'));
const Privacidade         = lazy(() => import('./pages/Privacidade'));
const Institucional       = lazy(() => import('./pages/Institucional'));
const Jobs                = lazy(() => import('./pages/Jobs'));
const Associadas          = lazy(() => import('./pages/Associadas'));
const ProdutosServicos    = lazy(() => import('./pages/ProdutosServicos'));
const Eventos             = lazy(() => import('./pages/Eventos'));
const EventoDetalhe       = lazy(() => import('./pages/EventoDetalhe'));
const Treinamentos        = lazy(() => import('./pages/Treinamentos'));
const TreinamentoDetalhe  = lazy(() => import('./pages/TreinamentoDetalhe'));
const TreinamentosInCompany = lazy(() => import('./pages/TreinamentosInCompany'));
const TreinamentoInCompanyDetalhe = lazy(() => import('./pages/TreinamentoInCompanyDetalhe'));
const GruposTematicos     = lazy(() => import('./pages/GruposTematicos'));
const GrupoTematicoDetalhe = lazy(() => import('./pages/GrupoTematicoDetalhe'));
const Eincol              = lazy(() => import('./pages/Eincol'));
const Projetos            = lazy(() => import('./pages/Projetos'));
const ProjetosEmbrapii    = lazy(() => import('./pages/ProjetosEmbrapii'));
const ProjetoDetalhe      = lazy(() => import('./pages/ProjetoDetalhe'));

// --- ADMIN ---
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'));
const NotFound            = lazy(() => import('./pages/NotFound'));

// --- TELA DE CARREGAMENTO ---
const LoadingScreen = () => (
  <div className="min-h-screen flex items-center justify-center bg-[#f8f9fa]">
    <div className="w-12 h-12 border-4 border-[#007a3d] border-t-transparent rounded-full animate-spin"></div>
  </div>
);

// --- PROTEÇÃO DE ROTA ADMIN ---
// Além do localStorage, confere a sessão real no servidor (o PHP só deixa
// gravar com login). Enquanto o painel está aberto, "cutuca" o servidor a
// cada 5 min para a sessão não expirar no meio de uma edição longa.
const AdminRoute = ({ children }) => {
  const adminUser  = localStorage.getItem('admin_user');
  const isAdminMode = localStorage.getItem('admin_mode') === 'true';
  const [sessionOk, setSessionOk] = useState(true);

  useEffect(() => {
    if (!adminUser || !isAdminMode) return;
    const check = () => fetch(`${API_BASE_URL}/session.php`)
      .then(r => r.json())
      .then(d => {
        if (d && d.logged === false) {
          localStorage.removeItem('admin_user');
          localStorage.removeItem('admin_mode');
          setSessionOk(false);
        }
      })
      .catch(() => { /* sem conexão: não desloga */ });
    check();
    const timer = setInterval(check, 5 * 60 * 1000);
    return () => clearInterval(timer);
  }, [adminUser, isAdminMode]);

  if (!adminUser || !isAdminMode || !sessionOk) {
    return <Navigate to="/admin" replace />;
  }
  return children;
};

// Helper: Dashboard protegido com aba específica
const AdminTab = ({ tab }) => (
  <AdminRoute>
    <AdminDashboard currentTab={tab} />
  </AdminRoute>
);

// =============================================================
// Página de detalhe recomeça do zero quando o endereço (slug) muda: respostas
// atrasadas do item anterior não aparecem no item novo
function BySlug({ page: Page }) {
  const { slug } = useParams();
  return <Page key={slug} />;
}

// Erro numa página não derruba o site; ao mudar de rota, tenta de novo
function BoundaryByRoute({ children }) {
  const { pathname } = useLocation();
  return <ErrorBoundary resetKey={pathname}>{children}</ErrorBoundary>;
}

export default function App() {
  return (
    <AuthProvider>
      <BoundaryByRoute>
      <AutoReveal />
      <Suspense fallback={<LoadingScreen />}>
        <Routes>

          {/* ── ROTAS PÚBLICAS ─────────────────────────────── */}
          <Route path="/"                      element={<Home />} />
          <Route path="/contato"               element={<Contact />} />
          <Route path="/privacidade"           element={<Privacidade />} />
          <Route path="/institucional"         element={<Institucional />} />
          <Route path="/trabalhe-conosco"      element={<Jobs />} />

          {/* Blog */}
          <Route path="/blog"                  element={<Blog />} />
          <Route path="/blog/:slug"            element={<BySlug page={BlogPost} />} />

          {/* Institucional / Produtos */}
          <Route path="/associadas"            element={<Associadas />} />
          <Route path="/produtos-servicos"     element={<ProdutosServicos />} />

          {/* Eventos */}
          <Route path="/eventos"               element={<Eventos />} />
          <Route path="/eventos/:slug"         element={<BySlug page={EventoDetalhe} />} />

          {/* Treinamentos */}
          <Route path="/treinamentos"          element={<Treinamentos />} />
          <Route path="/treinamentos/:slug"    element={<BySlug page={TreinamentoDetalhe} />} />
          <Route path="/treinamentos-in-company" element={<TreinamentosInCompany />} />
          <Route path="/treinamentos-in-company/:slug" element={<BySlug page={TreinamentoInCompanyDetalhe} />} />

          {/* Grupos Temáticos */}
          <Route path="/grupos-tematicos"      element={<GruposTematicos />} />
          <Route path="/grupos-tematicos/:slug" element={<BySlug page={GrupoTematicoDetalhe} />} />

          {/* EINCOL */}
          <Route path="/eincol"                element={<Eincol />} />

          {/* Projetos P&D */}
          <Route path="/projetos"              element={<Projetos />} />
          <Route path="/projetos-sif-embrapii" element={<ProjetosEmbrapii />} />
          <Route path="/projetos/:slug"        element={<BySlug page={ProjetoDetalhe} />} />

          {/* ── ROTAS ADMIN ────────────────────────────────── */}
          <Route path="/admin"                 element={<AdminLogin />} />

          {/* Dashboard → redireciona para leads por padrão */}
          <Route path="/admin/dashboard"       element={<AdminTab tab="inicio" />} />
          <Route path="/admin/leads"           element={<AdminTab tab="leads" />} />
          <Route path="/admin/leads-embrapii"  element={<AdminTab tab="leads_embrapii" />} />

          {/* Módulos específicos */}
          <Route path="/admin/candidatos"      element={<AdminTab tab="candidates" />} />
          <Route path="/admin/blog"            element={<AdminTab tab="blog" />} />
          <Route path="/admin/banners"         element={<AdminTab tab="banners" />} />
          <Route path="/admin/jobs"            element={<AdminTab tab="jobs" />} />
          <Route path="/admin/eventos"         element={<AdminTab tab="eventos" />} />
          <Route path="/admin/treinamentos"    element={<AdminTab tab="treinamentos" />} />
          <Route path="/admin/gt"              element={<AdminTab tab="gt" />} />
          <Route path="/admin/projetos"        element={<AdminTab tab="projetos" />} />
          <Route path="/admin/eincol"          element={<AdminTab tab="eincol" />} />
          <Route path="/admin/institucional"   element={<AdminTab tab="institucional" />} />
          <Route path="/admin/associadas"      element={<AdminTab tab="associadas" />} />
          <Route path="/admin/home"            element={<AdminTab tab="home" />} />
          <Route path="/admin/produtos"        element={<AdminTab tab="produtos" />} />
          <Route path="/admin/in-company"      element={<AdminTab tab="in_company" />} />
          <Route path="/admin/contato"         element={<AdminTab tab="contato" />} />
          <Route path="/admin/rodape"          element={<AdminTab tab="rodape" />} />
          <Route path="/admin/privacidade"     element={<AdminTab tab="privacidade" />} />
          <Route path="/admin/embrapii"        element={<AdminTab tab="embrapii" />} />
          <Route path="/admin/usuarios"        element={<AdminTab tab="usuarios" />} />

          {/* Fallback: rota admin desconhecida → login */}
          <Route path="/admin/*"              element={<Navigate to="/admin" replace />} />

          {/* Qualquer outro endereço → página "não encontrada" */}
          <Route path="*"                      element={<NotFound />} />

        </Routes>
      </Suspense>
      </BoundaryByRoute>
    </AuthProvider>
  );
}
