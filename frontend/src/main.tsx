import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { Balcao } from './paginas/Balcao';
import { Catalogo } from './paginas/Catalogo';
import { Fechamento } from './paginas/Fechamento';
import './styles.css';
import './prototipo.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Navigate to="/balcao" replace />} />
          <Route path="/balcao" element={<Balcao />} />
          <Route path="/catalogo" element={<Catalogo />} />
          <Route path="/fechamento" element={<Fechamento />} />
          <Route path="*" element={<p className="conteudo__vazio">Página não encontrada.</p>} />
        </Route>
      </Routes>
    </BrowserRouter>
  </StrictMode>,
);
