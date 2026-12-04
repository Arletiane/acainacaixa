import type { CampoErro, ErroResposta } from './tipos';

/** Erro retornado pela API ou falha de conexão. A mensagem vem do campo `mensagem` do backend. */
export class ErroApi extends Error {
  readonly status: number;
  readonly campos: CampoErro[];

  constructor(status: number, mensagem: string, campos: CampoErro[] = []) {
    super(mensagem);
    this.name = 'ErroApi';
    this.status = status;
    this.campos = campos;
  }
}

async function requisitar<T>(metodo: string, caminho: string, corpo?: unknown): Promise<T> {
  let resposta: Response;
  try {
    resposta = await fetch(caminho, {
      method: metodo,
      headers: corpo !== undefined ? { 'Content-Type': 'application/json' } : undefined,
      body: corpo !== undefined ? JSON.stringify(corpo) : undefined,
    });
  } catch {
    throw new ErroApi(0, 'Não foi possível conectar à API. Verifique se o backend está em execução (porta 8080).');
  }

  if (resposta.status === 204) {
    return undefined as T;
  }

  const texto = await resposta.text();
  let dados: unknown;
  try {
    dados = texto ? JSON.parse(texto) : undefined;
  } catch {
    dados = undefined;
  }

  if (!resposta.ok) {
    const erro = dados as Partial<ErroResposta> | undefined;
    throw new ErroApi(resposta.status, erro?.mensagem ?? `Erro inesperado (HTTP ${resposta.status}).`, erro?.campos ?? []);
  }
  return dados as T;
}

export const api = {
  get: <T>(caminho: string) => requisitar<T>('GET', caminho),
  post: <T>(caminho: string, corpo?: unknown) => requisitar<T>('POST', caminho, corpo ?? {}),
  put: <T>(caminho: string, corpo: unknown) => requisitar<T>('PUT', caminho, corpo),
  /** DELETE: 204 sem corpo, ou 200 com o pedido atualizado (remoção de item). */
  excluir: <T = void>(caminho: string) => requisitar<T>('DELETE', caminho),
};

/** Monta a query string ignorando valores vazios. */
export function query(params: Record<string, string | number | boolean | null | undefined>): string {
  const partes = Object.entries(params)
    .filter(([, v]) => v !== undefined && v !== null && v !== '')
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`);
  return partes.length ? `?${partes.join('&')}` : '';
}
