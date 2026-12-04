# API — Açaí no Caixa

Base: `http://localhost:8080/api` · Swagger UI: `http://localhost:8080/swagger-ui.html` · OpenAPI: `/v3/api-docs`

Convenções:
- Dinheiro em reais, 2 casas decimais, enviado como número JSON (ex.: `16.00`).
- Datas e horários em ISO 8601 (instantes com `Z`, ex.: `2026-12-03T18:20:00Z`). A tela exibe no fuso `America/Sao_Paulo`.
- Preços, subtotais e totais são **sempre calculados pelo servidor**. Nenhum DTO de entrada aceita preço de item, subtotal ou total.
- IDs são numéricos (`Long`).

## Formato de erro

Todo erro usa o mesmo formato:

```json
{
  "timestamp": "2026-12-03T15:20:00-03:00",
  "status": 409,
  "erro": "Conflict",
  "mensagem": "O pedido 12 já foi pago e não pode ser alterado.",
  "caminho": "/api/pedidos/12/itens",
  "campos": [{ "campo": "quantidade", "mensagem": "deve ser maior ou igual a 1" }]
}
```

`campos` aparece somente quando há erro de validação por campo.

| HTTP | Quando |
|---|---|
| 400 | Dados inválidos: quantidade ≤ 0, preço negativo, forma de pagamento inválida, JSON malformado, data inválida, adicional repetido no item, intervalo de datas invertido |
| 404 | Recurso inexistente (pedido, item, base, tamanho, combinação, adicional) ou item que não pertence ao pedido informado |
| 409 | Alterar ou pagar pedido já pago; nome/volume/par base+tamanho duplicado; excluir registro já vendido (a mensagem sugere desativar); conflito de concorrência |
| 422 | Regra de negócio: finalizar pedido vazio; usar combinação, base, tamanho ou adicional inativo |
| 500 | Erro interno, com mensagem genérica (o stack trace vai para o log) |

Códigos de sucesso: `200` leitura/atualização, `201` criação (com `Location`), `204` exclusão sem corpo.

---

## Catálogo

Os quatro recursos têm CRUD completo. As listas aceitam `?ativo=true|false`. O `PUT` altera também o campo `ativo` (é assim que se ativa ou desativa). O `DELETE` segue a regra RN08: exclui somente se não houver vínculo com venda; caso contrário devolve `409`.

### Bases — `/api/bases`

| Método | Caminho | Resposta |
|---|---|---|
| GET | `/api/bases` | 200 lista |
| GET | `/api/bases/{id}` | 200 / 404 |
| POST | `/api/bases` | 201 |
| PUT | `/api/bases/{id}` | 200 / 404 / 409 (nome repetido) |
| DELETE | `/api/bases/{id}` | 204 / 404 / 409 |

Requisição (POST):
```json
{ "nome": "Maracujá", "ativo": true }
```
Resposta (201):
```json
{ "id": 3, "nome": "Maracujá", "ativo": true }
```

### Tamanhos — `/api/tamanhos`

Mesmo padrão. Requisição: `{ "volumeMl": 400, "ativo": true }`. Resposta: `{ "id": 4, "volumeMl": 400, "ativo": true }`.

Erros: `volumeMl` ≤ 0 → 400 com `campos`; volume repetido → 409.

### Combinações (base + tamanho + preço) — `/api/combinacoes`

Cada par base + tamanho tem um preço próprio. A resposta traz o nome da base e o volume.

Requisição (POST):
```json
{ "baseId": 1, "tamanhoId": 2, "preco": 16.00, "ativo": true }
```
Resposta (201):
```json
{ "id": 2, "baseId": 1, "nomeBase": "Açaí", "tamanhoId": 2, "volumeMl": 500, "preco": 16.00, "ativo": true }
```

Alteração (PUT) — base e tamanho identificam a combinação e não mudam; altera-se preço e situação:
```json
{ "preco": 17.50, "ativo": true }
```
Alterar o preço **não altera itens já vendidos** (RN05).

Erros: par duplicado → 409; base ou tamanho inexistente → 404; preço negativo → 400.

### Adicionais — `/api/adicionais`

Filtros: `?categoria=FRUTA|CALDA|ACOMPANHAMENTO` e `?ativo=`.

Requisição (POST):
```json
{ "nome": "Banana", "categoria": "FRUTA", "preco": 2.00, "ativo": true }
```
Resposta (201):
```json
{ "id": 1, "nome": "Banana", "categoria": "FRUTA", "preco": 2.00, "ativo": true }
```

Erros: nome repetido → 409; categoria inválida → 400; preço negativo → 400.

---

## Cardápio e simulação

### GET `/api/cardapio`

Somente itens ativos (base, tamanho, combinação e adicional).

```json
{
  "bases": ["Açaí", "Cupuaçu"],
  "tamanhosMl": [300, 500, 700],
  "combinacoes": [
    { "combinacaoId": 2, "base": "Açaí", "volumeMl": 500, "preco": 16.00 }
  ],
  "fruta": [{ "id": 1, "nome": "Banana", "preco": 2.00 }],
  "calda": [{ "id": 4, "nome": "Leite condensado", "preco": 2.50 }],
  "acompanhamento": [{ "id": 7, "nome": "Granola", "preco": 1.50 }]
}
```

### POST `/api/pedidos/simular-item`

Calcula o valor unitário e o subtotal oficiais **sem gravar nada**.

Requisição:
```json
{ "combinacaoId": 2, "quantidade": 2, "adicionalIds": [1, 7] }
```
Resposta (200):
```json
{
  "combinacaoId": 2,
  "descricao": "Açaí 500 ml + Banana, Granola",
  "precoBase": 16.00,
  "valorUnitario": 19.50,
  "quantidade": 2,
  "subtotal": 39.00,
  "adicionais": [
    { "adicionalId": 1, "nome": "Banana", "categoria": "FRUTA", "precoAplicado": 2.00 },
    { "adicionalId": 7, "nome": "Granola", "categoria": "ACOMPANHAMENTO", "precoAplicado": 1.50 }
  ]
}
```

---

## Pedidos

Status: `ABERTO` → `PAGO`. Formas de pagamento: `DINHEIRO`, `PIX`, `CARTAO`.

### POST `/api/pedidos` — cria pedido aberto

Resposta (201, `Location: /api/pedidos/12`):
```json
{ "id": 12, "status": "ABERTO", "abertoEm": "2026-12-03T18:10:00Z", "pagoEm": null,
  "formaPagamento": null, "valorTotal": 0.00, "itens": [] }
```

### GET `/api/pedidos?status=&inicio=&fim=`

- `status`: `ABERTO` ou `PAGO`.
- `inicio` e `fim` (ISO 8601 com `Z`): para `PAGO` filtram pela **data do pagamento**; para os demais, pela data de abertura. Intervalo `[inicio, fim)`.

### GET `/api/pedidos/{id}`

Resposta com itens, adicionais, preços aplicados, subtotais e total:
```json
{
  "id": 12,
  "status": "ABERTO",
  "abertoEm": "2026-12-03T18:10:00Z",
  "pagoEm": null,
  "formaPagamento": null,
  "valorTotal": 54.50,
  "itens": [
    {
      "id": 30,
      "combinacaoId": 2,
      "base": "Açaí",
      "volumeMl": 500,
      "precoBaseAplicado": 16.00,
      "valorUnitarioAplicado": 19.50,
      "quantidade": 2,
      "subtotal": 39.00,
      "descricao": "Açaí 500 ml + Banana, Granola",
      "adicionais": [
        { "adicionalId": 1, "nome": "Banana", "categoria": "FRUTA", "precoAplicado": 2.00 },
        { "adicionalId": 7, "nome": "Granola", "categoria": "ACOMPANHAMENTO", "precoAplicado": 1.50 }
      ]
    },
    {
      "id": 31,
      "combinacaoId": 4,
      "base": "Cupuaçu",
      "volumeMl": 300,
      "precoBaseAplicado": 13.00,
      "valorUnitarioAplicado": 15.50,
      "quantidade": 1,
      "subtotal": 15.50,
      "descricao": "Cupuaçu 300 ml + Leite condensado",
      "adicionais": [
        { "adicionalId": 4, "nome": "Leite condensado", "categoria": "CALDA", "precoAplicado": 2.50 }
      ]
    }
  ]
}
```

### DELETE `/api/pedidos/{id}` — exclui pedido aberto

`204`. Pedido pago → `409`.

### POST `/api/pedidos/{id}/itens` — adiciona item (201)

Requisição (`quantidade` inteira ≥ 1; `adicionalIds` sem repetição; o preço não é enviado):
```json
{ "combinacaoId": 2, "quantidade": 2, "adicionalIds": [1, 7] }
```
Resposta: pedido atualizado com o total oficial.

Regras aplicadas:
- Item idêntico (mesma combinação e mesmo conjunto de adicionais) **soma a quantidade** na mesma linha (RN03).
- Itens com personalização diferente ocupam linhas distintas.
- Combinação ou adicional inativo → `422`. Combinação inexistente → `404`.
- Pedido pago → `409`.

### PUT `/api/pedidos/{id}/itens/{itemId}` — altera item

Mesmo corpo do POST. Se só a quantidade mudar, os **preços já registrados são preservados**. Se a composição mudar, a linha é refeita com os preços atuais do catálogo. Item de outro pedido → `404`.

### DELETE `/api/pedidos/{id}/itens/{itemId}` — remove item

Devolve `200` com o pedido atualizado (decisão registrada em `ajustes-na-proposta.md`). Item de outro pedido → `404`. Pedido pago → `409`.

### POST `/api/pedidos/{id}/pagamento` — confirma o recebimento

Requisição:
```json
{ "formaPagamento": "PIX" }
```
Resposta (200): pedido com `status: "PAGO"`, `pagoEm` e `formaPagamento` preenchidos.

Erros:
- Pedido vazio → `422` ("Não é possível finalizar um pedido vazio…").
- Forma inválida ou ausente → `400`.
- Pedido já pago, inclusive em confirmação concorrente → `409`, e o pagamento original é preservado.

Exemplo de erro 409:
```json
{
  "timestamp": "2026-12-03T18:25:00-03:00",
  "status": 409,
  "erro": "Conflict",
  "mensagem": "O pedido 12 já foi pago e não pode ser alterado.",
  "caminho": "/api/pedidos/12/pagamento"
}
```

---

## Caixa e relatórios

### GET `/api/caixa/fechamento`

Use **um** dos modos:
- `?data=AAAA-MM-DD`: dia inteiro, de `00:00` a `00:00` do dia seguinte, no fuso da loja.
- `?inicio=AAAA-MM-DDTHH:mm&fim=AAAA-MM-DDTHH:mm`: intervalo `[inicio, fim)` no horário de São Paulo.

Considera somente pedidos **pagos**, pela data e hora do pagamento. Cada pedido conta uma vez, independentemente de itens e adicionais. A agregação é feita no banco.

Resposta:
```json
{
  "inicio": "2026-12-03T03:00:00Z",
  "fim": "2026-12-04T03:00:00Z",
  "totalArrecadado": 54.50,
  "quantidadePedidosPagos": 1,
  "porFormaPagamento": [
    { "formaPagamento": "DINHEIRO", "valor": 0.00, "quantidadePedidos": 0 },
    { "formaPagamento": "PIX", "valor": 54.50, "quantidadePedidos": 1 },
    { "formaPagamento": "CARTAO", "valor": 0.00, "quantidadePedidos": 0 }
  ]
}
```

As três formas aparecem sempre, com zero quando não há venda. A soma de `porFormaPagamento[].valor` é igual a `totalArrecadado`.

Erros: intervalo invertido → `400`; sem `data` e sem `inicio`/`fim` → `400`; `data` combinada com `inicio`/`fim` → `400`.

### GET `/api/relatorios/faturamento?dataInicial=AAAA-MM-DD&dataFinal=AAAA-MM-DD`

Forma do enunciado. Inclui **todo o último dia** (intervalo de `dataInicial 00:00` a `dataFinal + 1 dia 00:00`). Mesma resposta do fechamento. `dataFinal` anterior a `dataInicial` → `400`.

---

## Exemplo ponta a ponta (curl)

```bash
# 1. Cardápio
curl -s http://localhost:8080/api/cardapio

# 2. Criar pedido
curl -s -X POST http://localhost:8080/api/pedidos

# 3. Incluir item: Açaí 500 ml + Banana + Granola, quantidade 2 (pedido 1; combinação 2; adicionais 1 e 7)
curl -s -X POST http://localhost:8080/api/pedidos/1/itens \
  -H 'Content-Type: application/json' \
  -d '{"combinacaoId": 2, "quantidade": 2, "adicionalIds": [1, 7]}'

# 4. Pagar em PIX
curl -s -X POST http://localhost:8080/api/pedidos/1/pagamento \
  -H 'Content-Type: application/json' -d '{"formaPagamento": "PIX"}'

# 5. Fechamento do dia
curl -s "http://localhost:8080/api/caixa/fechamento?data=2026-12-03"
```
