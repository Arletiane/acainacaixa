
# Guia completo do projeto — Açaí no Caixa

Este documento consolida o contexto do produto, a arquitetura, os requisitos, as regras de negócio, os fluxos, as histórias de usuário e o modelo de dados da implementação atual. Para os contratos REST completos, consulte [API](./api.md); para os requisitos e testes associados, [requisitos e funcionalidades](./requisitos-funcionalidades.md).

Documentação complementar: [modelo lógico](./modelo-logico.md), [ajustes da proposta](./ajustes-na-proposta.md), [DER](./der.svg), [roteiro de demonstração](./roteiro-demonstracao.md) e [relatório final](./relatorio-final.md).

## 1. Contexto, objetivo e escopo

O Açaí no Caixa é um sistema web para uma açaiteria que atende vendas presenciais. A pessoa atendente escolhe uma base e um tamanho, personaliza cada item com adicionais, confere o preço calculado pelo servidor, registra o pagamento e consulta o faturamento.

O fluxo busca manter catálogo, composição, valores e recebimentos coerentes: o backend é a autoridade final para preço, total e estado do pedido; o pedido conserva os valores aplicados no momento da venda; somente pedidos pagos entram no fechamento.

**Incluído:** manutenção do catálogo; cardápio ativo; simulação e montagem de pedidos; alteração de itens enquanto aberto; pagamento em dinheiro, PIX ou cartão; consulta de pedidos; fechamento por dia/período; interface web, API REST e migrações de banco.

**Não incluído nesta versão:** delivery, estoque, integração com operadoras de pagamento e autenticação. Login Google, Cloudflare Turnstile e perfis `ADMIN`/`ATENDENTE` são extensões possíveis. O escopo Tema A adotado dispensa autenticação. “Caixa” é um relatório derivado dos pedidos pagos, não uma entidade ou sessão de caixa independente.

## 2. Atores e conceitos

| Ator/conceito | Descrição |
|---|---|
| Atendente | Monta itens, mantém pedidos abertos e registra recebimentos. |
| Responsável pelo catálogo | Cadastra e atualiza os produtos oferecidos. Não há conta ou papel separado no sistema. |
| Responsável pelo fechamento | Consulta valores pagos por data e forma. |
| Base | Produto principal, como Açaí ou Cupuaçu. |
| Tamanho | Volume em mililitros. |
| Combinação | Par base+tamanho, com preço e estado de ativação próprios. |
| Adicional | Personalização categorizada como fruta, calda ou acompanhamento. |
| Item do pedido | Combinação, conjunto de adicionais, quantidade e valores aplicados. |
| Pedido | Agrupa itens; começa aberto e pode ser finalizado como pago. |

Os atores são papéis de uso, não perfis autenticados.

## 3. Arquitetura

```mermaid
flowchart LR
    Atendente[Atendente no navegador] --> UI[React + TypeScript]
    UI -->|HTTP e JSON /api| API[Spring Boot REST]
    API --> C[Controllers]
    C --> S[Services: regras de negócio]
    S --> R[Repositories / Spring Data JPA]
    R --> DB[(MySQL 8)]
    Flyway[Flyway: V1 esquema, V2 dados iniciais] --> DB
    API --> Docs[Swagger / OpenAPI]
```

| Camada | Responsabilidade |
|---|---|
| `controller` | Receber HTTP, validar parâmetros/DTOs e encaminhar operações. |
| `dto` | Definir entradas e saídas sem expor entidades JPA; os pedidos de venda não recebem preços do navegador. |
| `service` | Aplicar regras, coordenar transações, calcular valores e montar respostas. |
| `repository` | Persistir e consultar dados; aplicar agregações e bloqueios quando necessário. |
| `model` | Entidades, enumerações, relacionamentos e comportamento do domínio. |
| `exception` | Converter validações, regras e erros de integridade em respostas HTTP consistentes. |
| `config` | Configuração de CORS, OpenAPI, relógio e fuso. |

O frontend usa React, TypeScript, React Router e Vite. As telas principais são **Balcão** (busca/filtros, composição, simulação, pedido e pagamento), **Catálogo** (bases, tamanhos, combinações e adicionais) e **Fechamento** (datas, totais por forma e pedidos pagos). A interface usa a API real; a simulação de preço não é um cálculo local autoritativo.

## 4. Fluxos do sistema

### Venda, edição e pagamento

```mermaid
flowchart TD
    A[Abre o Balcão] --> B[Consulta GET /api/cardapio]
    B --> C[Escolhe base, tamanho, adicionais e quantidade]
    C --> D[Solicita simulação ao backend]
    D --> E{Composição válida e ativa?}
    E -- Não --> X[API devolve erro; interface informa o problema]
    E -- Sim --> F[Backend calcula valor unitário e subtotal]
    F --> G{Atendente inclui o item?}
    G -- Não --> C
    G -- Sim --> H{Existe pedido aberto na tela?}
    H -- Não --> I[Criar pedido ABERTO]
    H -- Sim --> J[Adicionar ao pedido existente]
    I --> J
    J --> K{Mesma combinação e mesmos adicionais?}
    K -- Sim --> L[Somar quantidade na linha existente]
    K -- Não --> M[Criar nova linha]
    L --> N[Recalcular total no servidor]
    M --> N
    N --> O[Selecionar forma e confirmar pagamento]
    O --> P{Pedido não vazio e ainda ABERTO?}
    P -- Não --> X
    P -- Sim --> Q[Bloquear, recalcular e registrar o pagamento]
    Q --> R[Pedido passa para PAGO e fica imutável]
```

```mermaid
stateDiagram-v2
    [*] --> ABERTO: POST /api/pedidos
    ABERTO --> ABERTO: adicionar, alterar ou remover itens
    ABERTO --> PAGO: pagamento válido de pedido não vazio
    PAGO --> [*]
```

Não há transição de `PAGO` para `ABERTO`. Pedido pago não pode ser editado nem excluído; pedido aberto pode ser excluído.

### Fechamento

```mermaid
flowchart LR
    A[Selecionar data ou período local] --> B[Converter limites de America/Sao_Paulo para UTC]
    B --> C[Consultar pedidos PAGO por pago_em no intervalo]
    C --> D[Agregar quantidade e valor por forma]
    D --> E[Somar as formas e exibir o fechamento]
```

## 5. Regras de negócio

| ID | Regra |
|---|---|
| **RN01 — Catálogo** | Bases, tamanhos e adicionais têm estado ativo/inativo; adicionais pertencem a fruta, calda ou acompanhamento. |
| **RN02 — Preço da combinação** | O preço pertence ao par base+tamanho, não à base isolada. |
| **RN03 — Composição** | Item contém combinação, quantidade inteira ≥ 1 e adicionais distintos. Mesma combinação e mesmo conjunto de adicionais soma quantidade; composições diferentes ficam em linhas distintas. |
| **RN04 — Cálculo oficial** | Unitário = preço da combinação + adicionais; subtotal = unitário × quantidade; total = soma dos subtotais. O backend calcula. |
| **RN05 — Valores congelados** | O preço da combinação, unitário e preços dos adicionais são registrados na venda. Alterar catálogo não muda vendas antigas. Alterar apenas quantidade conserva preços; mudar composição consulta preços atuais. |
| **RN06 — Estado** | Pedido inicia `ABERTO`; pode ir para `PAGO`. Itens só se alteram enquanto aberto; pago é imutável. |
| **RN07 — Pagamento** | Só pedido aberto não vazio pode ser pago. Total é recalculado na confirmação. Repetição/concorrência não duplica nem substitui pagamento. |
| **RN08 — Ativação/exclusão** | Somente registros ativos compõem novos itens. Registro já usado em venda não pode ser excluído fisicamente; deve ser desativado. |
| **RN09 — Fechamento** | Considera apenas pedidos pagos, pela hora `pago_em`, em intervalo meio aberto `[início, fim)` no fuso da loja. Cada pedido conta uma vez. |
| **RN10 — Unicidade** | Nome de base, volume de tamanho, par base+tamanho e nome de adicional são únicos. |

### Precisão e exemplo monetário

Banco `NUMERIC(10,2)`, Java `BigDecimal`, escala de duas casas e arredondamento `HALF_UP`; dinheiro nunca é calculado com `double`.

```text
Açaí 500 ml        R$ 16,00
Banana             R$  2,00
Granola            R$  1,50
Valor unitário     R$ 19,50
Quantidade                  2
Subtotal           R$ 39,00
```

## 6. Requisitos funcionais e rastreabilidade

### Requisitos funcionais

| ID | Requisito | Implementação |
|---|---|---|
| RF01 | Consultar cardápio ativo. | `GET /api/cardapio`, Balcão. |
| RF02 | CRUD/ativação de bases. | `/api/bases`, Catálogo. |
| RF03 | CRUD/ativação de tamanhos. | `/api/tamanhos`, Catálogo. |
| RF04 | CRUD de preço/ativação por combinação. | `/api/combinacoes`, Catálogo. |
| RF05 | CRUD de adicionais com categoria/preço/ativação. | `/api/adicionais`, Catálogo. |
| RF06 | Simular preço sem persistência. | `POST /api/pedidos/simular-item`. |
| RF07 | Criar, listar, consultar e excluir pedido aberto. | `/api/pedidos`. |
| RF08 | Incluir, editar e remover itens de pedido aberto. | `/api/pedidos/{id}/itens`. |
| RF09 | Agrupar composição idêntica somando quantidade. | Serviço de pedido no backend. |
| RF10 | Registrar forma de pagamento e finalizar pedido. | `POST /api/pedidos/{id}/pagamento`. |
| RF11 | Fechamento diário ou por horário. | `GET /api/caixa/fechamento`. |
| RF12 | Faturamento entre duas datas inclusivas. | `GET /api/relatorios/faturamento`. |
| RF13 | Erros padronizados, sem falhas silenciosas. | Tratador global e alertas de interface. |
| RF14 | Documentar/experimentar API. | Swagger UI e OpenAPI JSON. |

### Critérios do enunciado/proposta

| Critério | Situação |
|---|---|
| API REST Spring Boot em camadas | Implementado: controllers, services, repositories, DTOs e models. |
| CRUD e operações de pedido | Implementado. Cabeçalho do pedido não tem campos editáveis; mudanças ocorrem nos itens. |
| Banco relacional com 4–5+ entidades e relações 1:N e N:N | Implementado com sete tabelas, relações 1:N e duas relações N:N resolvidas por tabelas associativas. |
| Tratamento de exceções consistente | Implementado com códigos HTTP e corpo padronizado. |
| DER e modelo lógico | Implementado em [der.svg](./der.svg), [der.mmd](./der.mmd) e [modelo-logico.md](./modelo-logico.md). |
| Swagger/OpenAPI | Implementado. |
| Frontend | Implementado em React + TypeScript. |
| Login Google, Cloudflare e perfis | Fora do Tema A adotado; estão documentados como extensões. |
| Pelo menos três tamanhos e adicionais variados | Dados iniciais têm 300/500/700 ml e adicionais nas três categorias. |
| Cálculo de dois itens personalizados no backend | Implementado e coberto por testes. |
| Preservação dos valores vendidos | Implementado por valores aplicados persistidos. |
| Pagamento e relatório por forma | Implementado para dinheiro, PIX e cartão. |

### Requisitos de qualidade mapeados

São qualidades observáveis da implementação, não uma afirmação de que todos foram requisitos textuais do enunciado:

- Integridade relacional por FKs, `UNIQUE`, `CHECK`, validação e transações.
- Cálculo financeiro exato e autoritativo no backend.
- Concorrência protegida com bloqueio pessimista por pedido (`SELECT ... FOR UPDATE`) e `@Version`.
- Histórico preservado por preços aplicados.
- Datas persistidas em UTC e intervalos de negócio interpretados em `America/Sao_Paulo`.
- Separação de responsabilidades, migrações Flyway e documentação OpenAPI.
- Interface responsiva, rótulos, foco de teclado visível e mensagens de erro.
- Testes de integração com MySQL via Testcontainers.

## 7. Histórias de usuário e critérios de aceite

Os atores são papéis operacionais; não há login nesta versão.

### US01 — Consultar o cardápio
**Como** atendente, **quero** ver bases, tamanhos, preços e adicionais disponíveis, **para** montar vendas com itens ativos.

- Dado backend disponível, ao abrir Balcão, vejo combinações e adicionais ativos.
- Um item inativo não aparece no cardápio nem é aceito para nova venda.

### US02 — Encontrar produtos
**Como** atendente, **quero** buscar e filtrar o catálogo, **para** localizar itens rapidamente.

- Posso filtrar bases, frutas, caldas e acompanhamentos.
- A busca reduz os cartões apresentados sem alterar os dados cadastrados.
- Busca sem correspondência informa que nenhum item foi encontrado.

### US03 — Personalizar item
**Como** atendente, **quero** escolher base, tamanho, quantidade e adicionais, **para** representar o pedido do cliente.

- A composição requer combinação ativa e quantidade inteira ≥ 1.
- Um adicional não se repete no mesmo item.
- Conjuntos de adicionais diferentes formam linhas diferentes.

### US04 — Conferir preço
**Como** atendente, **quero** visualizar o preço calculado pelo servidor, **para** informar o valor correto ao cliente.

- Alterar composição/quantidade solicita nova simulação e apresenta unitário e subtotal.
- Simular não cria pedido ou item.
- A gravação usa novo cálculo no backend; preço enviado pelo cliente não é autoridade.

### US05 — Montar pedido com vários itens
**Como** atendente, **quero** agrupar personalizações no mesmo pedido, **para** cobrar tudo junto.

- A interface cria pedido aberto ao incluir o primeiro item.
- Composição idêntica soma quantidade; composição diferente cria outra linha.
- Total corresponde à soma dos subtotais calculados pelo servidor.

### US06 — Corrigir pedido aberto
**Como** atendente, **quero** editar quantidades/composição ou remover itens, **para** corrigir a venda antes do pagamento.

- Alterar somente quantidade conserva o preço já aplicado.
- Alterar composição recalcula com preços vigentes.
- Remover item atualiza o total.
- Pedido pago não permite edição ou exclusão.

### US07 — Registrar recebimento
**Como** atendente, **quero** confirmar dinheiro, PIX ou cartão, **para** finalizar uma venda recebida.

- Posso selecionar uma das três formas.
- Pedido vazio não pode ser pago.
- Sucesso grava `pago_em`, forma e estado `PAGO`.
- Repetir ou concorrer com a confirmação não duplica nem substitui o pagamento.

### US08 — Consultar pedidos
**Como** atendente, **quero** retomar pedidos abertos e consultar pedidos pagos, **para** continuar atendimento ou revisar a venda.

- A lista permite distinguir pedidos abertos e pagos.
- Pedido aberto pode ser retomado.
- Pedido pago pode ser consultado com itens e preços aplicados.

### US09 — Manter catálogo
**Como** responsável pelo catálogo, **quero** cadastrar/atualizar bases, tamanhos, preços e adicionais, **para** manter a oferta correta.

- Campos obrigatórios e valores positivos são validados.
- Duplicidades de nomes, volume ou par base+tamanho são recusadas.
- Posso ativar/desativar registros.
- Se já vendido, exclusão é recusada; desativação é permitida.

### US10 — Fechar o dia
**Como** responsável pelo fechamento, **quero** consultar recebimentos por forma, **para** reconciliar o caixa.

- Só pedidos pagos no dia local entram no total; pedidos abertos não entram.
- Cada pedido conta uma vez.
- Dinheiro, PIX e cartão são apresentados mesmo com valor zero.
- Soma por forma é igual ao total do período.

### US11 — Consultar intervalo de datas
**Como** responsável pelo fechamento, **quero** escolher datas inicial e final, **para** analisar períodos maiores.

- O período inclui todo o dia final.
- Datas invertidas são recusadas com erro explícito.
- Usa-se horário de pagamento, não de abertura.

### US12 — Diagnosticar a integração
**Como** pessoa que opera o sistema, **quero** consultar erros e a documentação da API, **para** identificar problemas sem valores incorretos silenciosos.

- Erros incluem status HTTP e corpo padronizado.
- A interface informa falha de conexão e erros de negócio.
- Swagger apresenta endpoints e schemas.

## 8. Modelo relacional

O banco atual é **MySQL 8/InnoDB**, versionado por Flyway. São sete tabelas: `base_tamanho` resolve o N:N entre bases e tamanhos e guarda o preço; `item_adicional` resolve o N:N entre item e adicional e guarda o preço histórico do adicional.

```mermaid
erDiagram
    BASE ||--o{ BASE_TAMANHO : possui
    TAMANHO ||--o{ BASE_TAMANHO : dimensiona
    BASE_TAMANHO ||--o{ ITEM_PEDIDO : precifica
    PEDIDO ||--o{ ITEM_PEDIDO : contem
    ITEM_PEDIDO ||--o{ ITEM_ADICIONAL : personaliza
    ADICIONAL ||--o{ ITEM_ADICIONAL : aplicado

    BASE {
        BIGINT id PK
        VARCHAR nome UK
        BOOLEAN ativo
    }
    TAMANHO {
        BIGINT id PK
        INTEGER volume_ml UK
        BOOLEAN ativo
    }
    BASE_TAMANHO {
        BIGINT id PK
        BIGINT base_id FK
        BIGINT tamanho_id FK
        DECIMAL preco
        BOOLEAN ativo
        UNIQUE base_id_tamanho_id
    }
    ADICIONAL {
        BIGINT id PK
        VARCHAR nome UK
        VARCHAR categoria
        DECIMAL preco
        BOOLEAN ativo
    }
    PEDIDO {
        BIGINT id PK
        VARCHAR status
        DATETIME aberto_em
        DATETIME pago_em
        VARCHAR forma_pagamento
        DECIMAL valor_total
        BIGINT versao
    }
    ITEM_PEDIDO {
        BIGINT id PK
        BIGINT pedido_id FK
        BIGINT base_tamanho_id FK
        INTEGER quantidade
        DECIMAL preco_base_aplicado
        DECIMAL valor_unitario_aplicado
    }
    ITEM_ADICIONAL {
        BIGINT item_id PK, FK
        BIGINT adicional_id PK, FK
        DECIMAL preco_aplicado
    }
```

| Tabela | Conteúdo e restrições principais |
|---|---|
| `base` | `id` PK, nome único, ativo. |
| `tamanho` | `id` PK, volume único e > 0, ativo. |
| `base_tamanho` | `id` PK, FKs base/tamanho, par único, preço ≥ 0, ativo. |
| `adicional` | `id` PK, nome único, categoria limitada a FRUTA/CALDA/ACOMPANHAMENTO, preço ≥ 0, ativo. |
| `pedido` | `id` PK, estado ABERTO/PAGO, datas de abertura/pagamento, forma DINHEIRO/PIX/CARTAO, total ≥ 0, versão JPA. CHECK mantém status/data/forma coerentes. |
| `item_pedido` | `id` PK, FK para pedido e combinação, quantidade ≥ 1, preço base e unitário aplicados. |
| `item_adicional` | PK composta `(item_id, adicional_id)`, FKs para item/adicional, preço aplicado. Um adicional não se repete no item. |

### Cardinalidades e integridade

1. `BASE 1:N BASE_TAMANHO` e `TAMANHO 1:N BASE_TAMANHO`; conceitualmente base e tamanho têm relação N:N, resolvida pela combinação com preço.
2. `BASE_TAMANHO 1:N ITEM_PEDIDO`: a combinação vendida é referenciada pelo item.
3. `PEDIDO 1:N ITEM_PEDIDO`: pedido contém itens; exclusão de pedido aberto remove itens em cascata.
4. `ITEM_PEDIDO N:N ADICIONAL`, resolvida por `ITEM_ADICIONAL`; remover item remove associações.
5. Catálogo referenciado por venda é protegido contra exclusão para preservar histórico. Desativar não altera os pedidos existentes.
6. `preco_base_aplicado`, `valor_unitario_aplicado` e `preco_aplicado` congelam os valores da venda.
7. `aberto_em` e `pago_em` são `DATETIME(6)` armazenados em UTC. Fechamento converte o fuso da loja, padrão `America/Sao_Paulo`.
8. `V1__esquema.sql` define o DDL; `V2__dados_iniciais.sql` carrega dados iniciais. O DDL MySQL é a fonte de verdade para tipos e restrições.

## 9. Visão geral da API

Base local: `http://localhost:8080/api`. Consulte [api.md](./api.md) para payloads, exemplos e respostas completas.

| Recurso | Rotas/operações |
|---|---|
| Bases | `/api/bases`, `/api/bases/{id}` — GET, POST, PUT, DELETE. |
| Tamanhos | `/api/tamanhos`, `/api/tamanhos/{id}` — GET, POST, PUT, DELETE. |
| Combinações | `/api/combinacoes`, `/api/combinacoes/{id}` — GET, POST, PUT, DELETE. |
| Adicionais | `/api/adicionais`, `/api/adicionais/{id}` — GET, POST, PUT, DELETE. |
| Cardápio | `/api/cardapio` — GET do catálogo ativo. |
| Simulação | `/api/pedidos/simular-item` — POST sem persistência. |
| Pedidos | `/api/pedidos`, `/api/pedidos/{id}` — criar, listar, consultar e excluir pedido aberto. |
| Itens | `/api/pedidos/{id}/itens`, `/api/pedidos/{id}/itens/{itemId}` — adicionar, atualizar e remover. |
| Pagamento | `/api/pedidos/{id}/pagamento` — POST para finalizar. |
| Caixa | `/api/caixa/fechamento` — GET com `data` ou `inicio`/`fim`. |
| Relatório | `/api/relatorios/faturamento` — GET com `dataInicial`/`dataFinal`, inclusivas. |

Erros usam códigos apropriados: `400` validação/parâmetro, `404` recurso ausente, `409` conflito, `422` regra de negócio e `500` falha inesperada. O JSON contém timestamp, status, descrição, mensagem, caminho e erros de campo quando aplicável. Criações retornam `201`; exclusões sem corpo, `204`; remoção de item retorna o pedido atualizado (`200`).

## 10. Dados iniciais

O seed contém bases Açaí e Cupuaçu; tamanhos 300, 500 e 700 ml; seis preços (Açaí R$ 12/16/20 e Cupuaçu R$ 13/17/21); e frutas Banana/Morango/Kiwi, caldas Leite condensado/Chocolate/Mel, acompanhamentos Granola/Paçoca/Leite em pó. São dados iniciais de demonstração; novos preços de venda são sempre validados pelo servidor a partir do catálogo vigente.

## 11. Testes e requisitos de ambiente

Na validação anterior do projeto, foram aprovados **32 testes de backend** e **7 testes de frontend**, além do build TypeScript/Vite. Testes de integração backend usam MySQL via Testcontainers e requerem Docker ativo.

| Parte | Tecnologia/versão observada |
|---|---|
| Backend | Java 21, Spring Boot 3.5.7, Spring MVC, Spring Data JPA, Bean Validation |
| Persistência | MySQL 8 / InnoDB, Flyway |
| Documentação API | springdoc OpenAPI / Swagger UI |
| Testes backend | JUnit, Spring Boot Test, Testcontainers |
| Frontend | React 18.3.1, TypeScript 5.8.3, Vite, React Router |
| Testes frontend | Vitest e utilitários de teste existentes |
| Execução | Docker Compose, MySQL, backend e frontend servido por Nginx |

Pré-requisitos: JDK 21, Node.js 20+ e Docker. Na raiz do projeto:

```powershell
Copy-Item .env.example .env
docker compose up --build
```

Endereços locais: frontend `http://localhost:5173` (ou `http://127.0.0.1:5173`), API `http://localhost:8080/api`, Swagger `http://localhost:8080/swagger-ui.html` e OpenAPI `http://localhost:8080/v3/api-docs`. O Flyway aplica as migrações ao iniciar.

## 12. Decisões e limitações conhecidas

1. **Banco:** a proposta original citava PostgreSQL, mas a implementação deliberadamente usa MySQL 8; migrações, driver e Compose correspondem ao MySQL.
2. **Frontend:** foi mantido TypeScript conforme a proposta, apesar de uma instrução de implementação divergente.
3. **Relatórios:** coexistem fechamento por data/horário e faturamento por datas inclusivas; ambos usam pedidos pagos e o mesmo formato geral de resultado.
4. **Pedido:** não existe `PUT /api/pedidos/{id}`; alterações são feitas pelos itens enquanto aberto.
5. **Exclusão de item:** retorna o pedido atualizado (`200`) para a interface atualizar total imediatamente.
6. **Segurança:** autenticação/autorização não foram implementadas porque o escopo adotado as dispensa. Não se deve apresentar login ou perfis como comportamento já disponível.
7. **Esquema:** tabelas/DDL de `V1__esquema.sql` são a fonte autoritativa para tipos MySQL; diagramas e texto lógico devem permanecer coerentes com essa migração.

Justificativas adicionais estão em [ajustes-na-proposta.md](./ajustes-na-proposta.md).

## 13. Glossário

| Termo | Significado |
|---|---|
| Combinação | Base e tamanho associados com preço e ativação. |
| Preço aplicado | Valor copiado do catálogo para registrar quanto foi cobrado na venda. |
| Pedido aberto | Em edição; ainda não integra faturamento. |
| Pedido pago | Finalizado com forma e instante de pagamento; imutável. |
| `[início, fim)` | Intervalo que inclui o início e exclui o fim. Para datas inclusivas, o limite final é o início do dia seguinte. |
| Flyway | Versiona e aplica migrações do banco. |
| Testcontainers | Executa MySQL em contêiner nos testes de integração. |

