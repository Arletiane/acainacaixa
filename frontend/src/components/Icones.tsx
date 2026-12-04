import type { ReactNode, SVGProps } from 'react';

type PropsIcone = SVGProps<SVGSVGElement> & { tamanho?: number };

/** Ícones de traço (24×24), na cor do texto. São decorativos: o texto ao lado dá o significado. */
function Icone({ tamanho = 22, children, ...props }: PropsIcone & { children: ReactNode }) {
  return (
    <svg
      width={tamanho}
      height={tamanho}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      {children}
    </svg>
  );
}

/** Marca: tigela de açaí com colher, em vermelho. */
export function LogoTigela({ tamanho = 44 }: { tamanho?: number }) {
  return (
    <svg width={tamanho} height={tamanho * 0.8} viewBox="0 0 60 48" aria-hidden="true" focusable="false">
      <path d="M38 22 L52 4" stroke="#e3141b" strokeWidth="5" strokeLinecap="round" />
      <path d="M4 22 H56 C56 36 45 46 30 46 C15 46 4 36 4 22 Z" fill="#e3141b" />
      <ellipse cx="30" cy="22" rx="26" ry="6" fill="#a50e14" />
      <ellipse cx="30" cy="21" rx="20" ry="3.5" fill="#3d0a1c" />
    </svg>
  );
}

export const IconeCasa = (p: PropsIcone) => (
  <Icone {...p}><path d="M3 11.5 12 4l9 7.5" /><path d="M5.5 10v10h13V10" /><path d="M10 20v-5h4v5" /></Icone>
);
export const IconeGrade = (p: PropsIcone) => (
  <Icone {...p}><rect x="4" y="4" width="6.5" height="6.5" rx="1.5" /><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5" /><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5" /><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5" /></Icone>
);
export const IconeHistorico = (p: PropsIcone) => (
  <Icone {...p}><path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1" /><path d="M3.5 4.5v4h4" /><path d="M12 8v4.5l3 2" /></Icone>
);
export const IconeBusca = (p: PropsIcone) => (
  <Icone {...p}><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></Icone>
);
export const IconeMais = (p: PropsIcone) => (
  <Icone {...p}><path d="M12 5v14M5 12h14" /></Icone>
);
export const IconeMenos = (p: PropsIcone) => (
  <Icone {...p}><path d="M5 12h14" /></Icone>
);
export const IconeVisto = (p: PropsIcone) => (
  <Icone {...p}><path d="m5 12.5 4.5 4.5L19 7.5" /></Icone>
);
export const IconeVistoCirculo = (p: PropsIcone) => (
  <Icone {...p}><circle cx="12" cy="12" r="9" /><path d="m8 12.3 2.8 2.8L16.2 9.6" /></Icone>
);
export const IconeLixeira = (p: PropsIcone) => (
  <Icone {...p}><path d="M4 7h16" /><path d="M9 7V4.5h6V7" /><path d="M6.5 7l1 13h9l1-13" /></Icone>
);
export const IconeDinheiro = (p: PropsIcone) => (
  <Icone {...p}><rect x="2.5" y="6" width="19" height="12" rx="1.5" /><circle cx="12" cy="12" r="2.8" /><path d="M6 9.5v5M18 9.5v5" /></Icone>
);
export const IconePix = (p: PropsIcone) => (
  <Icone {...p}><path d="M12 2.8 16.2 7 12 11.2 7.8 7Z" /><path d="M12 12.8 16.2 17 12 21.2 7.8 17Z" /><path d="M2.8 12 7 7.8 11.2 12 7 16.2Z" /><path d="M12.8 12 17 7.8 21.2 12 17 16.2Z" /></Icone>
);
export const IconeCartao = (p: PropsIcone) => (
  <Icone {...p}><rect x="2.5" y="5" width="19" height="14" rx="2" /><path d="M2.5 10h19M6 15h4" /></Icone>
);
export const IconeSeta = (p: PropsIcone) => (
  <Icone {...p}><path d="m9 5 7 7-7 7" /></Icone>
);
