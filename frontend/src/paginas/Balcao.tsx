import { useEffect, useMemo, useState } from 'react';
import { api, ErroApi, query } from '../api/cliente';
import type {
  Cardapio,
  CardapioAdicional,
  CardapioCombinacao,
  FormaPagamento,
  ItemPedido,
  Pedido,
  Simulacao,
} from '../api/tipos';
import { Alerta } from '../components/Alerta';
import { Carregando } from '../components/Carregando';
import { ConfirmacaoDialogo } from '../components/ConfirmacaoDialogo';
import {
  formatarDataHora,
  formatarHora,
  formatarMoeda,
  NOME_CATEGORIA,
  NOME_FORMA_PAGAMENTO,
} from '../utils/formatacao';
import { descreverItem } from '../utils/descricaoItem';

const FORMAS: FormaPagamento[] = ['DINHEIRO', 'PIX', 'CARTAO'];

function mensagemDe(e: unknown): string {
  return e instanceof Error ? e.message : 'Erro inesperado.';
}

export function Balcao() {
  // ----- Catálogo do balcão -----
  const [cardapio, setCardapio] = useState<Cardapio | null>(null);
  const [erroCardapio, setErroCardapio] = useState<string | null>(null);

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
    <section>
      <h1>Balcão</h1>
      {pagoAgora && (
        <div className="confirmacao" role="status">
          <h2>Pagamento registrado</h2>
          <p>
            Pedido nº <strong>{pagoAgora.id}</strong> pago em <strong>{NOME_FORMA_PAGAMENTO[pagoAgora.formaPagamento ?? '']}</strong>
            {' '}às {pagoAgora.pagoEm ? formatarHora(pagoAgora.pagoEm) : '—'} ({pagoAgora.pagoEm ? formatarDataHora(pagoAgora.pagoEm) : ''}).
          </p>
          <p className="confirmacao__total">Total: {formatarMoeda(pagoAgora.valorTotal)}</p>
          <button type="button" className="botao botao--primario" onClick={novoPedido}>Iniciar novo pedido</button>
        </div>
      )}

      <div className="balcao">
        {/* ---------- Montar item ---------- */}
        <div className="painel">
          <h2>Montar item</h2>
          {erroItem && <Alerta tipo="erro">{erroItem}</Alerta>}

          <div className="campo">
            <label htmlFor="base">Base</label>
            <select id="base" value={baseNome} onChange={(e) => escolherBase(e.target.value)}>
              {cardapio.bases.map((b) => <option key={b} value={b}>{b}</option>)}
            </select>
          </div>

          <fieldset className="grupo-opcoes">
            <legend>Tamanho</legend>
            <div className="opcoes">
              {volumesDaBase.map((v) => (
                <label key={v} className={`opcao${volumeMl === v ? ' opcao--ativa' : ''}`}>
                  <input type="radio" name="tamanho" value={v} checked={volumeMl === v} onChange={() => setVolumeMl(v)} />
                  {v} ml · {formatarMoeda(combinacoesDaBase.find((c) => c.volumeMl === v)?.preco)}
                </label>
              ))}
            </div>
          </fieldset>

          <div className="campo">
            <label htmlFor="quantidade">Quantidade</label>
            <input
              id="quantidade"
              type="number"
              min={1}
              step={1}
              value={quantidadeTexto}
              onChange={(e) => setQuantidadeTexto(e.target.value)}
              aria-invalid={!quantidadeValida}
              aria-describedby={!quantidadeValida ? 'quantidade-erro' : undefined}
            />
            {!quantidadeValida && <small id="quantidade-erro" className="campo__erro">Informe um número inteiro maior ou igual a 1.</small>}
          </div>

          {(['FRUTA', 'CALDA', 'ACOMPANHAMENTO'] as const).map((cat) => {
            const lista: CardapioAdicional[] = cardapio[cat === 'FRUTA' ? 'fruta' : cat === 'CALDA' ? 'calda' : 'acompanhamento'];
            if (lista.length === 0) return null;
            return (
              <fieldset key={cat} className="grupo-opcoes">
                <legend>{NOME_CATEGORIA[cat]}</legend>
                <div className="opcoes">
                  {lista.map((a) => (
                    <label key={a.id} className={`opcao${adicionaisSel.includes(a.id) ? ' opcao--ativa' : ''}`}>
                      <input type="checkbox" checked={adicionaisSel.includes(a.id)} onChange={() => alternarAdicional(a.id)} />
                      {a.nome} · {formatarMoeda(a.preco)}
                    </label>
                  ))}
                </div>
              </fieldset>
            );
          })}

          <div className="simulacao" aria-live="polite">
            {carregandoSimulacao && <p>Calculando...</p>}
            {!carregandoSimulacao && simulacao && (
              <>
                <p>Valor unitário: <strong>{formatarMoeda(simulacao.valorUnitario)}</strong></p>
                <p>Subtotal ({simulacao.quantidade}×): <strong>{formatarMoeda(simulacao.subtotal)}</strong></p>
              </>
            )}
            {!carregandoSimulacao && !simulacao && <p className="texto-apoio">Escolha base, tamanho e quantidade para ver o preço.</p>}
          </div>

          <button type="button" className="botao botao--primario botao--grande" disabled={!podeIncluir} onClick={incluirItem}>
            {processandoPedido ? 'Incluindo...' : 'Incluir no pedido'}
          </button>
        </div>

        {/* ---------- Pedido atual ---------- */}
        <div className="painel">
          <h2>Pedido {pedido ? `nº ${pedido.id}` : '(novo)'}</h2>
          {erroPedido && <Alerta tipo="erro">{erroPedido}</Alerta>}

          {itens.length === 0 ? (
            <p className="conteudo__vazio">Nenhum item. Monte o primeiro item ao lado.</p>
          ) : (
            <ul className="lista-itens">
              {itens.map((item) => (
                <li key={item.id} className="item">
                  <div className="item__descricao">
                    <strong>{descreverItem({ base: item.base, volumeMl: item.volumeMl, adicionais: item.adicionais })}</strong>
                    <small>{formatarMoeda(item.valorUnitarioAplicado)} cada</small>
                  </div>
                  <div className="item__controles">
                    <label className="sr-only" htmlFor={`qtd-${item.id}`}>Quantidade de {item.descricao}</label>
                    <input
                      id={`qtd-${item.id}`}
                      type="number"
                      min={1}
                      step={1}
                      className="input-quantidade"
                      defaultValue={item.quantidade}
                      key={`${item.id}-${item.quantidade}`}
                      disabled={processandoPedido}
                      onBlur={(e) => {
                        const v = Number(e.target.value);
                        if (v !== item.quantidade) void alterarQuantidade(item, v);
                      }}
                    />
                    <span className="item__subtotal">{formatarMoeda(item.subtotal)}</span>
                    <button type="button" className="botao botao--perigo botao--pequeno" disabled={processandoPedido} onClick={() => removerItem(item)}>
                      Remover
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}

          <div className="total">
            <span>Total do pedido</span>
            <strong>{formatarMoeda(pedido?.valorTotal ?? 0)}</strong>
          </div>

          <fieldset className="grupo-opcoes">
            <legend>Forma de pagamento</legend>
            <div className="opcoes opcoes--pagamento">
              {FORMAS.map((f) => (
                <button
                  key={f}
                  type="button"
                  aria-pressed={forma === f}
                  className={`botao ${forma === f ? 'botao--primario' : 'botao--secundario'}`}
                  disabled={!pedido || itens.length === 0 || processandoPedido}
                  onClick={() => setForma(f)}
                >
                  {NOME_FORMA_PAGAMENTO[f]}
                </button>
              ))}
            </div>
          </fieldset>

          <button
            type="button"
            className="botao botao--primario botao--grande"
            disabled={!podePagar}
            onClick={() => setConfirmandoPagamento(true)}
          >
            Confirmar pagamento
          </button>
          <p className="texto-apoio">Confirme só depois de receber o valor do cliente.</p>
        </div>
      </div>

      <div className="balcao balcao--apoio">
        <div className="painel">
          <h2>Pedidos abertos</h2>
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
          <h2>Pedidos pagos recentes</h2>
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
