# Relação entre requisitos e funcionalidades implementadas

## Critérios de aceite da proposta (seção 8)

| # | Critério | Onde está implementado | Como verificar |
|---|---|---|---|
| 1 | Cadastrar Açaí e Cupuaçu, pelo menos três tamanhos e adicionais de categorias variadas | `V2__dados_iniciais.sql`; CRUD em `CatalogoController`/`CatalogoService` | `CatalogoIntegracaoTest.dadosIniciaisDemonstracaoBasesTamanhosEAdicionais`; roteiro passo 1 |
| 2 | Montar dois itens com personalizações diferentes no mesmo pedido e conferir o cálculo pelo backend | `PedidoService.adicionarItem`/`criarItem`; `CalculadoraPreco` | `PedidoIntegracaoTest.exemploObrigatorioDuasUnidadesTrintaENoveReais` e `.doisItensComPersonalizacoesDiferentesOcupamLinhasDistintasETotalDoBackend`; `CalculadoraPrecoTest`; roteiro passos 3–5 |
| 3 | Criar, consultar, alterar e excluir registros permitidos, respeitando vínculos com vendas | `CatalogoService` (exclusão física só sem venda; RN08) | `CatalogoIntegracaoTest.excluirAdicionalJaVendidoRetornaConflitoComSugestaoDeDesativar`, `.combinacaoEAdicionalCriadosEExcluidosSemVenda`; roteiro passos 11–12 |
| 4 | Impedir finalização de pedido vazio e confirmação repetida de pagamento | `PedidoService.pagar` | `PedidoIntegracaoTest.pedidoVazioNaoPodeSerFinalizado`, `.pagarDeNovoRetornaConflitoEPreservaPagamentoOriginal`, `.pagamentoSimultaneoDoMesmoPedidoSoAceitaUmaConfirmacao`; roteiro passos 6–7 |
| 5 | Preservar valores de uma venda paga após atualizar preços do catálogo | `ItemPedido`/`ItemAdicional` (preços congelados, RN05) | `PedidoIntegracaoTest.alterarPrecoDaGranolaNaoMudaPedidoPago`, `.alterarSomenteQuantidadePreservaPrecosRegistrados`; roteiro passo 10 |
| 6 | Registrar vendas em dinheiro, PIX e cartão; manter pedido aberto para validar exclusão do faturamento | `CaixaService.calcular` (filtra só `PAGO`) | `CaixaIntegracaoTest.fechamentoDoDiaSomaPorFormaIgualAoTotalECadaPedidoContaUmaVez`; roteiro passo 8–9 |
| 7 | Soma por forma de pagamento igual ao total do período; cada pedido pago conta uma vez | `PedidoRepository.resumoPagosPorFormaPagamento` (agregação no banco, sem join com itens) | `CaixaIntegracaoTest.fechamentoDoDiaSomaPorFormaIgualAoTotalECadaPedidoContaUmaVez`, `.relatorioIncluiTodoOUltimoDia` |
| 8 | Fluxo completo pela interface e endpoints no Swagger, incluindo erros | Telas `Balcao.tsx`, `Catalogo.tsx`, `Fechamento.tsx`; `OpenApiConfig` com grupos e exemplos | Roteiro de demonstração (`docs/roteiro-demonstracao.md`), passos 1–14 |

## Requisitos obrigatórios do professor (seção 2 do enunciado)

| Requisito | Onde está implementado |
|---|---|
| API RESTful em Spring Boot, em camadas (Controller, Service, Repository, DTOs, Model) | `backend/src/main/java/br/com/acainocaixa/{controller,service,repository,dto,model}` |
| CRUD completo | `/api/bases`, `/api/tamanhos`, `/api/combinacoes`, `/api/adicionais`, `/api/pedidos` (ver `docs/api.md`) |
| Banco relacional com 4–5+ entidades e relacionamentos 1:N e N:N | 7 tabelas (`docs/modelo-logico.md`); N:N em `base_tamanho` e `item_adicional` |
| Tratamento de exceções padronizado com mensagens claras | `ManipuladorErrosGlobal` (`@RestControllerAdvice`) |
| DER e modelo lógico do banco | `docs/der.svg`, `docs/der.png`, `docs/modelo-logico.md` |
| Swagger/OpenAPI funcionando | `OpenApiConfig`; `springdoc-openapi-starter-webmvc-ui`; `/swagger-ui.html` |
| Frontend da aplicação | `frontend/` (React + TypeScript + Vite) |
| Segurança (login Google, Cloudflare, dois perfis) | **Dispensada para o Tema A** (proposta, seção 3); descrita como extensão futura no README; pendência do Cloudflare registrada em `docs/ajustes-na-proposta.md` |

## Regras de negócio (RN01–RN10, seção 3 do enunciado)

| Regra | Resumo | Implementação |
|---|---|---|
| RN01 | Catálogo (bases, tamanhos, adicionais com categoria) | `CatalogoService`; `Adicional`, `Base`, `Tamanho` |
| RN02 | Preço por combinação base+tamanho | `BaseTamanho` |
| RN03 | Item com combinação, quantidade e adicionais distintos; item idêntico soma quantidade | `PedidoService.adicionarItem` (`mesmaPersonalizacao`) |
| RN04 | Cálculo: valor unitário, subtotal, total — sempre no backend | `CalculadoraPreco`; DTOs de entrada sem campo de preço |
| RN05 | Preço congelado ao gravar; alteração de catálogo não afeta pedidos existentes | `ItemPedido.precoBaseAplicado`/`valorUnitarioAplicado`; `ItemAdicional.precoAplicado` |
| RN06 | Ciclo ABERTO → PAGO; só aberto é editável/excluível | `Pedido.estaAberto`; `PedidoService.bloquearPedidoAberto` |
| RN07 | Pagamento: validações, transação, proteção contra dupla confirmação | `PedidoService.pagar`; `@Lock(PESSIMISTIC_WRITE)` + `@Version` |
| RN08 | Só catálogo ativo compõe itens novos; exclusão respeita integridade | `PedidoService.resolverComposicao`; `CatalogoService.excluir*` |
| RN09 | Fechamento por período, fuso configurável, intervalo [início, fim) | `CaixaService` |
| RN10 | Unicidade (nome, volume, par base+tamanho, nome do adicional) | Constraints `UNIQUE` no banco + verificação no `CatalogoService` |

## Endpoints (seção 9 do enunciado)

Todos implementados — ver listagem completa com exemplos em [`api.md`](api.md). Resumo:

- CRUD: `/api/bases`, `/api/tamanhos`, `/api/combinacoes`, `/api/adicionais`, `/api/pedidos`.
- `GET /api/cardapio`, `POST /api/pedidos/simular-item`.
- `POST /api/pedidos/{id}/itens`, `PUT .../itens/{itemId}`, `DELETE .../itens/{itemId}`.
- `POST /api/pedidos/{id}/pagamento`.
- `GET /api/caixa/fechamento` e `GET /api/relatorios/faturamento` (forma do enunciado, seção 9).
