import { useEffect, useMemo, useState } from 'react';
import { api, ErroApi, query } from '../api/cliente';
import type {
  Cardapio,
  CardapioCombinacao,
  FormaPagamento,
  ItemPedido,
  Pedido,
  Simulacao,
} from '../api/tipos';
import { Alerta } from '../components/Alerta';
import { Carregando } from '../components/Carregando';
import { ConfirmacaoDialogo } from '../components/ConfirmacaoDialogo';
import { Icone } from '../components/Icone';
import {
  formatarDataHora,
  formatarHora,
  formatarMoeda,
  NOME_CATEGORIA,
  NOME_FORMA_PAGAMENTO,
} from '../utils/formatacao';
import { descreverItem } from '../utils/descricaoItem';

const FORMAS: FormaPagamento[] = ['DINHEIRO', 'PIX', 'CARTAO'];
const FILTROS = ['Todos', 'Bases', 'Frutas', 'Caldas', 'Acompanhamentos'] as const;
type FiltroProduto = (typeof FILTROS)[number];

const IMAGENS_BASES: Record<string, string> = {
  acai: '/imagens/acai.webp',
  cupuacu: '/imagens/cupuacu.webp',
};

const IMAGENS_ADICIONAIS: Record<string, string> = {
  banana: '/imagens/banana.webp',
  morango: '/imagens/morango.webp',
  granola: '/imagens/granola.webp',
  'leite condensado': '/imagens/leite-condensado.webp',
};

const EMOJIS_ADICIONAIS: Record<string, string> = {
  kiwi: '🥝',
  'calda de chocolate': '🍫',
  mel: '🍯',
  pacoca: '🥜',
  'leite em po': '🥛',
};

function mensagemDe(e: unknown): string {
  return e instanceof Error ? e.message : 'Erro inesperado.';
}

function normalizarBusca(valor: string): string {
  return valor.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

export function Balcao() {
  // ----- Catálogo do balcão -----
  const [cardapio, setCardapio] = useState<Cardapio | null>(null);
  const [erroCardapio, setErroCardapio] = useState<string | null>(null);
  const [busca, setBusca] = useState('');
  const [filtro, setFiltro] = useState<FiltroProduto>('Todos');

  // ----- Montagem do item -----
  const [baseNome, setBaseNome] = useState('');
  const [volumeMl, setVolumeMl] = useState<number | null>(null);
  const [quantidadeTexto, setQuantidadeTexto] = useState('1');
  const [adicionaisSel, setAdicionaisSel] = useState<number[]>([]);
  const [simulacao, setSimulacao] = useState<Simulacao | null>(null);
  const [carregandoSimulacao, setCarregandoSimulacao] = useState(false);
  const [erroItem, setErroItem] = useState<string | null>(null);

  // ----- Pedido atual -----
  const [pedido, setPedido] = useState<Pedido | null>(null);
  const [processandoPedido, setProcessandoPedido] = useState(false);
  const [forma, setForma] = useState<FormaPagamento | null>(null);
  const [confirmandoPagamento, setConfirmandoPagamento] = useState(false);
  const [erroPedido, setErroPedido] = useState<string | null>(null);
  const [pagoAgora, setPagoAgora] = useState<Pedido | null>(null);

  // ----- Pedidos abertos e pagos -----
  const [abertos, setAbertos] = useState<Pedido[]>([]);
  const [pagos, setPagos] = useState<Pedido[]>([]);
  const [detalhePago, setDetalhePago] = useState<number | null>(null);
  const [excluirAberto, setExcluirAberto] = useState<Pedido | null>(null);

  const quantidade = Number(quantidadeTexto);
  const quantidadeValida = Number.isInteger(quantidade) && quantidade >= 1;

  const combinacoesDaBase = useMemo<CardapioCombinacao[]>(
    () => (cardapio ? cardapio.combinacoes.filter((c) => c.base === baseNome) : []),
    [cardapio, baseNome],
  );
  const combinacaoSelecionada = combinacoesDaBase.find((c) => c.volumeMl === volumeMl) ?? null;
  const adicionaisKey = [...adicionaisSel].sort((a, b) => a - b).join(',');
  const termoBusca = normalizarBusca(busca.trim());
  const basesVisiveis = cardapio?.bases.filter((base) =>
    filtro !== 'Frutas' && filtro !== 'Caldas' && filtro !== 'Acompanhamentos'
    && normalizarBusca(base).includes(termoBusca)) ?? [];
  const categoriasAdicionais = [
    { filtro: 'Frutas' as const, categoria: 'FRUTA' as const, itens: cardapio?.fruta ?? [] },
    { filtro: 'Caldas' as const, categoria: 'CALDA' as const, itens: cardapio?.calda ?? [] },
    { filtro: 'Acompanhamentos' as const, categoria: 'ACOMPANHAMENTO' as const, itens: cardapio?.acompanhamento ?? [] },
  ].filter((grupo) => filtro === 'Todos' || filtro === grupo.filtro)
    .map((grupo) => ({
      ...grupo,
      itens: grupo.itens.filter((adicional) => normalizarBusca(adicional.nome).includes(termoBusca)),
    }))
    .filter((grupo) => grupo.itens.length > 0);
  const adicionaisSelecionados = [
    ...(cardapio?.fruta ?? []),
    ...(cardapio?.calda ?? []),
    ...(cardapio?.acompanhamento ?? []),
  ].filter((adicional) => adicionaisSel.includes(adicional.id));
  const possuiResultados = basesVisiveis.length > 0 || categoriasAdicionais.length > 0;

  // Carrega cardápio, pedidos abertos e pagos ao abrir a tela.
  useEffect(() => {
    api.get<Cardapio>('/api/cardapio')
      .then((c) => {
        setCardapio(c);
        if (c.bases.length) setBaseNome(c.bases[0]);
      })
      .catch((e) => setErroCardapio(mensagemDe(e)));
    void carregarListas();
  }, []);

  async function carregarListas() {
    try {
      const [listaAbertos, listaPagos] = await Promise.all([
        api.get<Pedido[]>(`/api/pedidos${query({ status: 'ABERTO' })}`),
        api.get<Pedido[]>(`/api/pedidos${query({ status: 'PAGO' })}`),
      ]);
      setAbertos(listaAbertos);
      setPagos(listaPagos.slice(0, 10));
    } catch {
      // Lista de apoio: falha não impede o atendimento.
    }
  }

  // Simulação oficial do item pelo backend, sempre que a escolha muda.
  useEffect(() => {
    if (!combinacaoSelecionada || !quantidadeValida) {
      setSimulacao(null);
      setCarregandoSimulacao(false);
      return;
    }
    let ativo = true;
    setCarregandoSimulacao(true);
    api
      .post<Simulacao>('/api/pedidos/simular-item', {
        combinacaoId: combinacaoSelecionada.combinacaoId,
        quantidade,
        adicionalIds: adicionaisSel,
      })
      .then((s) => {
        if (ativo) {
          setSimulacao(s);
          setErroItem(null);
        }
      })
      .catch((e) => {
        if (ativo) {
          setSimulacao(null);
          setErroItem(mensagemDe(e));
        }
      })
      .finally(() => {
        if (ativo) setCarregandoSimulacao(false);
      });
    return () => {
      ativo = false;
    };
  }, [combinacaoSelecionada?.combinacaoId, quantidadeTexto, adicionaisKey]);

  const volumesDaBase = useMemo(
    () => combinacoesDaBase.map((c) => c.volumeMl).sort((a, b) => a - b),
    [combinacoesDaBase],
  );

  function escolherBase(nome: string) {
    setBaseNome(nome);
    setVolumeMl(null);
    setSimulacao(null);
  }

  function alternarAdicional(id: number) {
    setAdicionaisSel((atual) => (atual.includes(id) ? atual.filter((x) => x !== id) : [...atual, id]));
  }

  function ajustarQuantidadeMontagem(delta: number) {
    const atual = Number(quantidadeTexto);
    setQuantidadeTexto(String(Math.max(1, (Number.isFinite(atual) ? atual : 1) + delta)));
  }

  function limparMontagem() {
    setVolumeMl(null);
    setQuantidadeTexto('1');
    setAdicionaisSel([]);
    setSimulacao(null);
    setErroItem(null);
  }

  /** Cria o pedido apenas ao incluir o primeiro item, e inclui o item no backend. */
  async function incluirItem() {
    if (!combinacaoSelecionada || !quantidadeValida) return;
    setProcessandoPedido(true);
    setErroItem(null);
    setErroPedido(null);
    setPagoAgora(null);
    try {
      const atual = pedido ?? (await api.post<Pedido>('/api/pedidos'));
      const atualizado = await api.post<Pedido>(`/api/pedidos/${atual.id}/itens`, {
        combinacaoId: combinacaoSelecionada.combinacaoId,
        quantidade,
        adicionalIds: adicionaisSel,
      });
      setPedido(atualizado);
      setForma(null);
      limparMontagem();
      void carregarListas();
    } catch (e) {
      setErroItem(mensagemDe(e));
    } finally {
      setProcessandoPedido(false);
    }
  }

  async function alterarQuantidade(item: ItemPedido, novaQuantidade: number) {
    if (!pedido || !Number.isInteger(novaQuantidade) || novaQuantidade < 1) {
      setErroPedido('A quantidade deve ser um número inteiro maior ou igual a 1.');
      return;
    }
    setProcessandoPedido(true);
    setErroPedido(null);
    try {
      const atualizado = await api.put<Pedido>(`/api/pedidos/${pedido.id}/itens/${item.id}`, {
        combinacaoId: item.combinacaoId,
        quantidade: novaQuantidade,
        adicionalIds: item.adicionais.map((a) => a.adicionalId),
      });
      setPedido(atualizado);
    } catch (e) {
      setErroPedido(mensagemDe(e));
      await sincronizarPedido();
    } finally {
      setProcessandoPedido(false);
    }
  }

  async function removerItem(item: ItemPedido) {
    if (!pedido) return;
    setProcessandoPedido(true);
    setErroPedido(null);
    try {
      const atualizado = await api.excluir<Pedido>(`/api/pedidos/${pedido.id}/itens/${item.id}`);
      setPedido(atualizado);
    } catch (e) {
      setErroPedido(mensagemDe(e));
      await sincronizarPedido();
    } finally {
      setProcessandoPedido(false);
    }
  }

  async function sincronizarPedido() {
    if (!pedido) return;
    try {
      setPedido(await api.get<Pedido>(`/api/pedidos/${pedido.id}`));
    } catch {
      // Mantém a tela atual se a consulta falhar.
    }
  }

  async function confirmarPagamento() {
    if (!pedido || !forma) return;
    setProcessandoPedido(true);
    setErroPedido(null);
    try {
      const pago = await api.post<Pedido>(`/api/pedidos/${pedido.id}/pagamento`, { formaPagamento: forma });
      setConfirmandoPagamento(false);
      setPagoAgora(pago);
      setPedido(null);
      setForma(null);
      limparMontagem();
      void carregarListas();
    } catch (e) {
      setConfirmandoPagamento(false);
      setErroPedido(mensagemDe(e));
      // Pedido pode já ter sido pago por outra operação: sincroniza para mostrar o estado real.
      if (e instanceof ErroApi && e.status === 409) {
        setPedido(null);
        setForma(null);
        void carregarListas();
      } else {
        await sincronizarPedido();
      }
    } finally {
      setProcessandoPedido(false);
    }
  }

  async function retomar(p: Pedido) {
    setErroPedido(null);
    setPagoAgora(null);
    try {
      setPedido(await api.get<Pedido>(`/api/pedidos/${p.id}`));
      setForma(null);
    } catch (e) {
      setErroPedido(mensagemDe(e));
    }
  }

  async function excluirPedidoAberto(p: Pedido) {
    setProcessandoPedido(true);
    try {
      await api.excluir(`/api/pedidos/${p.id}`);
      if (pedido?.id === p.id) setPedido(null);
      setExcluirAberto(null);
      await carregarListas();
    } catch (e) {
      setErroPedido(mensagemDe(e));
      setExcluirAberto(null);
    } finally {
      setProcessandoPedido(false);
    }
  }

  function novoPedido() {
    setPagoAgora(null);
    setPedido(null);
    setForma(null);
    setErroPedido(null);
  }

  if (erroCardapio) {
    return <Alerta tipo="erro">Não foi possível carregar o cardápio: {erroCardapio}</Alerta>;
  }
  if (!cardapio) {
    return <Carregando texto="Carregando cardápio..." />;
  }

  const podeIncluir = !!combinacaoSelecionada && quantidadeValida && !!simulacao && !processandoPedido && !carregandoSimulacao;
  const itens = pedido?.itens ?? [];
  const podePagar = !!pedido && itens.length > 0 && !!forma && !processandoPedido;

  return (
    <section className="pagina-balcao">
      <h1>Balcão</h1>
      {pagoAgora && (
        <div className="confirmacao" role="status">
          <span className="confirmacao__icone"><Icone nome="confirmar" /></span>
          <div className="confirmacao__texto">
            <h2>Pagamento registrado</h2>
            <p>
              Pedido nº <strong>{pagoAgora.id}</strong> pago em <strong>{NOME_FORMA_PAGAMENTO[pagoAgora.formaPagamento ?? '']}</strong>
              {' '}às {pagoAgora.pagoEm ? formatarHora(pagoAgora.pagoEm) : '—'} ({pagoAgora.pagoEm ? formatarDataHora(pagoAgora.pagoEm) : ''}).
            </p>
            <p className="confirmacao__total">Total: {formatarMoeda(pagoAgora.valorTotal)}</p>
            <button type="button" className="botao botao--primario" onClick={novoPedido}>Iniciar novo pedido</button>
          </div>
        </div>
      )}

      <div className="balcao">
        <div className="vitrine">
          <div className="destaque">
            <div className="destaque__texto">
              <p className="destaque__titulo">Monte do<span>seu jeito!</span></p>
              <p className="destaque__subtitulo">Escolha a base, o tamanho e os adicionais.</p>
            </div>
            <img className="destaque__foto" src="/imagens/hero.webp" alt="" />
          </div>

          {erroItem && <Alerta tipo="erro">{erroItem}</Alerta>}

          <div className="filtros">
            <label className="busca">
              <Icone nome="buscar" />
              <span className="sr-only">Buscar produto</span>
              <input
                type="search"
                aria-label="Buscar produto"
                placeholder="Buscar produto..."
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
              />
            </label>
            <div className="chips" role="group" aria-label="Mostrar">
              {FILTROS.map((opcao) => (
                <button
                  key={opcao}
                  type="button"
                  className={`chip${filtro === opcao ? ' chip--ativo' : ''}`}
                  aria-pressed={filtro === opcao}
                  onClick={() => setFiltro(opcao)}
                >
                  {opcao}
                </button>
              ))}
            </div>
          </div>

          {(filtro === 'Todos' || filtro === 'Bases') && basesVisiveis.length > 0 && (
            <fieldset className="secao">
              <legend className="secao__titulo">Escolha sua base</legend>
              <div className="grade-produtos grade-produtos--bases">
                {basesVisiveis.map((base) => {
                  const precos = cardapio.combinacoes.filter((combinacao) => combinacao.base === base);
                  const menorPreco = precos.reduce<string | null>((menor, combinacao) =>
                    menor === null || Number(combinacao.preco) < Number(menor) ? combinacao.preco : menor, null);
                  const imagem = IMAGENS_BASES[normalizarBusca(base)];
                  const selecionada = baseNome === base;
                  return (
                    <label key={base} className={`produto${selecionada ? ' produto--ativo' : ''}${!menorPreco ? ' produto--indisponivel' : ''}`}>
                      <input
                        className="sr-only"
                        type="radio"
                        name="base"
                        value={base}
                        checked={selecionada}
                        disabled={!menorPreco}
                        onChange={() => escolherBase(base)}
                      />
                      {imagem ? (
                        <img className="produto__foto" src={imagem} alt="" />
                      ) : (
                        <span className="produto__foto foto--icone" aria-hidden="true">🍧</span>
                      )}
                      <span className="produto__info">
                        <span className="produto__nome">{base}</span>
                        <span className="produto__preco">
                          {menorPreco ? `A partir de ${formatarMoeda(menorPreco)}` : 'Sem preço ativo'}
                        </span>
                      </span>
                      <span className="produto__acao" aria-hidden="true">
                        <Icone nome={selecionada ? 'confirmar' : 'mais'} />
                      </span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
          )}

          {(filtro === 'Todos' || filtro === 'Bases') && basesVisiveis.includes(baseNome) && volumesDaBase.length > 0 && (
            <fieldset className="secao">
              <legend className="secao__titulo">Escolha o tamanho ({baseNome})</legend>
              <div className="tamanhos">
                {volumesDaBase.map((volume) => {
                  const combinacao = combinacoesDaBase.find((item) => item.volumeMl === volume);
                  return (
                    <label key={volume} className={`tamanho${volumeMl === volume ? ' tamanho--ativo' : ''}`}>
                      <input
                        className="sr-only"
                        type="radio"
                        name="tamanho"
                        value={volume}
                        checked={volumeMl === volume}
                        onChange={() => setVolumeMl(volume)}
                      />
                      <strong>{volume} ml</strong>
                      <span>{formatarMoeda(combinacao?.preco)}</span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
          )}

          {categoriasAdicionais.length > 0 && (
            <section className="secao" aria-labelledby="titulo-adicionais">
              <h2 id="titulo-adicionais" className="secao__titulo">Adicionais</h2>
              {categoriasAdicionais.map((grupo) => (
                <fieldset key={grupo.categoria} className="secao__grupo">
                  <legend className="secao__subtitulo">{NOME_CATEGORIA[grupo.categoria]}</legend>
                  <div className="grade-produtos grade-produtos--adicionais">
                    {grupo.itens.map((adicional) => {
                      const nomeNormalizado = normalizarBusca(adicional.nome);
                      const imagem = IMAGENS_ADICIONAIS[nomeNormalizado];
                      return (
                        <label
                          key={adicional.id}
                          className={`produto produto--adicional${adicionaisSel.includes(adicional.id) ? ' produto--ativo' : ''}`}
                        >
                          <input
                            className="sr-only"
                            type="checkbox"
                            checked={adicionaisSel.includes(adicional.id)}
                            onChange={() => alternarAdicional(adicional.id)}
                          />
                          {imagem ? (
                            <img className="produto__foto" src={imagem} alt="" />
                          ) : (
                            <span className="produto__foto foto--icone" aria-hidden="true">
                              {EMOJIS_ADICIONAIS[nomeNormalizado] ?? '🍓'}
                            </span>
                          )}
                          <span className="produto__info">
                            <span className="produto__nome">{adicional.nome}</span>
                            <span className="produto__preco">{formatarMoeda(adicional.preco)}</span>
                          </span>
                          <span className="produto__acao" aria-hidden="true">
                            <Icone nome={adicionaisSel.includes(adicional.id) ? 'confirmar' : 'mais'} />
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </fieldset>
              ))}
            </section>
          )}

          {!possuiResultados && (
            <p className="conteudo__vazio">Nenhum produto encontrado para “{busca}”.</p>
          )}
        </div>

        <aside className="pedido" aria-label="Pedido atual">
          <h2 className="pedido__titulo">
            <Icone nome="carrinho" />
            Pedido atual
            {pedido && <span className="pedido__numero">nº {pedido.id}</span>}
          </h2>
          {erroPedido && <Alerta tipo="erro">{erroPedido}</Alerta>}

          <div className="montagem">
            <p className="montagem__rotulo">Montando o item</p>
            <p className="montagem__descricao">
              <strong>{baseNome || 'Escolha a base'}</strong>
              {' · '}
              {volumeMl ? `${volumeMl} ml` : <span className="montagem__falta">escolha o tamanho</span>}
            </p>
            <p className="montagem__adicionais">
              {adicionaisSelecionados.length
                ? adicionaisSelecionados.map((adicional) => adicional.nome).join(', ')
                : 'Sem adicionais'}
            </p>
            <div className="montagem__linha">
              <div className="contador">
                <button
                  type="button"
                  className="contador__botao"
                  aria-label="Diminuir quantidade"
                  disabled={Number(quantidadeTexto) <= 1}
                  onClick={() => ajustarQuantidadeMontagem(-1)}
                >
                  <Icone nome="menos" />
                </button>
                <label className="sr-only" htmlFor="quantidade-montagem">Quantidade</label>
                <input
                  id="quantidade-montagem"
                  className="contador__valor"
                  type="number"
                  min={1}
                  step={1}
                  value={quantidadeTexto}
                  aria-invalid={!quantidadeValida}
                  aria-describedby={!quantidadeValida ? 'quantidade-erro' : undefined}
                  onChange={(e) => setQuantidadeTexto(e.target.value)}
                />
                <button
                  type="button"
                  className="contador__botao contador__botao--mais"
                  aria-label="Aumentar quantidade"
                  onClick={() => ajustarQuantidadeMontagem(1)}
                >
                  <Icone nome="mais" />
                </button>
              </div>
              <div className="montagem__valores" aria-live="polite">
                {carregandoSimulacao ? (
                  <small>Calculando...</small>
                ) : simulacao ? (
                  <>
                    <small>Subtotal ({simulacao.quantidade}×)</small>
                    <strong>{formatarMoeda(simulacao.subtotal)}</strong>
                  </>
                ) : (
                  <small>Escolha o tamanho para ver o preço.</small>
                )}
              </div>
            </div>
            {!quantidadeValida && (
              <small id="quantidade-erro" className="campo__erro">Informe um número inteiro maior ou igual a 1.</small>
            )}
            <button
              type="button"
              className="botao botao--primario botao--largo"
              disabled={!podeIncluir}
              onClick={incluirItem}
            >
              <Icone nome="mais" />
              {processandoPedido ? 'Incluindo...' : 'Incluir no pedido'}
            </button>
          </div>

          {itens.length === 0 ? (
            <p className="pedido__vazio">Nenhum item ainda. Monte o item na vitrine e inclua no pedido.</p>
          ) : (
            <ul className="pedido__itens">
              {itens.map((item) => {
                const imagem = IMAGENS_BASES[normalizarBusca(item.base)];
                return (
                  <li key={item.id} className="pedido-item">
                    {imagem ? (
                      <img className="pedido-item__foto" src={imagem} alt="" />
                    ) : (
                      <span className="pedido-item__foto foto--icone" aria-hidden="true">🍧</span>
                    )}
                    <div>
                      <p className="pedido-item__nome">
                        {item.base} · {item.volumeMl} ml
                      </p>
                      <p className="pedido-item__adicionais">
                        {item.adicionais.length ? item.adicionais.map((a) => a.nome).join(', ') : 'Sem adicionais'}
                      </p>
                      <div className="pedido-item__linha">
                        <div className="contador contador--compacto" aria-label={`Quantidade: ${item.quantidade}`}>
                          <button
                            type="button"
                            className="contador__botao"
                            aria-label={`Diminuir quantidade de ${item.descricao}`}
                            disabled={processandoPedido || item.quantidade <= 1}
                            onClick={() => void alterarQuantidade(item, item.quantidade - 1)}
                          >
                            <Icone nome="menos" />
                          </button>
                          <span className="contador__numero">{item.quantidade}</span>
                          <button
                            type="button"
                            className="contador__botao contador__botao--mais"
                            aria-label={`Aumentar quantidade de ${item.descricao}`}
                            disabled={processandoPedido}
                            onClick={() => void alterarQuantidade(item, item.quantidade + 1)}
                          >
                            <Icone nome="mais" />
                          </button>
                        </div>
                        <strong className="pedido-item__subtotal">{formatarMoeda(item.subtotal)}</strong>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="botao-icone"
                      aria-label={`Remover ${item.descricao} do pedido`}
                      disabled={processandoPedido}
                      onClick={() => void removerItem(item)}
                    >
                      <Icone nome="remover" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          <div className="pedido__rodape">
            <div className="total">
              <span>Total</span>
              <strong>{formatarMoeda(pedido?.valorTotal ?? 0)}</strong>
            </div>

            <fieldset className="pagamento">
              <legend className="pagamento__titulo">Forma de pagamento</legend>
              <div className="pagamento__opcoes">
                {FORMAS.map((f) => (
                  <button
                    key={f}
                    type="button"
                    aria-pressed={forma === f}
                    className={`pagamento__opcao${forma === f ? ' pagamento__opcao--ativa' : ''}`}
                    disabled={!pedido || itens.length === 0 || processandoPedido}
                    onClick={() => setForma(f)}
                  >
                    <Icone nome={f === 'DINHEIRO' ? 'dinheiro' : f === 'PIX' ? 'pix' : 'cartao'} />
                    {NOME_FORMA_PAGAMENTO[f]}
                  </button>
                ))}
              </div>
            </fieldset>

            <button
              type="button"
              className="botao botao--finalizar"
              disabled={!podePagar}
              onClick={() => setConfirmandoPagamento(true)}
            >
              <Icone nome="inicio" />
              <span>{processandoPedido ? 'Processando...' : 'Finalizar pedido'}</span>
              <Icone nome="seta" />
            </button>
            <p className="pedido__nota">Confirme o recebimento para concluir.</p>
          </div>
        </aside>
      </div>

      <div className="apoio">
        <div className="painel">
          <h2><Icone nome="relogio" /> Pedidos abertos</h2>
          {abertos.length === 0 && <p className="conteudo__vazio">Nenhum pedido aberto.</p>}
          <ul className="lista-simples">
            {abertos.map((p) => (
              <li key={p.id}>
                <span>Pedido nº {p.id} · {p.itens.length} item(ns) · {formatarMoeda(p.valorTotal)}</span>
                <span className="acoes-linha">
                  <button type="button" className="botao botao--secundario botao--pequeno" onClick={() => retomar(p)}>Retomar</button>
                  <button type="button" className="botao botao--perigo botao--pequeno" onClick={() => setExcluirAberto(p)}>Excluir</button>
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="painel">
          <h2><Icone nome="confirmar" /> Pedidos pagos recentes</h2>
          {pagos.length === 0 && <p className="conteudo__vazio">Nenhum pedido pago ainda.</p>}
          <ul className="lista-simples">
            {pagos.map((p) => (
              <li key={p.id}>
                <div className="linha-pago">
                  <span>
                    Nº {p.id} · {p.pagoEm ? formatarDataHora(p.pagoEm) : ''} · {NOME_FORMA_PAGAMENTO[p.formaPagamento ?? '']} · <strong>{formatarMoeda(p.valorTotal)}</strong>
                  </span>
                  <button type="button" className="botao botao--secundario botao--pequeno" aria-expanded={detalhePago === p.id}
                    onClick={() => setDetalhePago(detalhePago === p.id ? null : p.id)}>
                    {detalhePago === p.id ? 'Ocultar' : 'Detalhes'}
                  </button>
                </div>
                {detalhePago === p.id && (
                  <ul className="detalhe-pago">
                    {p.itens.map((i) => (
                      <li key={i.id}>
                        {descreverItem({ base: i.base, volumeMl: i.volumeMl, adicionais: i.adicionais })} · {i.quantidade}× {formatarMoeda(i.valorUnitarioAplicado)} = {formatarMoeda(i.subtotal)}
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {confirmandoPagamento && pedido && (
        <ConfirmacaoDialogo
          titulo="Confirmar recebimento?"
          textoConfirmar="Confirmar pagamento"
          processando={processandoPedido}
          onConfirmar={confirmarPagamento}
          onCancelar={() => setConfirmandoPagamento(false)}
        >
          <p>Pedido nº <strong>{pedido.id}</strong> · {itens.length} item(ns)</p>
          <ul>
            {itens.map((i) => (
              <li key={i.id}>{i.quantidade}× {descreverItem({ base: i.base, volumeMl: i.volumeMl, adicionais: i.adicionais })} = {formatarMoeda(i.subtotal)}</li>
            ))}
          </ul>
          <p>Forma: <strong>{forma ? NOME_FORMA_PAGAMENTO[forma] : '—'}</strong></p>
          <p>Total: <strong>{formatarMoeda(pedido.valorTotal)}</strong></p>
          <p className="texto-apoio">Após confirmar, o pedido não poderá mais ser alterado.</p>
        </ConfirmacaoDialogo>
      )}

      {excluirAberto && (
        <ConfirmacaoDialogo
          titulo="Excluir pedido aberto?"
          textoConfirmar="Excluir pedido"
          perigo
          processando={processandoPedido}
          onConfirmar={() => excluirPedidoAberto(excluirAberto)}
          onCancelar={() => setExcluirAberto(null)}
        >
          <p>O pedido nº {excluirAberto.id} e seus itens serão removidos. Esta ação não pode ser desfeita.</p>
        </ConfirmacaoDialogo>
      )}
    </section>
  );
}
