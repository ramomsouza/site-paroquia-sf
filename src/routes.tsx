import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';

import ScrollToTop from './components/ScrollToTop';

import Home from './pages/Home';
import Services from './pages/Services';
import Contacts from './pages/Contacts';
import Intencoes from './pages/Intencoes';
import NotFound from './pages/NotFound';
import Padres from './pages/Padres';

import Matriz from './pages/churchs/Matriz';
import IgrejaDetalhe from './pages/IgrejaDetalhe';

import ArticleDetail from './pages/ArticleDetail';
import Article from './pages/Article';
import Horarios from './pages/Horarios';
import Eventos from './pages/Eventos';
import EventoDetalhe from './pages/EventoDetalhe';

import Login from './pages/admin/Login';
import PainelAdmin from './pages/admin/PainelAdmin';
import RotaProtegida from './components/admin/RotaProtegida';

export default function RoutesApp() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <ScrollToTop />
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/intencoes" element={<Intencoes />} />
          <Route path="/servicos" element={<Services />} />
          <Route path="/contatos" element={<Contacts />} />
          <Route path="/padres" element={<Padres />} />

          {/* Página histórica completa da Matriz */}
          <Route path="/matriz" element={<Matriz />} />

          {/* Rota dinâmica para todas as igrejas/capelas (existentes e novas criadas no Admin) */}
          <Route path="/igrejas/:slug" element={<IgrejaDetalhe />} />

          {/* Rotas antigas das capelas mantidas para compatibilidade de links salvos */}
          <Route path="/capela-sao-vicente" element={<IgrejaDetalhe slugFixo="capela-sao-vicente" />} />
          <Route path="/capela-sao-sebastiao" element={<IgrejaDetalhe slugFixo="capela-sao-sebastiao" />} />
          <Route path="/capela-cristo-rei" element={<IgrejaDetalhe slugFixo="capela-cristo-rei" />} />
          <Route path="/capela-santo-amaro" element={<IgrejaDetalhe slugFixo="capela-santo-amaro" />} />
          <Route path="/capela-nossa-senhora-dos-milagres" element={<IgrejaDetalhe slugFixo="capela-nossa-senhora-dos-milagres" />} />
          <Route path="/capela-sagrada-familia" element={<IgrejaDetalhe slugFixo="capela-sagrada-familia" />} />
          <Route path="/capela-nossa-senhora-de-fatima" element={<IgrejaDetalhe slugFixo="capela-nossa-senhora-de-fatima" />} />
          <Route path="/capela-santa-rita-de-cassia" element={<IgrejaDetalhe slugFixo="capela-santa-rita-de-cassia" />} />
          <Route path="/capela-nossa-senhora-aparecida" element={<IgrejaDetalhe slugFixo="capela-nossa-senhora-aparecida" />} />
          <Route path="/capela-nossa-senhora-do-rosario" element={<IgrejaDetalhe slugFixo="capela-nossa-senhora-do-rosario" />} />
          <Route path="/capela-santa-ana" element={<IgrejaDetalhe slugFixo="capela-santa-ana" />} />

          <Route path="/artigos" element={<Article />} />
          <Route path="/artigos/:slug" element={<ArticleDetail />} />
          <Route path="/eventos" element={<Eventos />} />
          <Route path="/eventos/:slug" element={<EventoDetalhe />} />
          <Route path="/horarios" element={<Horarios />} />

          {/* Painel Administrativo Único */}
          <Route path="/admin/login" element={<Login />} />
          <Route
            path="/admin"
            element={
              <RotaProtegida>
                <PainelAdmin />
              </RotaProtegida>
            }
          />
          <Route path="/admin/artigos/novo" element={<Navigate to="/admin?aba=artigos" replace />} />
          <Route path="/admin/horarios" element={<Navigate to="/admin?aba=horarios" replace />} />
          <Route path="/admin/padres" element={<Navigate to="/admin?aba=padres" replace />} />
          <Route path="/admin/igrejas" element={<Navigate to="/admin?aba=igrejas" replace />} />
          <Route path="/admin/eventos" element={<Navigate to="/admin?aba=eventos" replace />} />

          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
