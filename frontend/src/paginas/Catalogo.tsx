import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { api, ErroApi } from '../api/cliente';
import type { Adicional, Base, CampoErro, CategoriaAdicional, Combinacao, Tamanho } from '../api/tipos';
import { Alerta } from '../components/Alerta';
import { Campo } from '../components/Campo';
import { Carregando } from '../components/Carregando';
import { ConfirmacaoDialogo } from '../components/ConfirmacaoDialogo';
import { formatarMoeda, lerDecimal, NOME_CATEGORIA } from '../utils/formatacao';

type Aba = 'bases' | 'tamanhos' | 'precos' | 'adicionais';

const ABAS: { id: Aba; rotulo: string }[] = [
  { id: 'bases', rotulo: 'Bases' },
  { id: 'tamanhos', rotulo: 'Tamanhos' },
  { id: 'precos', rotulo: 'Preços' },
  { id: 'adicionais', rotulo: 'Adicionais' },
];

export function Catalogo() {
  const [aba, setAba] = useState<Aba>('bases');

  return (
    <section>
      <h1>Catálogo</h1>
      <p className="texto-apoio">Cadastre bases, tamanhos, preços por combinação e adicionais. Itens já vendidos não podem ser excluídos; desative-os.</p>
      <div role="tablist" aria-label="Seções do catálogo" className="abas">
        {ABAS.map((a) => (
          <button
            key={a.id}
            role="tab"
            type="button"
            id={`aba-${a.id}`}
            aria-selected={aba === a.id}
            aria-controls={`painel-${a.id}`}
            className={`aba${aba === a.id ? ' aba--ativa' : ''}`}
            onClick={() => setAba(a.id)}
          >
            {a.rotulo}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`painel-${aba}`} aria-labelledby={`aba-${aba}`}>
        {aba === 'bases' && <SecaoBases />}
        {aba === 'tamanhos' && <SecaoTamanhos />}
        {aba === 'precos' && <SecaoPrecos />}
        {aba === 'adicionais' && <SecaoAdicionais />}
      </div>
    </section>
  );
}

// ---------- Utilidades compartilhadas ----------

function mensagemDe(e: unknown): string {
  return e instanceof Error ? e.message : 'Erro inesperado.';
}

function useLista<T>(caminho: string) {
  const [itens, setItens] = useState<T[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  const recarregar = useCallback(async () => {
    setErro(null);
    try {
      setItens(await api.get<T[]>(caminho));
    } catch (e) {
      setErro(mensagemDe(e));
    }
  }, [caminho]);

  useEffect(() => {
    void recarregar();
  }, [recarregar]);

  return { itens, erro, recarregar };
}

interface Exclusao {
  id: number;
  nome: string;
}

/**
 * Fluxo de exclusão com confirmação. Se a API recusar com 409 (já vendido),
 * a mensagem é mostrada e oferece-se a desativação.
 */
function useExclusao(
  recarregar: () => Promise<void>,
  caminhoExcluir: (id: number) => string,
  desativar: (id: number) => Promise<void>,
) {
  const [pendente, setPendente] = useState<Exclusao | null>(null);
  const [processando, setProcessando] = useState(false);
  const [erro, setErro] = useState<{ mensagem: string; desativavel: boolean } | null>(null);

  const abrir = (item: Exclusao) => {
    setErro(null);
    setPendente(item);
  };
  const cancelar = useCallback(() => {
    setPendente(null);
    setErro(null);
  }, []);

  const confirmar = async () => {
    if (!pendente) return;
    setProcessando(true);
    try {
      await api.excluir(caminhoExcluir(pendente.id));
      setPendente(null);
      await recarregar();
    } catch (e) {
      setErro({ mensagem: mensagemDe(e), desativavel: e instanceof ErroApi && e.status === 409 });
    } finally {
      setProcessando(false);
    }
  };

  const confirmarDesativacao = async () => {
    if (!pendente) return;
    setProcessando(true);
    try {
      await desativar(pendente.id);
      setPendente(null);
      setErro(null);
      await recarregar();
    } catch (e) {
      setErro({ mensagem: mensagemDe(e), desativavel: false });
    } finally {
      setProcessando(false);
    }
  };

  return { pendente, processando, erro, abrir, cancelar, confirmar, confirmarDesativacao };
}

type Exclusoes = ReturnType<typeof useExclusao>;

function DialogoExclusao({ ex, rotulo }: { ex: Exclusoes; rotulo: string }) {
  if (!ex.pendente) return null;
  return (
    <ConfirmacaoDialogo
      titulo={`Excluir ${rotulo}?`}
      textoConfirmar="Excluir"
      perigo
      processando={ex.processando}
      onConfirmar={ex.confirmar}
      onCancelar={ex.cancelar}
    >
      <p>
        Tem certeza que deseja excluir <strong>{ex.pendente.nome}</strong>? Esta ação não pode ser desfeita.
      </p>
      {ex.erro && (
        <Alerta
          tipo="erro"
          acao={
            ex.erro.desativavel ? (
              <button type="button" className="botao botao--secundario" onClick={ex.confirmarDesativacao} disabled={ex.processando}>
                Desativar em vez de excluir
              </button>
            ) : undefined
          }
        >
          {ex.erro.mensagem}
        </Alerta>
      )}
    </ConfirmacaoDialogo>
  );
}

function BotoesLinha({
  ativo,
  onEditar,
  onAlternar,
  onExcluir,
}: {
  ativo: boolean;
  onEditar: () => void;
  onAlternar: () => void;
  onExcluir: () => void;
}) {
  return (
    <div className="acoes-linha">
      <button type="button" className="botao botao--secundario botao--pequeno" onClick={onEditar}>
        Editar
      </button>
      <button type="button" className="botao botao--secundario botao--pequeno" onClick={onAlternar}>
        {ativo ? 'Desativar' : 'Ativar'}
      </button>
      <button type="button" className="botao botao--perigo botao--pequeno" onClick={onExcluir}>
        Excluir
      </button>
    </div>
  );
}

function SituacaoBadge({ ativo }: { ativo: boolean }) {
  return <span className={`badge ${ativo ? 'badge--ativo' : 'badge--inativo'}`}>{ativo ? 'Ativo' : 'Inativo'}</span>;
}

function errosDoCampo(campos: CampoErro[], campo: string): string | undefined {
  return campos.find((c) => c.campo === campo)?.mensagem;
}

function ErroFormulario({ mensagem, campos }: { mensagem: string | null; campos: CampoErro[] }) {
  if (!mensagem) return null;
  return (
    <Alerta tipo="erro" campos={campos}>
      {mensagem}
    </Alerta>
  );
}

// ---------- Bases ----------

function SecaoBases() {
  const { itens, erro, recarregar } = useLista<Base>('/api/bases');
  const [editando, setEditando] = useState<Base | null>(null);
  const [nome, setNome] = useState('');
  const [ativo, setAtivo] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erroForm, setErroForm] = useState<string | null>(null);
  const [campos, setCampos] = useState<CampoErro[]>([]);
  const [mensagemOk, setMensagemOk] = useState<string | null>(null);

  const ex = useExclusao(
    recarregar,
    (id) => `/api/bases/${id}`,
    async (id) => {
      const base = itens?.find((b) => b.id === id);
      if (base) await api.put(`/api/bases/${id}`, { nome: base.nome, ativo: false });
    },
  );

  const limpar = () => {
    setEditando(null);
    setNome('');
    setAtivo(true);
    setErroForm(null);
    setCampos([]);
  };

  const editar = (b: Base) => {
    setEditando(b);
    setNome(b.nome);
    setAtivo(b.ativo);
    setErroForm(null);
    setCampos([]);
  };

  const alternar = async (b: Base) => {
    try {
      await api.put(`/api/bases/${b.id}`, { nome: b.nome, ativo: !b.ativo });
      setMensagemOk(`Base "${b.nome}" ${b.ativo ? 'desativada' : 'ativada'}.`);
      await recarregar();
    } catch (e) {
      setErroForm(mensagemDe(e));
    }
  };

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    setErroForm(null);
    setCampos([]);
    setMensagemOk(null);
    if (!nome.trim()) {
      setCampos([{ campo: 'nome', mensagem: 'Informe o nome da base.' }]);
      return;
    }
    setSalvando(true);
    try {
      const corpo = { nome: nome.trim(), ativo };
      if (editando) {
        await api.put(`/api/bases/${editando.id}`, corpo);
        setMensagemOk('Base atualizada.');
      } else {
        await api.post('/api/bases', corpo);
        setMensagemOk('Base cadastrada.');
      }
      limpar();
      await recarregar();
    } catch (err) {
      setErroForm(mensagemDe(err));
      setCampos(err instanceof ErroApi ? err.campos : []);
    } finally {
      setSalvando(false);
    }
  };

  return (
    <div className="grade-catalogo">
      <div>
        {mensagemOk && <Alerta tipo="sucesso">{mensagemOk}</Alerta>}
        {erro && <Alerta tipo="erro">{erro}</Alerta>}
        {itens === null && !erro && <Carregando texto="Carregando bases..." />}
        {itens && itens.length === 0 && <p className="conteudo__vazio">Nenhuma base cadastrada.</p>}
        {itens && itens.length > 0 && (
          <div className="tabela-rolavel">
            <table className="tabela">
              <thead>
                <tr><th>Nome</th><th>Situação</th><th><span className="sr-only">Ações</span></th></tr>
              </thead>
              <tbody>
                {itens.map((b) => (
                  <tr key={b.id}>
                    <td>{b.nome}</td>
                    <td><SituacaoBadge ativo={b.ativo} /></td>
                    <td>
                      <BotoesLinha ativo={b.ativo} onEditar={() => editar(b)} onAlternar={() => alternar(b)} onExcluir={() => ex.abrir({ id: b.id, nome: b.nome })} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <form className="formulario" onSubmit={enviar} noValidate>
        <h2>{editando ? `Editar base: ${editando.nome}` : 'Nova base'}</h2>
        <ErroFormulario mensagem={erroForm} campos={campos} />
        <Campo rotulo="Nome" erro={errosDoCampo(campos, 'nome')}>
          {(id, descId) => (
            <input id={id} value={nome} onChange={(e) => setNome(e.target.value)} maxLength={50} aria-describedby={descId} />
          )}
        </Campo>
        <label className="checkbox">
          <input type="checkbox" checked={ativo} onChange={(e) => setAtivo(e.target.checked)} /> Ativo
        </label>
        <div className="formulario__acoes">
          {editando && (
            <button type="button" className="botao botao--secundario" onClick={limpar}>Cancelar edição</button>
          )}
          <button type="submit" className="botao botao--primario" disabled={salvando}>
            {salvando ? 'Salvando...' : editando ? 'Salvar alterações' : 'Cadastrar base'}
          </button>
        </div>
      </form>
      <DialogoExclusao ex={ex} rotulo="base" />
    </div>
  );
}

// ---------- Tamanhos ----------

function SecaoTamanhos() {
  const { itens, erro, recarregar } = useLista<Tamanho>('/api/tamanhos');
  const [editando, setEditando] = useState<Tamanho | null>(null);
  const [volume, setVolume] = useState('');
  const [ativo, setAtivo] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erroForm, setErroForm] = useState<string | null>(null);
  const [campos, setCampos] = useState<CampoErro[]>([]);
  const [mensagemOk, setMensagemOk] = useState<string | null>(null);

  const ex = useExclusao(
    recarregar,
    (id) => `/api/tamanhos/${id}`,
    async (id) => {
      const t = itens?.find((x) => x.id === id);
      if (t) await api.put(`/api/tamanhos/${id}`, { volumeMl: t.volumeMl, ativo: false });
    },
  );

  const limpar = () => {
    setEditando(null);
    setVolume('');
    setAtivo(true);
    setErroForm(null);
    setCampos([]);
  };

  const editar = (t: Tamanho) => {
    setEditando(t);
    setVolume(String(t.volumeMl));
    setAtivo(t.ativo);
    setErroForm(null);
    setCampos([]);
  };

  const alternar = async (t: Tamanho) => {
    try {
      await api.put(`/api/tamanhos/${t.id}`, { volumeMl: t.volumeMl, ativo: !t.ativo });
      setMensagemOk(`Tamanho ${t.volumeMl} ml ${t.ativo ? 'desativado' : 'ativado'}.`);
      await recarregar();
    } catch (e) {
      setErroForm(mensagemDe(e));
    }
  };

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    setErroForm(null);
    setCampos([]);
    setMensagemOk(null);
    const valor = Number(volume);
    if (!Number.isInteger(valor) || valor <= 0) {
      setCampos([{ campo: 'volumeMl', mensagem: 'Informe um volume inteiro maior que zero, em ml.' }]);
      return;
    }
    setSalvando(true);
    try {
      const corpo = { volumeMl: valor, ativo };
      if (editando) {
        await api.put(`/api/tamanhos/${editando.id}`, corpo);
        setMensagemOk('Tamanho atualizado.');
      } else {
        await api.post('/api/tamanhos', corpo);
        setMensagemOk('Tamanho cadastrado.');
      }
      limpar();
      await recarregar();
    } catch (err) {
      setErroForm(mensagemDe(err));
      setCampos(err instanceof ErroApi ? err.campos : []);
    } finally {
      setSalvando(false);
    }
  };

  return (
    <div className="grade-catalogo">
      <div>
        {mensagemOk && <Alerta tipo="sucesso">{mensagemOk}</Alerta>}
        {erro && <Alerta tipo="erro">{erro}</Alerta>}
        {itens === null && !erro && <Carregando texto="Carregando tamanhos..." />}
        {itens && itens.length === 0 && <p className="conteudo__vazio">Nenhum tamanho cadastrado.</p>}
        {itens && itens.length > 0 && (
          <div className="tabela-rolavel">
            <table className="tabela">
              <thead>
                <tr><th>Volume</th><th>Situação</th><th><span className="sr-only">Ações</span></th></tr>
              </thead>
              <tbody>
                {itens.map((t) => (
                  <tr key={t.id}>
                    <td>{t.volumeMl} ml</td>
                    <td><SituacaoBadge ativo={t.ativo} /></td>
                    <td>
                      <BotoesLinha ativo={t.ativo} onEditar={() => editar(t)} onAlternar={() => alternar(t)} onExcluir={() => ex.abrir({ id: t.id, nome: `${t.volumeMl} ml` })} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <form className="formulario" onSubmit={enviar} noValidate>
        <h2>{editando ? `Editar tamanho: ${editando.volumeMl} ml` : 'Novo tamanho'}</h2>
        <ErroFormulario mensagem={erroForm} campos={campos} />
        <Campo rotulo="Volume (ml)" erro={errosDoCampo(campos, 'volumeMl')} ajuda="Número inteiro, por exemplo 500.">
          {(id, descId) => (
            <input id={id} inputMode="numeric" value={volume} onChange={(e) => setVolume(e.target.value)} aria-describedby={descId} />
          )}
        </Campo>
        <label className="checkbox">
          <input type="checkbox" checked={ativo} onChange={(e) => setAtivo(e.target.checked)} /> Ativo
        </label>
        <div className="formulario__acoes">
          {editando && <button type="button" className="botao botao--secundario" onClick={limpar}>Cancelar edição</button>}
          <button type="submit" className="botao botao--primario" disabled={salvando}>
            {salvando ? 'Salvando...' : editando ? 'Salvar alterações' : 'Cadastrar tamanho'}
          </button>
        </div>
      </form>
      <DialogoExclusao ex={ex} rotulo="tamanho" />
    </div>
  );
}

// ---------- Preços (combinações base + tamanho) ----------

function SecaoPrecos() {
  const { itens, erro, recarregar } = useLista<Combinacao>('/api/combinacoes');
  const { itens: bases } = useLista<Base>('/api/bases?ativo=true');
  const { itens: tamanhos } = useLista<Tamanho>('/api/tamanhos?ativo=true');
  const [editando, setEditando] = useState<Combinacao | null>(null);
  const [baseId, setBaseId] = useState('');
  const [tamanhoId, setTamanhoId] = useState('');
  const [preco, setPreco] = useState('');
  const [ativo, setAtivo] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erroForm, setErroForm] = useState<string | null>(null);
  const [campos, setCampos] = useState<CampoErro[]>([]);
  const [mensagemOk, setMensagemOk] = useState<string | null>(null);

  const ex = useExclusao(
    recarregar,
    (id) => `/api/combinacoes/${id}`,
    async (id) => {
      const c = itens?.find((x) => x.id === id);
      if (c) await api.put(`/api/combinacoes/${id}`, { preco: c.preco, ativo: false });
    },
  );

  const limpar = () => {
    setEditando(null);
    setBaseId('');
    setTamanhoId('');
    setPreco('');
    setAtivo(true);
    setErroForm(null);
    setCampos([]);
  };

  const editar = (c: Combinacao) => {
    setEditando(c);
    setBaseId(String(c.baseId));
    setTamanhoId(String(c.tamanhoId));
    setPreco(String(c.preco).replace('.', ','));
    setAtivo(c.ativo);
    setErroForm(null);
    setCampos([]);
  };

  const alternar = async (c: Combinacao) => {
    try {
      await api.put(`/api/combinacoes/${c.id}`, { preco: c.preco, ativo: !c.ativo });
      setMensagemOk(`Combinação ${c.nomeBase} ${c.volumeMl} ml ${c.ativo ? 'desativada' : 'ativada'}.`);
      await recarregar();
    } catch (e) {
      setErroForm(mensagemDe(e));
    }
  };

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    setErroForm(null);
    setCampos([]);
    setMensagemOk(null);
    const valorPreco = lerDecimal(preco);
    const novosCampos: CampoErro[] = [];
    if (!editando && !baseId) novosCampos.push({ campo: 'baseId', mensagem: 'Selecione a base.' });
    if (!editando && !tamanhoId) novosCampos.push({ campo: 'tamanhoId', mensagem: 'Selecione o tamanho.' });
    if (Number.isNaN(valorPreco) || valorPreco < 0) novosCampos.push({ campo: 'preco', mensagem: 'Informe um preço válido, em reais (ex.: 16,00).' });
    if (novosCampos.length) {
      setCampos(novosCampos);
      return;
    }
    setSalvando(true);
    try {
      if (editando) {
        await api.put(`/api/combinacoes/${editando.id}`, { preco: valorPreco, ativo });
        setMensagemOk('Preço atualizado. Pedidos já vendidos não mudam.');
      } else {
        await api.post('/api/combinacoes', { baseId: Number(baseId), tamanhoId: Number(tamanhoId), preco: valorPreco, ativo });
        setMensagemOk('Combinação cadastrada.');
      }
      limpar();
      await recarregar();
    } catch (err) {
      setErroForm(mensagemDe(err));
      setCampos(err instanceof ErroApi ? err.campos : []);
    } finally {
      setSalvando(false);
    }
  };

  return (
    <div className="grade-catalogo">
      <div>
        {mensagemOk && <Alerta tipo="sucesso">{mensagemOk}</Alerta>}
        {erro && <Alerta tipo="erro">{erro}</Alerta>}
        {itens === null && !erro && <Carregando texto="Carregando preços..." />}
        {itens && itens.length === 0 && <p className="conteudo__vazio">Nenhuma combinação cadastrada.</p>}
        {itens && itens.length > 0 && (
          <div className="tabela-rolavel">
            <table className="tabela">
              <thead>
                <tr><th>Base</th><th>Tamanho</th><th>Preço</th><th>Situação</th><th><span className="sr-only">Ações</span></th></tr>
              </thead>
              <tbody>
                {itens.map((c) => (
                  <tr key={c.id}>
                    <td>{c.nomeBase}</td>
                    <td>{c.volumeMl} ml</td>
                    <td>{formatarMoeda(c.preco)}</td>
                    <td><SituacaoBadge ativo={c.ativo} /></td>
                    <td>
                      <BotoesLinha ativo={c.ativo} onEditar={() => editar(c)} onAlternar={() => alternar(c)}
                        onExcluir={() => ex.abrir({ id: c.id, nome: `${c.nomeBase} ${c.volumeMl} ml` })} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <form className="formulario" onSubmit={enviar} noValidate>
        <h2>{editando ? `Editar preço: ${editando.nomeBase} ${editando.volumeMl} ml` : 'Nova combinação e preço'}</h2>
        <ErroFormulario mensagem={erroForm} campos={campos} />
        <Campo rotulo="Base" erro={errosDoCampo(campos, 'baseId')}>
          {(id, descId) => (
            <select id={id} value={baseId} disabled={!!editando} onChange={(e) => setBaseId(e.target.value)} aria-describedby={descId}>
              <option value="">Selecione...</option>
              {bases?.map((b) => <option key={b.id} value={b.id}>{b.nome}</option>)}
            </select>
          )}
        </Campo>
        <Campo rotulo="Tamanho" erro={errosDoCampo(campos, 'tamanhoId')} ajuda={editando ? 'Base e tamanho não podem ser alterados após o cadastro.' : undefined}>
          {(id, descId) => (
            <select id={id} value={tamanhoId} disabled={!!editando} onChange={(e) => setTamanhoId(e.target.value)} aria-describedby={descId}>
              <option value="">Selecione...</option>
              {tamanhos?.map((t) => <option key={t.id} value={t.id}>{t.volumeMl} ml</option>)}
            </select>
          )}
        </Campo>
        <Campo rotulo="Preço (R$)" erro={errosDoCampo(campos, 'preco')} ajuda="Use vírgula para centavos, ex.: 16,00.">
          {(id, descId) => (
            <input id={id} inputMode="decimal" value={preco} onChange={(e) => setPreco(e.target.value)} aria-describedby={descId} />
          )}
        </Campo>
        <label className="checkbox">
          <input type="checkbox" checked={ativo} onChange={(e) => setAtivo(e.target.checked)} /> Ativo
        </label>
        <div className="formulario__acoes">
          {editando && <button type="button" className="botao botao--secundario" onClick={limpar}>Cancelar edição</button>}
          <button type="submit" className="botao botao--primario" disabled={salvando}>
            {salvando ? 'Salvando...' : editando ? 'Salvar preço' : 'Cadastrar combinação'}
          </button>
        </div>
      </form>
      <DialogoExclusao ex={ex} rotulo="combinação" />
    </div>
  );
}

// ---------- Adicionais ----------

const CATEGORIAS: CategoriaAdicional[] = ['FRUTA', 'CALDA', 'ACOMPANHAMENTO'];

function SecaoAdicionais() {
  const { itens, erro, recarregar } = useLista<Adicional>('/api/adicionais');
  const [editando, setEditando] = useState<Adicional | null>(null);
  const [nome, setNome] = useState('');
  const [categoria, setCategoria] = useState<CategoriaAdicional>('FRUTA');
  const [preco, setPreco] = useState('');
  const [ativo, setAtivo] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erroForm, setErroForm] = useState<string | null>(null);
  const [campos, setCampos] = useState<CampoErro[]>([]);
  const [mensagemOk, setMensagemOk] = useState<string | null>(null);

  const ex = useExclusao(
    recarregar,
    (id) => `/api/adicionais/${id}`,
    async (id) => {
      const a = itens?.find((x) => x.id === id);
      if (a) await api.put(`/api/adicionais/${id}`, { nome: a.nome, categoria: a.categoria, preco: a.preco, ativo: false });
    },
  );

  const limpar = () => {
    setEditando(null);
    setNome('');
    setCategoria('FRUTA');
    setPreco('');
    setAtivo(true);
    setErroForm(null);
    setCampos([]);
  };

  const editar = (a: Adicional) => {
    setEditando(a);
    setNome(a.nome);
    setCategoria(a.categoria);
    setPreco(String(a.preco).replace('.', ','));
    setAtivo(a.ativo);
    setErroForm(null);
    setCampos([]);
  };

  const alternar = async (a: Adicional) => {
    try {
      await api.put(`/api/adicionais/${a.id}`, { nome: a.nome, categoria: a.categoria, preco: a.preco, ativo: !a.ativo });
      setMensagemOk(`Adicional "${a.nome}" ${a.ativo ? 'desativado' : 'ativado'}.`);
      await recarregar();
    } catch (e) {
      setErroForm(mensagemDe(e));
    }
  };

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    setErroForm(null);
    setCampos([]);
    setMensagemOk(null);
    const valorPreco = lerDecimal(preco);
    const novosCampos: CampoErro[] = [];
    if (!nome.trim()) novosCampos.push({ campo: 'nome', mensagem: 'Informe o nome do adicional.' });
    if (Number.isNaN(valorPreco) || valorPreco < 0) novosCampos.push({ campo: 'preco', mensagem: 'Informe um preço válido, em reais (ex.: 2,00).' });
    if (novosCampos.length) {
      setCampos(novosCampos);
      return;
    }
    setSalvando(true);
    try {
      const corpo = { nome: nome.trim(), categoria, preco: valorPreco, ativo };
      if (editando) {
        await api.put(`/api/adicionais/${editando.id}`, corpo);
        setMensagemOk('Adicional atualizado.');
      } else {
        await api.post('/api/adicionais', corpo);
        setMensagemOk('Adicional cadastrado.');
      }
      limpar();
      await recarregar();
    } catch (err) {
      setErroForm(mensagemDe(err));
      setCampos(err instanceof ErroApi ? err.campos : []);
    } finally {
      setSalvando(false);
    }
  };

  return (
    <div className="grade-catalogo">
      <div>
        {mensagemOk && <Alerta tipo="sucesso">{mensagemOk}</Alerta>}
        {erro && <Alerta tipo="erro">{erro}</Alerta>}
        {itens === null && !erro && <Carregando texto="Carregando adicionais..." />}
        {itens && itens.length === 0 && <p className="conteudo__vazio">Nenhum adicional cadastrado.</p>}
        {itens && itens.length > 0 && (
          <div className="tabela-rolavel">
            <table className="tabela">
              <thead>
                <tr><th>Nome</th><th>Categoria</th><th>Preço</th><th>Situação</th><th><span className="sr-only">Ações</span></th></tr>
              </thead>
              <tbody>
                {itens.map((a) => (
                  <tr key={a.id}>
                    <td>{a.nome}</td>
                    <td>{NOME_CATEGORIA[a.categoria]}</td>
                    <td>{formatarMoeda(a.preco)}</td>
                    <td><SituacaoBadge ativo={a.ativo} /></td>
                    <td>
                      <BotoesLinha ativo={a.ativo} onEditar={() => editar(a)} onAlternar={() => alternar(a)} onExcluir={() => ex.abrir({ id: a.id, nome: a.nome })} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <form className="formulario" onSubmit={enviar} noValidate>
        <h2>{editando ? `Editar adicional: ${editando.nome}` : 'Novo adicional'}</h2>
        <ErroFormulario mensagem={erroForm} campos={campos} />
        <Campo rotulo="Nome" erro={errosDoCampo(campos, 'nome')}>
          {(id, descId) => (
            <input id={id} value={nome} maxLength={60} onChange={(e) => setNome(e.target.value)} aria-describedby={descId} />
          )}
        </Campo>
        <Campo rotulo="Categoria">
          {(id) => (
            <select id={id} value={categoria} onChange={(e) => setCategoria(e.target.value as CategoriaAdicional)}>
              {CATEGORIAS.map((c) => <option key={c} value={c}>{NOME_CATEGORIA[c]}</option>)}
            </select>
          )}
        </Campo>
        <Campo rotulo="Preço (R$)" erro={errosDoCampo(campos, 'preco')} ajuda="Use vírgula para centavos, ex.: 2,50.">
          {(id, descId) => (
            <input id={id} inputMode="decimal" value={preco} onChange={(e) => setPreco(e.target.value)} aria-describedby={descId} />
          )}
        </Campo>
        <label className="checkbox">
          <input type="checkbox" checked={ativo} onChange={(e) => setAtivo(e.target.checked)} /> Ativo
        </label>
        <div className="formulario__acoes">
          {editando && <button type="button" className="botao botao--secundario" onClick={limpar}>Cancelar edição</button>}
          <button type="submit" className="botao botao--primario" disabled={salvando}>
            {salvando ? 'Salvando...' : editando ? 'Salvar alterações' : 'Cadastrar adicional'}
          </button>
        </div>
      </form>
      <DialogoExclusao ex={ex} rotulo="adicional" />
    </div>
  );
}
