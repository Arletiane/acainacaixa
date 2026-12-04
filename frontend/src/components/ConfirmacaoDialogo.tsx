import { useEffect, useRef, type ReactNode } from 'react';

interface ConfirmacaoProps {
  titulo: string;
  children: ReactNode;
  textoConfirmar: string;
  textoCancelar?: string;
  processando?: boolean;
  perigo?: boolean;
  onConfirmar: () => void;
  onCancelar: () => void;
}

/** Diálogo modal de confirmação. Foco vai para o botão de cancelar ao abrir (ação segura por padrão). */
export function ConfirmacaoDialogo({
  titulo,
  children,
  textoConfirmar,
  textoCancelar = 'Cancelar',
  processando = false,
  perigo = false,
  onConfirmar,
  onCancelar,
}: ConfirmacaoProps) {
  const botaoCancelar = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    botaoCancelar.current?.focus();
    const aoPressionarEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !processando) onCancelar();
    };
    window.addEventListener('keydown', aoPressionarEsc);
    return () => window.removeEventListener('keydown', aoPressionarEsc);
  }, [onCancelar, processando]);

  return (
    <div className="sobreposicao">
      <div role="dialog" aria-modal="true" aria-labelledby="dialogo-titulo" className="dialogo">
        <h2 id="dialogo-titulo">{titulo}</h2>
        <div className="dialogo__corpo">{children}</div>
        <div className="dialogo__acoes">
          <button ref={botaoCancelar} type="button" className="botao botao--secundario" onClick={onCancelar} disabled={processando}>
            {textoCancelar}
          </button>
          <button
            type="button"
            className={`botao ${perigo ? 'botao--perigo' : 'botao--primario'}`}
            onClick={onConfirmar}
            disabled={processando}
          >
            {processando ? 'Processando...' : textoConfirmar}
          </button>
        </div>
      </div>
    </div>
  );
}
