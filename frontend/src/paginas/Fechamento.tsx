import { useEffect, useState, type FormEvent } from 'react';
import { api, query } from '../api/cliente';
import type { Fechamento as FechamentoDto, Pedido } from '../api/tipos';
import { Alerta } from '../components/Alerta';
import { Carregando } from '../components/Carregando';
import { descreverItem } from '../utils/descricaoItem';
import {
  formatarData,
  formatarDataHora,
  formatarMoeda,
  hojeNoFusoDaLoja,
  inicioDoDiaNaLoja,
  NOME_FORMA_PAGAMENTO,
  somarDias,
} from '../utils/formatacao';

interface Periodo {
  dataInicial: string;
  dataFinal: string;
}

export function Fechamento() {
  const hoje = hojeNoFusoDaLoja();
  const [campos, setCampos] = useState<Periodo>({ dataInicial: hoje, dataFinal: hoje });
  const [aplicado, setAplicado] = useState<Periodo>({ dataInicial: hoje, dataFinal: hoje });
  const [dados, setDados] = useState<FechamentoDto | null>(null);
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [erroPeriodo, setErroPeriodo] = useState<string | null>(null);

  useEffect(() => {
    let ativo = true;
    setCarregando(true);
    setErro(null);

    const inicio = inicioDoDiaNaLoja(aplicado.dataInicial);
    const fim = inicioDoDiaNaLoja(somarDias(aplicado.dataFinal, 1));

    Promise.all([
      api.get<FechamentoDto>(`/api/relatorios/faturamento${query({ dataInicial: aplicado.dataInicial, dataFinal: aplicado.dataFinal })}`),
      api.get<Pedido[]>(`/api/pedidos${query({ status: 'PAGO', inicio, fim })}`),
    ])
      .then(([fechamento, listaPagos]) => {
        if (!ativo) return;
        setDados(fechamento);
        setPedidos(listaPagos);
      })
      .catch((e: unknown) => {
        if (!ativo) return;
        setErro(e instanceof Error ? e.message : 'Erro inesperado.');
        setDados(null);
        setPedidos([]);
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });

    return () => {
      ativo = false;
    };
  }, [aplicado]);

  function enviar(e: FormEvent) {
    e.preventDefault();
    if (!campos.dataInicial || !campos.dataFinal) {
      setErroPeriodo('Informe a data inicial e a data final.');
      return;
    }
    if (campos.dataFinal < campos.dataInicial) {
      setErroPeriodo('A data final não pode ser anterior à data inicial.');
      return;
    }
    setErroPeriodo(null);
    setAplicado({ ...campos });
  }

  function usarHoje() {
    const h = hojeNoFusoDaLoja();
    const novo = { dataInicial: h, dataFinal: h };
    setCampos(novo);
    setErroPeriodo(null);
    setAplicado(novo);
  }

  const semVendas = dados !== null && dados.quantidadePedidosPagos === 0;

  return (
    <section>
      <h1>Fechamento de caixa</h1>

      <form className="filtro-periodo" onSubmit={enviar} noValidate>
        <div className="campo">
          <label htmlFor="data-inicial">Data inicial</label>
          <input id="data-inicial" type="date" value={campos.dataInicial}
            onChange={(e) => setCampos({ ...campos, dataInicial: e.target.value })} />
        </div>
        <div className="campo">
          <label htmlFor="data-final">Data final</label>
          <input id="data-final" type="date" value={campos.dataFinal}
            onChange={(e) => setCampos({ ...campos, dataFinal: e.target.value })} />
        </div>
        <div className="filtro-periodo__acoes">
          <button type="submit" className="botao botao--primario" disabled={carregando}>Consultar</button>
          <button type="button" className="botao botao--secundario" onClick={usarHoje} disabled={carregando}>Hoje</button>
        </div>
      </form>
      {erroPeriodo && <Alerta tipo="erro">{erroPeriodo}</Alerta>}

      <p className="texto-apoio">
        Período: {formatarData(aplicado.dataInicial)} a {formatarData(aplicado.dataFinal)} (horário de São Paulo).
        Somente pedidos pagos; pedidos abertos não entram.
      </p>

      {carregando && <Carregando texto="Carregando fechamento..." />}
      {!carregando && erro && <Alerta tipo="erro">Não foi possível carregar o fechamento: {erro}</Alerta>}

      {!carregando && !erro && dados && (
        <>
          {semVendas && <Alerta tipo="aviso">Nenhuma venda paga neste período.</Alerta>}

          <div className="cartoes">
            <div className="cartao cartao--destaque">
              <span>Total arrecadado</span>
              <strong>{formatarMoeda(dados.totalArrecadado)}</strong>
            </div>
            <div className="cartao">
              <span>Pedidos pagos</span>
              <strong>{dados.quantidadePedidosPagos}</strong>
            </div>
            {dados.porFormaPagamento.map((f) => (
              <div className="cartao" key={f.formaPagamento}>
                <span>{NOME_FORMA_PAGAMENTO[f.formaPagamento]}</span>
                <strong>{formatarMoeda(f.valor)}</strong>
                <small>{f.quantidadePedidos} pedido(s)</small>
              </div>
            ))}
          </div>

          <h2>Pedidos pagos no período</h2>
          {pedidos.length === 0 ? (
            <p className="conteudo__vazio">Nenhuma venda paga neste período.</p>
          ) : (
            <div className="tabela-rolavel">
              <table className="tabela">
                <thead>
                  <tr>
                    <th>Nº</th>
                    <th>Pago em</th>
                    <th>Forma</th>
                    <th>Itens</th>
                    <th>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {pedidos.map((p) => (
                    <tr key={p.id}>
                      <td>{p.id}</td>
                      <td>{p.pagoEm ? formatarDataHora(p.pagoEm) : '—'}</td>
                      <td>{p.formaPagamento ? NOME_FORMA_PAGAMENTO[p.formaPagamento] : '—'}</td>
                      <td>
                        <ul className="lista-compacta">
                          {p.itens.map((i) => (
                            <li key={i.id}>
                              {i.quantidade}× {descreverItem({ base: i.base, volumeMl: i.volumeMl, adicionais: i.adicionais })}
                            </li>
                          ))}
                        </ul>
                      </td>
                      <td>{formatarMoeda(p.valorTotal)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </section>
  );
}
