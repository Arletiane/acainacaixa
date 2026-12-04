import type { ReactNode } from 'react';
import type { CampoErro } from '../api/tipos';

interface AlertaProps {
  tipo: 'erro' | 'sucesso' | 'aviso';
  children: ReactNode;
  campos?: CampoErro[];
  acao?: ReactNode;
}

/** Mensagem de retorno. Erros usam role="alert" para leitores de tela. */
export function Alerta({ tipo, children, campos, acao }: AlertaProps) {
  return (
    <div className={`alerta alerta--${tipo}`} role={tipo === 'erro' ? 'alert' : 'status'}>
      <div>{children}</div>
      {campos && campos.length > 0 && (
        <ul className="alerta__campos">
          {campos.map((c) => (
            <li key={`${c.campo}-${c.mensagem}`}>
              <strong>{c.campo}:</strong> {c.mensagem}
            </li>
          ))}
        </ul>
      )}
      {acao && <div className="alerta__acao">{acao}</div>}
    </div>
  );
}
