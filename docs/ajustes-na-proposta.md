# Ajustes e decisões de implementação

Decisões tomadas onde a proposta (`Proposta_Projeto_Acai_no_Caixa`) e o enunciado não fixam o detalhe. Cada item indica a seção da proposta onde caberia e uma frase pronta para colar.

## Mudança explícita: banco de dados agora é MySQL

A proposta (seção 2) e o enunciado do professor (seção "Requisitos obrigatórios") especificam **PostgreSQL**. Durante a implementação, foi pedido explicitamente trocar o gerenciador de banco para **MySQL 8**, o que foi feito em todo o projeto: esquema Flyway (`V1__esquema.sql`, `V2__dados_iniciais.sql`), driver e dependências do `pom.xml`, `application.yml`, `compose.yaml`, `backend/docker-compose.yml`, `.env.example` e a documentação (`modelo-logico.md`, `der.mmd`/`der.svg`/`der.png`).

Principais adaptações de sintaxe PostgreSQL → MySQL:
- `BIGSERIAL` → `BIGINT AUTO_INCREMENT PRIMARY KEY`.
- `TIMESTAMPTZ` → `DATETIME(6)`, com a aplicação gravando e lendo sempre em UTC (não há tipo com fuso embutido no MySQL). Ver "Política de datas e fuso" em `modelo-logico.md`.
- `flyway-database-postgresql` → `flyway-mysql`; driver `org.postgresql:postgresql` → `com.mysql:mysql-connector-j`.
- Script de dados iniciais: a junção com uma tabela `VALUES (...) AS v(...)` (sintaxe PostgreSQL) foi reescrita com `UNION ALL`, compatível com ambos os bancos.
- **Testes de integração**: a solução anterior sem Docker (`io.zonky.test:embedded-postgres`) não tem equivalente direto e maduro para MySQL 8; foi substituída por **Testcontainers** (`mysql:8.4` em contêiner real), o que passa a exigir Docker em execução para rodar `mvnw test` e `mvnw spring-boot:test-run`. Esse requisito já existia no projeto por causa do `compose.yaml`, então não é uma dependência nova — é a mesma, agora também usada pelos testes.

Esta é uma divergência deliberada em relação aos dois documentos de referência, feita a pedido explícito durante a implementação, e está registrada aqui para constar no relatório final.

## Divergências entre os documentos

| # | Assunto | Decisão | Seção | Frase pronta |
|---|---|---|---|---|
| D1 | Frontend em **TypeScript** ou JavaScript? A proposta diz "React com TypeScript e Vite"; o prompt de implementação diz JavaScript. | TypeScript. A proposta é a referência oficial. | 2 (Tecnologias) | "O frontend foi desenvolvido em React com TypeScript e Vite, conforme a proposta." |
| D2 | Endpoint de faturamento. O enunciado pede `/api/relatorios/faturamento`; o prompt pede `/api/caixa/fechamento`. | Os dois existem, com a mesma resposta. | 9 (Endpoints) | "O faturamento é consultado em `/api/caixa/fechamento` (por dia ou por intervalo de horário) e em `/api/relatorios/faturamento` (por datas, incluindo o último dia)." |
| D3 | Resposta do `DELETE` de item: 204 (enunciado) ou pedido atualizado (prompt). | Pedido atualizado, com `200`, porque a interface precisa do novo total. | 9 (Endpoints) | "A remoção de item devolve o pedido atualizado, com o total recalculado." |
| D4 | `PUT /api/pedidos/{id}` ("atualizar pedidos" no enunciado). O pedido não tem campos de cabeçalho editáveis. | Não implementado. As alterações ocorrem pelos endpoints de itens. | 6 (Modelo) | "O cabeçalho do pedido não possui campos editáveis; as alterações são feitas nos itens enquanto o pedido estiver aberto." |

## Modelo e regras

| # | Assunto | Decisão | Seção | Frase pronta |
|---|---|---|---|---|
| R1 | Valores de status e forma de pagamento | `status`: `ABERTO`, `PAGO`. `forma_pagamento`: `DINHEIRO`, `PIX`, `CARTAO`. Validados por CHECK no banco e por enum na API. | 6 (Modelo lógico) | "Os valores de status são ABERTO e PAGO; as formas de pagamento são DINHEIRO, PIX e CARTAO." |
| R2 | Cada adicional entra uma vez por item | Adicional repetido no mesmo item retorna `400`. Garantido pela PK composta de `item_adicional`. | 4 (Montagem) | "Cada adicional pode aparecer no máximo uma vez em cada item." |
| R3 | Item idêntico soma a quantidade | Mesma combinação e mesmo conjunto de adicionais: a quantidade é somada à linha existente, preservando os preços registrados. | 4 (Montagem) | "Ao incluir um item idêntico a uma linha existente, as quantidades são somadas." |
| R4 | Alterar a composição de um item | A linha antiga é removida e a nova recebe os preços atuais do catálogo. Se já existir linha idêntica, a quantidade é somada a ela. Alterar só a quantidade preserva os preços. | 4 (Cálculo) | "Ao alterar a composição de um item, os preços são recalculados com o catálogo vigente; ao alterar apenas a quantidade, os preços registrados são mantidos." |
| R5 | Códigos 422 | `422` para finalizar pedido vazio e para usar combinação, base, tamanho ou adicional inativo. `409` para alterar ou pagar pedido pago, duplicidade e registro já vendido. | 7 (Pagamento) | "Regras de negócio violadas retornam 422 e conflitos de estado ou de integridade retornam 409." |
| R6 | Preço zero | Aceito (`>= 0`). A proposta exige "preços iguais ou superiores a zero". | 4 (Cálculo) | "Os preços devem ser iguais ou superiores a zero." |
| R7 | Alterar base ou tamanho de uma combinação | Não permitido. Base e tamanho identificam a combinação; a alteração é só de preço e situação. | 5 (Catálogo) | "Base e tamanho de uma combinação não são alterados após o cadastro; crie outra combinação se necessário." |

## Fechamento de caixa

| # | Assunto | Decisão | Seção | Frase pronta |
|---|---|---|---|---|
| F1 | Intervalo de datas | Meio aberto `[início, fim)`. Para datas, vai do início do primeiro dia ao início do dia seguinte ao último. | 8 (Fechamento) | "O fechamento considera o intervalo do início da data inicial até o início do dia seguinte à data final." |
| F2 | Fuso | `America/Sao_Paulo` (configurável em `app.fuso`). O JDBC usa UTC. | 8 (Fechamento) | "Os horários são interpretados no fuso de São Paulo e armazenados em UTC." |
| F3 | Contagem única de pedidos | A agregação é feita sobre a tabela `pedido`, sem join com itens. Assim, cada pedido conta uma vez. | 8 (Fechamento) | "Cada pedido pago é contado uma única vez, independentemente do número de itens." |
| F4 | Período da listagem de pagos | `GET /api/pedidos?status=PAGO&inicio=&fim=` filtra pela data do **pagamento**, a mesma base do fechamento. Para os demais status, pela data de abertura. | 9 (Endpoints) | "A listagem de pedidos pagos por período usa a data do pagamento." |
| F5 | Intervalo invertido | `400`, com o campo indicado. | 8 (Fechamento) | "Intervalos com data final anterior à inicial são recusados." |

## Concorrência e pagamento

| # | Assunto | Decisão | Seção | Frase pronta |
|---|---|---|---|---|
| C1 | Mecanismo | Duas camadas: **bloqueio pessimista** (`SELECT ... FOR UPDATE`) nas operações de item e de pagamento, e **`@Version`** (`versao`) como rede de segurança. | 7 (Pagamento) | "A confirmação de pagamento e as alterações de itens são serializadas por bloqueio de linha; o controle de versão otimista protege contra conflitos residuais." |
| C2 | Segunda confirmação | Retorna `409` e preserva o pagamento original. Após o bloqueio, a segunda transação enxerga o status `PAGO`. | 7 (Pagamento) | "Uma segunda confirmação do mesmo pedido retorna conflito e não altera o pagamento original." |
| C3 | Pagamento consistente | O total é recalculado no momento do pagamento, a partir dos itens persistidos. | 7 (Pagamento) | "O total é recalculado a partir dos itens no momento da confirmação." |

## Tecnologia

| # | Assunto | Decisão | Seção | Frase pronta |
|---|---|---|---|---|
| T1 | Versões | Java 21, Spring Boot 3.5.7, springdoc 2.8.13, Flyway com `flyway-mysql`, MySQL 8.4, React 18.3.1, Vite 6.3.5, TypeScript 5.8.3, Vitest 3.1.4, react-router-dom 6.30.1, Testcontainers 1.20.4. | 2 (Tecnologias) | "As versões utilizadas estão registradas no README." |
| T2 | Maven Wrapper | `backend/mvnw`, `backend/mvnw.cmd` e `backend/.mvn/wrapper/maven-wrapper.properties` estão no repositório (Maven 3.9.9, maven-wrapper 3.3.2), obtidos diretamente do repositório oficial `apache/maven-wrapper` (o Maven Central estava bloqueado na sessão, mas o GitHub não). Nenhuma instalação prévia do Maven é necessária. | 2 (Tecnologias) | "O projeto inclui o Maven Wrapper; não é necessário instalar o Maven." |
| T3 | Execução sem instalar o MySQL | Classe `AcaiNoCaixaLocal` (em `src/test/java`) sobe um MySQL 8.4 real via Testcontainers e executa a aplicação com `mvnw spring-boot:test-run`. Requer Docker em execução. | 2 (Execução) | "A aplicação pode ser executada com um MySQL em contêiner (Testcontainers) para avaliação local, sem instalar o banco." |
| T4 | Imagem do backend no Docker | Build com a imagem Maven oficial, sem depender do wrapper dentro do contexto. | 2 (Execução) | "A imagem do backend é construída com Maven e Java 21 em build multi-estágio." |

## Pendências

| # | Assunto | Situação |
|---|---|---|
| P1 | **Validação Cloudflare** | Depende de esclarecimento do professor. Não implementada. Não impede a continuidade do escopo, porque a proposta adota a dispensa de autenticação do Tema A. |
| P2 | Login Google e perfis ADMIN/ATENDENTE | Extensão futura, descrita no README. Não implementada. |
