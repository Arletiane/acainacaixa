export const FUSO_LOJA = 'America/Sao_Paulo';

const moeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

/** Valores em reais. Aceita número ou texto decimal vindo da API (ex.: "16.00"). */
export function formatarMoeda(valor: number | string | null | undefined): string {
  const numero = typeof valor === 'string' ? Number(valor) : valor;
  if (numero === null || numero === undefined || Number.isNaN(numero)) {
    return '—';
  }
  return moeda.format(numero);
}

/** Converte texto digitado em formato brasileiro ("16,50") para número. Retorna NaN se inválido. */
export function lerDecimal(texto: string): number {
  const normalizado = texto.trim().replace(/\./g, '').replace(',', '.');
  if (!/^\d+(\.\d{1,2})?$/.test(normalizado)) {
    return Number.NaN;
  }
  return Number(normalizado);
}

/** Data e hora no formato brasileiro, no fuso da loja. */
export function formatarDataHora(iso: string): string {
  return new Date(iso).toLocaleString('pt-BR', {
    timeZone: FUSO_LOJA,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatarHora(iso: string): string {
  return new Date(iso).toLocaleTimeString('pt-BR', { timeZone: FUSO_LOJA, hour: '2-digit', minute: '2-digit' });
}

/** Data AAAA-MM-DD de hoje no fuso da loja (usada como padrão nos filtros). */
export function hojeNoFusoDaLoja(): string {
  const partes = new Intl.DateTimeFormat('en-CA', {
    timeZone: FUSO_LOJA,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const valor = (tipo: string) => partes.find((p) => p.type === tipo)?.value ?? '';
  return `${valor('year')}-${valor('month')}-${valor('day')}`;
}

/** Soma dias a uma data AAAA-MM-DD, sem depender do fuso local. */
export function somarDias(data: string, dias: number): string {
  const [ano, mes, dia] = data.split('-').map(Number);
  const d = new Date(Date.UTC(ano, mes - 1, dia + dias));
  return d.toISOString().slice(0, 10);
}

/** Data AAAA-MM-DD para exibição dd/mm/aaaa. */
export function formatarData(data: string): string {
  const [ano, mes, dia] = data.split('-');
  return `${dia}/${mes}/${ano}`;
}

/**
 * Instante (UTC, terminado em Z) do início de um dia civil da loja.
 * O fuso de São Paulo é UTC-03:00 fixo desde 2019 (sem horário de verão).
 */
export function inicioDoDiaNaLoja(data: string): string {
  return new Date(`${data}T00:00:00-03:00`).toISOString();
}

export const NOME_FORMA_PAGAMENTO: Record<string, string> = {
  DINHEIRO: 'Dinheiro',
  PIX: 'PIX',
  CARTAO: 'Cartão',
};

export const NOME_CATEGORIA: Record<string, string> = {
  FRUTA: 'Frutas',
  CALDA: 'Caldas',
  ACOMPANHAMENTO: 'Acompanhamentos',
};
