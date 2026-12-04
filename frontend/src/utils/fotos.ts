/**
 * Fotos dos produtos, servidas de `public/produtos/<nome-normalizado>.webp`.
 * Para dar foto a um produto novo, salve o arquivo com o nome normalizado
 * (ex.: "Calda de chocolate" → calda-de-chocolate.webp) e inclua o nome em FOTOS_DISPONIVEIS.
 */
const FOTOS_DISPONIVEIS = new Set(['acai', 'cupuacu', 'banana', 'granola', 'morango', 'leite-condensado']);

/** Sem foto, o produto mostra um ícone: primeiro pelo nome, depois pela categoria. */
const ICONE_POR_NOME: Record<string, string> = {
  kiwi: '🥝',
  mel: '🍯',
  'calda-de-chocolate': '🍫',
  pacoca: '🥜',
  'leite-em-po': '🥛',
};

const ICONE_POR_CATEGORIA: Record<string, string> = {
  BASE: '🍧',
  FRUTA: '🍓',
  CALDA: '🍯',
  ACOMPANHAMENTO: '🥣',
};

/** Nome em minúsculas, sem acentos, com hífen no lugar de espaços: "Leite condensado" → "leite-condensado". */
export function normalizarNome(nome: string): string {
  return nome
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** Caminho da foto do produto, ou null quando não há foto para ele. */
export function fotoDoProduto(nome: string): string | null {
  const chave = normalizarNome(nome);
  return FOTOS_DISPONIVEIS.has(chave) ? `/produtos/${chave}.webp` : null;
}

export function iconeDoProduto(nome: string, categoria: string): string {
  return ICONE_POR_NOME[normalizarNome(nome)] ?? ICONE_POR_CATEGORIA[categoria] ?? '🍧';
}
