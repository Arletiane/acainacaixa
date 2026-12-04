# Relatório final — Açaí no Caixa

## O que foi implementado

- **Backend** (Java 21, Spring Boot 3.5.7): catálogo (bases, tamanhos, combinações de preço, adicionais) com CRUD completo, ativação/desativação e exclusão física protegida por vínculo com vendas; pedidos com itens personalizáveis, cálculo de preços sempre no servidor, preços congelados na gravação; pagamento com proteção contra confirmação repetida e concorrente (bloqueio pessimista + `@Version`); fechamento de caixa por período, com agregação no banco e fuso configurável; tratamento de erros centralizado e padronizado; Swagger/OpenAPI com exemplos.
- **Banco de dados**: MySQL 8, com migrações Flyway (esquema + dados de demonstração), chaves estrangeiras, índices, restrições `CHECK` e `UNIQUE`.
- **Frontend** (React + TypeScript + Vite): três telas (Catálogo, Balcão, Fechamento), em português, com valores em reais e datas no formato brasileiro, integradas à API real, com validação e tratamento de erro.
- **Testes**: no backend, 32 testes — 3 unitários (`CalculadoraPrecoTest`, cálculo de preços) e 29 de integração em 3 classes (`CaixaIntegracaoTest` 4, `CatalogoIntegracaoTest` 9, `PedidoIntegracaoTest` 16, sobre a classe-base `IntegracaoBase`), cobrindo os 10 cenários da proposta; no frontend, 7 testes (Vitest) em 2 arquivos, cobrindo formatação e descrição de itens.
- **Documentação**: DER (Mermaid, SVG, PNG), modelo lógico e dicionário de dados, documentação da API com exemplos, decisões de implementação, roteiro de demonstração, rastreabilidade de requisitos, Docker Compose e `.env.example`.

## Como iniciar a aplicação

Ver instruções completas no [`README.md`](../README.md). Resumo:

```bash
cp .env.example .env
docker compose up --build
```

Frontend em http://localhost:5173, API em http://localhost:8080, Swagger em http://localhost:8080/swagger-ui.html.

Se o `localhost` não carregar no navegador (aconteceu no computador da verificação), use `127.0.0.1` no lugar. Não rode o `spring-boot:test-run` com o Docker Compose no ar, porque os dois usam a porta 8080.

## Situação da verificação (04/12/2026)

O código foi escrito num ambiente em nuvem sem Docker e sem acesso ao Maven Central, onde o backend nunca pôde ser compilado nem testado. Em 04/12/2026 a verificação foi feita num computador com Windows 11, JDK 21, Node.js 24 e Docker Desktop (Docker Engine 29.10.1); o passo a passo está em [`configuracao-do-ambiente.md`](configuracao-do-ambiente.md). Situação atual:

| Verificação | Resultado | Onde |
|---|---|---|
| **Frontend** — `npm ci`, `npm test`, `npm run build` | ✅ 7 de 7 testes; build sem erros | Computador da verificação |
| **Frontend** — `npm audit` | ⚠️ Restam 5 alertas (2 moderados, 1 alto, 2 críticos), em `react-router`/`react-router-dom` e no `vitest` e suas dependências (`@vitest/mocker`, `tinypool`). Só se resolvem com versão principal nova (react-router 7 e vitest 5); não aplicado. | Ambiente em nuvem (não refeito) |
| **Backend** — `mvnw.cmd test` | ✅ 32 de 32 testes (3 unitários e 29 de integração com MySQL 8.4 via Testcontainers); `BUILD SUCCESS` | Computador da verificação, pelo `executar-projeto.bat` |
| **Migrações Flyway** contra um MySQL real | ✅ `V1` e `V2` aplicadas (MySQL 8.4.13) e esquema validado pelo Hibernate | Docker Compose |
| **Sistema completo** (Docker Compose) | ✅ Banco, API e tela no ar | Docker Compose |
| **Roteiro de demonstração** pela API | ✅ 41 de 41 verificações automáticas | Script contra a API em execução |
| **Venda pela tela** | ✅ Prévia de R$ 19,50 e R$ 39,00; pedido de 2 itens (R$ 54,50) pago em PIX e somado no fechamento; pagamento desabilitado com pedido vazio | Navegador, por `http://127.0.0.1:5173`, depois da correção 11 |
| **Catálogo pela tela** (cadastrar, desativar, excluir) | ⏳ Ainda não testado no navegador; essas regras passaram pela API, nos testes e no roteiro | — |

As correções marcadas como "Confirmada" na tabela abaixo foram verificadas nessas execuções; as marcadas como "Por revisão" ainda não.

## Correções feitas na verificação

Branch `fix/verificacao-backend`:

| # | Correção | Motivo | Situação |
|---|---|---|---|
| 1 | Endereço da distribuição do Maven no `maven-wrapper.properties` | Apontava para um arquivo inexistente (404); o `mvnw` falhava antes de compilar, em qualquer máquina. | Confirmada: a compilação passou depois dela |
| 2 | `.gitignore` com o `maven-wrapper.jar` e novo `.gitattributes` | O jar é baixado pelo próprio script e não deve ser versionado; quebras de linha erradas estragam o `mvnw` no Linux/Mac e os `.cmd` no Windows. | — |
| 3 | `react-router-dom` 6.30.6, `vite` 6.4.6 e `vitest` 3.2.7 | Alertas do `npm audit` que tinham correção sem mudar a versão principal (de 7 para 5 alertas). | Testes e build do front passam |
| 4 | `Instant` gravado como `DATETIME` (`hibernate.type.preferred_instant_jdbc_type: TIMESTAMP`) | Precaução para a validação do esquema (`ddl-auto: validate`), porque as colunas são `DATETIME(6)`. Os horários continuam em UTC. | Provavelmente desnecessária: gerando o esquema esperado pelo Hibernate 6.6.33 (sem banco), `Instant` já sai como `datetime(6)` com ou sem o ajuste. Mantida por ser inofensiva; os testes de integração e o sistema passaram com ela |
| 5 | Credencial padrão do banco `acai`/`acai` no `application.yml` | O padrão era `root`/`root`, diferente do banco criado pelos dois arquivos do Docker Compose; a Opção B do README terminava em "Access denied". | Por revisão; a Opção B não foi executada |
| 6 | `frontend/.dockerignore` (`node_modules`, `dist`) | O build da imagem do front copiava a `node_modules` local (do Windows) por cima da instalada na imagem Linux. | Confirmada: a imagem foi montada numa cópia com `node_modules` do Windows e a tela abriu |
| 7 | `backend/src/test/resources/docker-java.properties` com `api.version=1.44` | O Testcontainers 1.20.x usa por padrão a API 1.32 do Docker, recusada pelo Docker Engine 29 (Docker Desktop 4.52 ou mais novo); os testes de integração e o `spring-boot:test-run` falhariam com "Could not find a valid Docker environment". | Confirmada: o Testcontainers funcionou com o Docker Engine 29.10.1 |
| 8 | `executar-projeto.bat` na raiz e `*.bat` no `.gitattributes` | Atalho para o Windows: encontra o JDK 21, confere o Docker, roda os 32 testes (log em `resultado-testes.log`, ignorado pelo git) e sobe o sistema com o Docker Compose. Arquivos `.bat` com quebra de linha do Linux falham no `cmd`. | Confirmada: rodou os 32 testes e subiu o sistema |
| 9 | Comparação do fechamento por forma de pagamento nos testes (`contains` do Hamcrest) | `value(List.of(...))` sobre um filtro do JsonPath recebia `null`, e 2 testes falhavam mesmo com a resposta certa. | Confirmada: 32 de 32 |
| 10 | Um único MySQL para todas as classes de teste de integração | Cada classe ligava um MySQL novo, e a aplicação reaproveitada continuava apontando para o anterior; 25 testes falhavam com `Connection refused`. | Confirmada: 32 de 32 |
| 11 | `frontend/nginx.conf`: `proxy_set_header Host $http_host` | Com `$host`, a porta se perdia: a tela aberta por `127.0.0.1` recebia 403 `Invalid CORS request` no cálculo de preço. | Confirmada no navegador |

## Divergência: PostgreSQL na proposta, MySQL no projeto

A proposta entregue (`Proposta_Projeto_Acai_no_Caixa.docx`, seção 6) especifica **PostgreSQL**, mas o projeto foi implementado com **MySQL 8**, por uma troca pedida durante a implementação (ver [`ajustes-na-proposta.md`](ajustes-na-proposta.md)). O enunciado aceita os dois bancos. Há duas saídas:

1. **Atualizar a proposta para MySQL 8.** Só documento: trocar PostgreSQL por MySQL 8 na proposta (tecnologias e modelo). O código não muda.
2. **Migrar o projeto para PostgreSQL.** Estimativa: **4 a 5 horas, cerca de 15 arquivos, risco baixo.** O código Java usa só JPA/JPQL, sem SQL nativo, então entidades, serviços e controladores não mudam:

| Parte | O que muda | Esforço |
|---|---|---|
| Migrações Flyway (`V1`, `V2`) | `BIGINT AUTO_INCREMENT` → coluna de identidade do PostgreSQL; `DATETIME(6)` → `TIMESTAMPTZ`; remover `ENGINE=InnoDB`. O `V2` já é portável (`UNION ALL`). Como não há banco em produção, as duas são reescritas no lugar. | ~1 h |
| Driver e Flyway (`pom.xml`) | `mysql-connector-j` → `postgresql`; `flyway-mysql` → `flyway-database-postgresql` | ~15 min |
| Configuração (`application.yml`) | URL `jdbc:postgresql`; remover o dialeto do MySQL e o ajuste do `Instant` (o `TIMESTAMPTZ` já corresponde a `Instant`) | ~15 min |
| Testcontainers (`IntegracaoBase`, `AcaiNoCaixaLocal`, `pom.xml`) | `MySQLContainer` → `PostgreSQLContainer` (`postgres:16`); a limpeza entre testes já usa SQL padrão | ~30 min |
| Docker (`compose.yaml`, `backend/docker-compose.yml`, `.env.example`) | Imagem `postgres:16`, variáveis `POSTGRES_*`, healthcheck com `pg_isready`, volume | ~30 min |
| Documentação (`README`, `modelo-logico.md`, DER, `ajustes-na-proposta.md`, este relatório) | Tipos e instruções; gerar de novo `der.svg` e `der.png` | ~1 h |
| Verificação | Rodar de novo os 32 testes e o roteiro de demonstração | ~1 h |

## Decisões tomadas

Registradas, com a seção da proposta correspondente, em [`docs/ajustes-na-proposta.md`](ajustes-na-proposta.md). Destaque:

- **Banco de dados trocado de PostgreSQL (especificado na proposta e no enunciado) para MySQL 8**, a pedido explícito durante a implementação. Todos os artefatos (migrações, driver, Docker, documentação, DER) foram adaptados. Os testes de integração passaram a usar Testcontainers (antes usavam PostgreSQL embutido sem Docker); isso introduz uma dependência de Docker para rodar `mvnw test` que não existia na abordagem anterior.
- Demais decisões de implementação (valores de enum, unicidade de item, arredondamento, intervalo de datas do fechamento, concorrência) estão detalhadas no mesmo documento.

## Pendências

- **Catálogo pela tela** (cadastrar, desativar e excluir): ainda não testado no navegador.
- **`localhost` no computador da verificação**: o endereço IPv6 (`::1`) aceita a conexão e não responde; por `127.0.0.1` o sistema funciona. A causa provável é o repasse de rede do Windows/WSL, e não o projeto.
- **Divergência PostgreSQL × MySQL**: escolher uma das duas saídas acima.
- **Alertas do `npm audit`** que exigem versão principal nova (react-router 7 e vitest 5): não aplicados.
- **Validação Cloudflare**: depende de esclarecimento do professor (ver seção 3 da proposta); não implementada, e isso não bloqueia o restante do escopo, pois o Tema A dispensa autenticação.
- **Login Google e perfis (ADMIN/ATENDENTE)**: extensão futura, descrita no README; não implementada.
