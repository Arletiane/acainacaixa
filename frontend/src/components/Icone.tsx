import type { ReactNode } from 'react';

export type IconeNome =
  | 'acai'
  | 'buscar'
  | 'carrinho'
  | 'cartao'
  | 'dinheiro'
  | 'grade'
  | 'inicio'
  | 'mais'
  | 'menos'
  | 'pix'
  | 'seta'
  | 'relogio'
  | 'remover'
  | 'confirmar';

const desenhos: Record<IconeNome, ReactNode> = {
  acai: (
    <>
      <path d="M3 11h18c-.8 6-4.1 9-9 9s-8.2-3-9-9Z" />
      <path d="M4 11c2-2 4-3 8-3s6 1 8 3M15 7l4-4M7 14h10" />
    </>
  ),
  buscar: (
    <>
      <circle cx="10.8" cy="10.8" r="6.8" />
      <path d="m16 16 4.5 4.5" />
    </>
  ),
  carrinho: (
    <>
      <path d="M3 4h2l2.2 11.2a2 2 0 0 0 2 1.6h8.5a2 2 0 0 0 1.9-1.4L22 8H6" />
      <circle cx="10" cy="20" r="1" />
      <circle cx="18" cy="20" r="1" />
    </>
  ),
  cartao: (
    <>
      <rect x="2.5" y="4.5" width="19" height="15" rx="2" />
      <path d="M2.5 9h19M6 14h4" />
    </>
  ),
  dinheiro: (
    <>
      <rect x="2.5" y="5" width="19" height="14" rx="2" />
      <circle cx="12" cy="12" r="3" />
      <path d="M6 9h.01M18 15h.01" />
    </>
  ),
  grade: (
    <>
      <rect x="3" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" />
      <rect x="14" y="14" width="7" height="7" rx="1" />
    </>
  ),
  inicio: (
    <>
      <path d="m3 10 9-7 9 7" />
      <path d="M5 9v11h14V9M9 20v-6h6v6" />
    </>
  ),
  mais: <path d="M12 5v14M5 12h14" />,
  menos: <path d="M5 12h14" />,
  pix: (
    <>
      <path d="m7.2 3.5 4.8 4.8 4.8-4.8a3.1 3.1 0 0 1 4.4 4.4l-4.8 4.8 4.8 4.8a3.1 3.1 0 0 1-4.4 4.4L12 17.1l-4.8 4.8a3.1 3.1 0 0 1-4.4-4.4l4.8-4.8-4.8-4.8a3.1 3.1 0 0 1 4.4-4.4Z" />
      <path d="m8.5 12 3.5-3.5 3.5 3.5-3.5 3.5L8.5 12Z" />
    </>
  ),
  seta: <path d="M5 12h14m-6-6 6 6-6 6" />,
  relogio: (
    <>
      <path d="M3 12a9 9 0 1 0 2.6-6.4" />
      <path d="M3 4v5h5M12 7v5l3 2" />
    </>
  ),
  remover: (
    <>
      <path d="M4 7h16M9 7V4h6v3m-9 0 1 13h10l1-13" />
      <path d="M10 11v5m4-5v5" />
    </>
  ),
  confirmar: <path d="m5 12 4 4L19 6" />,
};

export function Icone({ nome, className }: { nome: IconeNome; className?: string }) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {desenhos[nome]}
    </svg>
  );
}
