# Modelo lógico e dicionário de dados

Banco: MySQL 8 (InnoDB). Esquema criado pelo Flyway em [`backend/src/main/resources/db/migration/V1__esquema.sql`](../backend/src/main/resources/db/migration/V1__esquema.sql). Dados de demonstração em [`V2__dados_iniciais.sql`](../backend/src/main/resources/db/migration/V2__dados_iniciais.sql).

Legenda: **PK** chave primária · **FK** chave estrangeira · **UQ** único · **NN** não nulo.

## Tabelas

### `base`
| Campo | Tipo | Restrições | Descrição |
|---|---|---|---|
| id | BIGINT AUTO_INCREMENT | PK | Identificador |
| nome | VARCHAR(50) | NN, UQ | Nome da base (Açaí, Cupuaçu) |
| ativo | BOOLEAN | NN, default TRUE | Disponível para novos itens |

### `tamanho`
| Campo | Tipo | Restrições | Descrição |
|---|---|---|---|
| id | BIGINT AUTO_INCREMENT | PK | Identificador |
| volume_ml | INTEGER | NN, UQ, CHECK (> 0) | Volume em mililitros |
| ativo | BOOLEAN | NN, default TRUE | Disponível para novos itens |

### `base_tamanho` (combinação e preço)
| Campo | Tipo | Restrições | Descrição |
|---|---|---|---|
| id | BIGINT AUTO_INCREMENT | PK | Identificador |
| base_id | BIGINT | NN, FK → base(id), UQ (com tamanho_id) | Base |
| tamanho_id | BIGINT | NN, FK → tamanho(id), UQ (com base_id) | Tamanho |
| preco | NUMERIC(10,2) | NN, CHECK (>= 0) | Preço da combinação |
| ativo | BOOLEAN | NN, default TRUE | Disponível para novos itens |

Índices: `uq_base_tamanho_par (base_id, tamanho_id)`; `ix_base_tamanho_tamanho (tamanho_id)`.

### `adicional`
| Campo | Tipo | Restrições | Descrição |
|---|---|---|---|
| id | BIGINT AUTO_INCREMENT | PK | Identificador |
| nome | VARCHAR(60) | NN, UQ | Nome do adicional |
| categoria | VARCHAR(20) | NN, CHECK IN ('FRUTA','CALDA','ACOMPANHAMENTO') | Categoria |
| preco | NUMERIC(10,2) | NN, CHECK (>= 0) | Preço vigente no catálogo |
| ativo | BOOLEAN | NN, default TRUE | Disponível para novos itens |

Índice: `ix_adicional_categoria (categoria)`.

### `pedido`
| Campo | Tipo | Restrições | Descrição |
|---|---|---|---|
| id | BIGINT AUTO_INCREMENT | PK | Identificador |
| status | VARCHAR(10) | NN, CHECK IN ('ABERTO','PAGO') | Ciclo do pedido |
| aberto_em | DATETIME(6) | NN | Abertura do pedido, em UTC |
| pago_em | DATETIME(6) | nulo se ABERTO | Data e hora do pagamento, em UTC |
| forma_pagamento | VARCHAR(10) | nulo se ABERTO; CHECK IN ('DINHEIRO','PIX','CARTAO') | Forma de pagamento |
| valor_total | NUMERIC(10,2) | NN, default 0, CHECK (>= 0) | Soma dos subtotais, calculada pelo servidor |
| versao | BIGINT | NN, default 0 | **Controle de concorrência otimista** (`@Version` do JPA). Incrementa a cada alteração do pedido e serve de rede de segurança. |

CHECK `ck_pedido_estado`: `ABERTO` exige `pago_em` e `forma_pagamento` nulos; `PAGO` exige ambos preenchidos.

Índices: `ix_pedido_pago_em (pago_em)`; `ix_pedido_status (status)`.

### `item_pedido`
| Campo | Tipo | Restrições | Descrição |
|---|---|---|---|
| id | BIGINT AUTO_INCREMENT | PK | Identificador |
| pedido_id | BIGINT | NN, FK → pedido(id) ON DELETE CASCADE | Pedido dono do item |
| base_tamanho_id | BIGINT | NN, FK → base_tamanho(id) | Combinação escolhida |
| quantidade | INTEGER | NN, CHECK (>= 1) | Unidades com a mesma personalização |
| preco_base_aplicado | NUMERIC(10,2) | NN, CHECK (>= 0) | **Preço congelado** da combinação na gravação |
| valor_unitario_aplicado | NUMERIC(10,2) | NN, CHECK (>= 0) | **Preço congelado** do valor unitário (base + adicionais) |

Subtotal = `valor_unitario_aplicado × quantidade` (calculado, não armazenado).

Índices: `ix_item_pedido_pedido (pedido_id)`; `ix_item_pedido_base_tamanho (base_tamanho_id)`.

### `item_adicional` (associativa, N:N item ↔ adicional)
| Campo | Tipo | Restrições | Descrição |
|---|---|---|---|
| item_id | BIGINT | PK (composta), FK → item_pedido(id) ON DELETE CASCADE | Item |
| adicional_id | BIGINT | PK (composta), FK → adicional(id) | Adicional |
| preco_aplicado | NUMERIC(10,2) | NN, CHECK (>= 0) | **Preço congelado** do adicional no momento da venda |

PK composta `pk_item_adicional (item_id, adicional_id)`: cada adicional entra no máximo uma vez por item (RN03).

Índice: `ix_item_adicional_adicional (adicional_id)`.

## Relacionamentos

| Relação | Cardinalidade | Como é resolvida |
|---|---|---|
| BASE — BASE_TAMANHO | 1:N | `base_tamanho.base_id` |
| TAMANHO — BASE_TAMANHO | 1:N | `base_tamanho.tamanho_id` |
| BASE ↔ TAMANHO | N:N | Pela entidade associativa `base_tamanho` (com preço) |
| BASE_TAMANHO — ITEM_PEDIDO | 1:N | `item_pedido.base_tamanho_id` |
| PEDIDO — ITEM_PEDIDO | 1:N | `item_pedido.pedido_id` (cascata na exclusão) |
| ITEM_PEDIDO — ITEM_ADICIONAL | 1:N | `item_adicional.item_id` (cascata) |
| ADICIONAL — ITEM_ADICIONAL | 1:N | `item_adicional.adicional_id` |
| ITEM_PEDIDO ↔ ADICIONAL | N:N | Pela entidade associativa `item_adicional` (com preço aplicado) |

## Política de valores monetários

- Tipo no banco: `NUMERIC(10,2)` (sinônimo de `DECIMAL(10,2)` no MySQL). Tipo no Java: `BigDecimal`, nunca `double`.
- Escala 2 em todas as operações; arredondamento **HALF_UP** (`CalculadoraPreco`).
- Preços iguais ou maiores que zero (validação na API e CHECK no banco).

## Política de datas e fuso

- O banco grava `aberto_em` e `pago_em` em **UTC**, sem informação de fuso embutida (MySQL não tem tipo `TIMESTAMPTZ`).
- A conexão JDBC e o Hibernate são configurados para UTC (`connectionTimeZone=UTC`/`serverTimezone=UTC` na URL; `hibernate.jdbc.time_zone=UTC`), de modo que todo instante persistido e lido é UTC, sem conversão implícita do servidor.
- O fechamento de caixa (RN09) converte o fuso da loja (`America/Sao_Paulo`, configurável) para UTC antes de consultar o banco.
- A interface exibe datas e horas já convertidas para `America/Sao_Paulo`, em formato brasileiro.

## Diagrama

[`der.svg`](der.svg) (também em [`der.png`](der.png)), gerado a partir de [`der.mmd`](der.mmd).

```mermaid
erDiagram
    BASE ||--o{ BASE_TAMANHO : "1:N"
    TAMANHO ||--o{ BASE_TAMANHO : "1:N"
    BASE_TAMANHO ||--o{ ITEM_PEDIDO : "1:N"
    PEDIDO ||--o{ ITEM_PEDIDO : "1:N (cascade)"
    ITEM_PEDIDO ||--o{ ITEM_ADICIONAL : "1:N (cascade)"
    ADICIONAL ||--o{ ITEM_ADICIONAL : "1:N"
```
