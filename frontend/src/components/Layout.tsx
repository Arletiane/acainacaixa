import { useEffect, useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { IconeCasa, IconeGrade, IconeHistorico, LogoTigela } from './Icones';

type StatusServidor = 'verificando' | 'online' | 'offline';

const TEXTO_STATUS: Record<StatusServidor, string> = {
  verificando: 'Conectando...',
  online: 'Sistema online',
  offline: 'Sem conexão com o servidor',
};

/** Consulta leve à API a cada 30 s (e ao voltar para a aba) para mostrar se o backend responde. */
function useStatusServidor(): StatusServidor {
  const [status, setStatus] = useState<StatusServidor>('verificando');

  useEffect(() => {
    let ativo = true;
    const verificar = () => {
      fetch('/api/tamanhos', { headers: { Accept: 'application/json' } })
        .then((r) => ativo && setStatus(r.ok ? 'online' : 'offline'))
        .catch(() => ativo && setStatus('offline'));
    };
    verificar();
    const intervalo = window.setInterval(verificar, 30_000);
    window.addEventListener('focus', verificar);
    return () => {
      ativo = false;
      window.clearInterval(intervalo);
      window.removeEventListener('focus', verificar);
    };
  }, []);

  return status;
}

const MENU = [
  { para: '/balcao', rotulo: 'Balcão', Icone: IconeCasa },
  { para: '/catalogo', rotulo: 'Catálogo', Icone: IconeGrade },
  { para: '/fechamento', rotulo: 'Fechamento', Icone: IconeHistorico },
];

export function Layout() {
  const status = useStatusServidor();

  return (
    <div className="app">
      <header className="cabecalho">
        <div className="cabecalho__marca">
          <LogoTigela />
          <span className="cabecalho__titulo">
            Açaí <span className="cabecalho__titulo-destaque">no Caixa</span>
          </span>
        </div>
        <nav aria-label="Menu principal" className="menu">
          {MENU.map(({ para, rotulo, Icone }) => (
            <NavLink key={para} to={para} className={({ isActive }) => `menu__item${isActive ? ' menu__item--ativo' : ''}`}>
              <Icone />
              {rotulo}
            </NavLink>
          ))}
        </nav>
        <p className={`status status--${status}`} role="status">
          <span className="status__ponto" aria-hidden="true" />
          {TEXTO_STATUS[status]}
        </p>
      </header>
      <main className="conteudo">
        <Outlet />
      </main>
    </div>
  );
}
