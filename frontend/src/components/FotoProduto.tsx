import { fotoDoProduto, iconeDoProduto } from '../utils/fotos';

interface FotoProdutoProps {
  nome: string;
  /** BASE, FRUTA, CALDA ou ACOMPANHAMENTO: escolhe o ícone quando não há foto. */
  categoria: string;
  className?: string;
}

/** Foto do produto ou, sem foto, um ícone sobre fundo escuro. Decorativa: o nome aparece ao lado. */
export function FotoProduto({ nome, categoria, className = '' }: FotoProdutoProps) {
  const foto = fotoDoProduto(nome);
  if (foto) {
    return <img src={foto} alt="" className={`foto ${className}`} loading="lazy" decoding="async" />;
  }
  return (
    <div className={`foto foto--icone ${className}`} aria-hidden="true">
      <span>{iconeDoProduto(nome, categoria)}</span>
    </div>
  );
}
