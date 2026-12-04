// Tipos espelham os DTOs do backend (ver docs/api.md).

export type CategoriaAdicional = 'FRUTA' | 'CALDA' | 'ACOMPANHAMENTO';
export type FormaPagamento = 'DINHEIRO' | 'PIX' | 'CARTAO';
export type StatusPedido = 'ABERTO' | 'PAGO';

export interface CampoErro {
  campo: string;
  mensagem: string;
}

export interface ErroResposta {
  timestamp: string;
  status: number;
  erro: string;
  mensagem: string;
  caminho: string;
  campos?: CampoErro[];
}

export interface Base {
  id: number;
  nome: string;
  ativo: boolean;
}

export interface Tamanho {
  id: number;
  volumeMl: number;
  ativo: boolean;
}

export interface Combinacao {
  id: number;
  baseId: number;
  nomeBase: string;
  tamanhoId: number;
  volumeMl: number;
  preco: string;
  ativo: boolean;
}

export interface Adicional {
  id: number;
  nome: string;
  categoria: CategoriaAdicional;
  preco: string;
  ativo: boolean;
}

export interface CardapioCombinacao {
  combinacaoId: number;
  base: string;
  volumeMl: number;
  preco: string;
}

export interface CardapioAdicional {
  id: number;
  nome: string;
  preco: string;
}

export interface Cardapio {
  bases: string[];
  tamanhosMl: number[];
  combinacoes: CardapioCombinacao[];
  fruta: CardapioAdicional[];
  calda: CardapioAdicional[];
  acompanhamento: CardapioAdicional[];
}

export interface AdicionalAplicado {
  adicionalId: number;
  nome: string;
  categoria: CategoriaAdicional;
  precoAplicado: string;
}

export interface ItemPedido {
  id: number;
  combinacaoId: number;
  base: string;
  volumeMl: number;
  precoBaseAplicado: string;
  valorUnitarioAplicado: string;
  quantidade: number;
  subtotal: string;
  descricao: string;
  adicionais: AdicionalAplicado[];
}

export interface Pedido {
  id: number;
  status: StatusPedido;
  abertoEm: string;
  pagoEm: string | null;
  formaPagamento: FormaPagamento | null;
  valorTotal: string;
  itens: ItemPedido[];
}

export interface Simulacao {
  combinacaoId: number;
  descricao: string;
  precoBase: string;
  valorUnitario: string;
  quantidade: number;
  subtotal: string;
  adicionais: AdicionalAplicado[];
}

export interface TotalPorForma {
  formaPagamento: FormaPagamento;
  valor: string;
  quantidadePedidos: number;
}

export interface Fechamento {
  inicio: string;
  fim: string;
  totalArrecadado: string;
  quantidadePedidosPagos: number;
  porFormaPagamento: TotalPorForma[];
}
