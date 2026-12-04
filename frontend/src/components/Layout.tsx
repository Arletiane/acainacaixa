import { useEffect, useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { api } from '../api/cliente';
import type { Cardapio } from '../api/tipos';
import { Icone } from './Icone';

export function Layout() {
  const [conexao, setConexao] = useState<'conectando' | 'online' | 'offline'>('conectando');

  useEffect(() => {
    api.get<Cardapio>('/api/cardapio')
      .then(() => setConexao('online'))
      .catch(() => setConexao('offline'));
  }, []);

  return (
    <div className="app">
      <header className="cabecalho">
        <div className="cabecalho__marca">
          <img className="cabecalho__logo" src="/imagens/logo.png" alt="Açaí no Caixa" />
        </div>
        <nav aria-label="Menu principal" className="menu">
          <NavLink to="/balcao" className={({ isActive }) => `menu__item${isActive ? ' menu__item--ativo' : ''}`}>
            <Icone nome="inicio" />
            Balcão
          </NavLink>
          <NavLink to="/catalogo" className={({ isActive }) => `menu__item${isActive ? ' menu__item--ativo' : ''}`}>
            <Icone nome="grade" />
            Catálogo
          </NavLink>
          <NavLink to="/fechamento" className={({ isActive }) => `menu__item${isActive ? ' menu__item--ativo' : ''}`}>
            <Icone nome="relogio" />
            Fechamento
          </NavLink>
        </nav>
        <div className={`status${conexao === 'online' ? ' status--online' : conexao === 'offline' ? ' status--offline' : ''}`} role="status">
          <span className="status__ponto" />
          {conexao === 'online' ? 'API conectada' : conexao === 'offline' ? 'Sem conexão com o servidor' : 'Conectando...'}
        </div>
      </header>
      <main className="conteudo">
        <Outlet />
      </main>
    </div>
  );
}
