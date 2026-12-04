import { useId, type ReactNode } from 'react';

interface CampoProps {
  rotulo: string;
  erro?: string;
  ajuda?: string;
  children: (id: string, descricaoId: string | undefined) => ReactNode;
}

/** Campo com rótulo associado (label + htmlFor) e mensagem de erro acessível. */
export function Campo({ rotulo, erro, ajuda, children }: CampoProps) {
  const id = useId();
  const erroId = erro ? `${id}-erro` : undefined;
  return (
    <div className={`campo${erro ? ' campo--invalido' : ''}`}>
      <label htmlFor={id}>{rotulo}</label>
      {children(id, erroId)}
      {ajuda && !erro && <small className="campo__ajuda">{ajuda}</small>}
      {erro && (
        <small id={erroId} className="campo__erro">
          {erro}
        </small>
      )}
    </div>
  );
}
