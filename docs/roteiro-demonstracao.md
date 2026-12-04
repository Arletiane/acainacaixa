# Roteiro de demonstração

Pode ser feito pelo **Swagger** (`http://localhost:8080/swagger-ui.html`) ou pela **tela** (`http://localhost:5173`). Os passos marcados com 🖥️ são feitos na tela; os demais, no Swagger.

Antes de começar: a API deve estar rodando com o banco migrado (ver README).

| # | Passo | Resultado esperado | Critério |
|---|---|---|---|
| 1 | `GET /api/cardapio` 🖥️ aba Balcão (lista de bases e tamanhos) | Açaí e Cupuaçu; tamanhos 300, 500 e 700 ml; adicionais de frutas, caldas e acompanhamentos | 1 |
| 2 | `POST /api/pedidos` 🖥️ ao incluir o primeiro item | `201`, pedido `ABERTO`, `valorTotal: 0.00` | 2 |
| 3 | Item 1: `POST /api/pedidos/{id}/itens` com `{"combinacaoId": 2, "quantidade": 2, "adicionalIds": [1, 7]}` (Açaí 500 ml + Banana + Granola) 🖥️ Açaí, 500 ml, quantidade 2, Banana e Granola | Valor unitário **R$ 19,50**; subtotal **R$ 39,00** | 2, exemplo obrigatório |
| 4 | Item 2: Cupuaçu 300 ml + Leite condensado, quantidade 1 🖥️ | Linha separada; valor unitário R$ 15,50 | 2 |
| 5 | `GET /api/pedidos/{id}` | Total **R$ 54,50**, calculado pelo backend | 2 |
| 6 | Tentar pagar um pedido vazio: `POST /api/pedidos` (novo) e depois `POST /api/pedidos/{id}/pagamento` | `422` com mensagem de pedido vazio. 🖥️ o botão "Confirmar pagamento" fica desabilitado | 4 |
| 7 | `POST /api/pedidos/{id}/pagamento` com `{"formaPagamento": "PIX"}` 🖥️ confirmar | `200`, status `PAGO`. Pagar de novo → `409`. Incluir item → `409` | 4, 5 |
| 8 | Fazer uma venda em dinheiro (pedido com Açaí 700 ml) e outra em cartão (Cupuaçu 500 ml). Deixar uma aberta 🖥️ | Duas vendas pagas e um pedido aberto | 6 |
| 9 | `GET /api/caixa/fechamento?data=AAAA-MM-DD` (hoje) 🖥️ aba Fechamento | Total = soma das três formas; o pedido aberto não conta; cada pedido conta uma vez; forma sem venda aparece com zero | 6, 7 |
| 10 | Alterar o preço da granola: `PUT /api/adicionais/{id}` com preço 3,00 e consultar de novo os pedidos e o fechamento | Os valores das vendas **não mudam** (R$ 39,00 no pedido e no fechamento) | 5 |
| 11 | `DELETE /api/adicionais/{id}` da granola | `409` com a mensagem sugerindo desativar | 3 |
| 12 | `PUT /api/adicionais/{id}` com `"ativo": false` 🖥️ Catálogo → Desativar | A granola some do balcão; `GET /api/cardapio` não a lista | 3 |
| 13 | Erros de validação: `POST /api/pedidos/{id}/itens` com quantidade `0` | `400` com `campos` apontando `quantidade` | 8 |
| 14 | Pedido inexistente: `GET /api/pedidos/999999` | `404` no formato padrão de erro | 8 |

Ao final, os critérios da proposta (seção 8) ficam comprovados como indicado na coluna "Critério", e o detalhamento está em [`requisitos-funcionalidades.md`](requisitos-funcionalidades.md).

> Observação: os passos 9 e 10 consultam o fechamento do dia. O fechamento usa o horário de São Paulo; os pedidos pagos no dia de hoje aparecem nele.
