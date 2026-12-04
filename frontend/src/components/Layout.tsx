import { NavLink, Outlet } from 'react-router-dom';

export function Layout() {
  return (
    <div className="app">
      <header className="cabecalho">
        <div className="cabecalho__marca">
          <span className="cabecalho__logo" aria-hidden="true">🍇</span>
          <span className="cabecalho__titulo">Açaí no Caixa</span>
        </div>
        <nav aria-label="Menu principal" className="menu">
          <NavLink to="/balcao" className={({ isActive }) => `menu__item${isActive ? ' menu__item--ativo' : ''}`}>
            Balcão
          </NavLink>
          <NavLink to="/catalogo" className={({ isActive }) => `menu__item${isActive ? ' menu__item--ativo' : ''}`}>
            Catálogo
          </NavLink>
          <NavLink to="/fechamento" className={({ isActive }) => `menu__item${isActive ? ' menu__item--ativo' : ''}`}>
            Fechamento
          </NavLink>
        </nav>
      </header>
      <main className="conteudo">
        <Outlet />
      </main>
    </div>
  );
}
