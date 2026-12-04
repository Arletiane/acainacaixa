# Açaí no Caixa

Sistema web de gestão e caixa para uma açaiteria com vendas presenciais (Tema A). O atendente cadastra o catálogo, monta pedidos personalizados no balcão, registra o pagamento e consulta o faturamento por período.

Documentação completa em [`docs/`](docs/): [Guia completo do projeto](docs/guia-completo-do-projeto.md) · [API](docs/api.md) · [Modelo lógico](docs/modelo-logico.md) · [DER](docs/der.svg) · [Ajustes e decisões](docs/ajustes-na-proposta.md) · [Roteiro de demonstração](docs/roteiro-demonstracao.md) · [Requisitos × funcionalidades](docs/requisitos-funcionalidades.md) · [Relatório final](docs/relatorio-final.md)

## Pré-requisitos

- **JDK 21**
- **Node.js 20+** (usado aqui: Node 22)
- **Docker** (para o banco e para a execução integrada; os testes de integração também usam Docker, via Testcontainers)
- Alternativa sem instalar nada além de Docker e JDK: o backend sobe sozinho um MySQL em contêiner para rodar localmente (ver abaixo)

## Versões utilizadas

| Componente | Versão |
|---|---|
| Java | 21 |
| Spring Boot | 3.5.7 |
| Maven | 3.9.9, via Maven Wrapper (`./mvnw`/`mvnw.cmd`, incluído no repositório) |
| springdoc-openapi | 2.8.13 |
| Flyway | gerenciado pelo Spring Boot, com `flyway-mysql` |
| MySQL | 8.4 |
| Testcontainers | 1.20.4 |
| Node.js | 22 (compatível com 20+) |
| React | 18.3.1 |
| TypeScript | 5.8.3 |
| Vite | 6.3.5 |
| Vitest | 3.1.4 |
| react-router-dom | 6.30.1 |

> **Maven Wrapper:** `backend/mvnw`, `backend/mvnw.cmd` e `backend/.mvn/wrapper/maven-wrapper.properties` já estão no repositório (Maven 3.9.9, maven-wrapper 3.3.2), então não é preciso instalar o Maven nem gerar o wrapper — use `./mvnw` (Linux/Mac) ou `mvnw.cmd` (Windows) diretamente, como nos comandos abaixo. No primeiro uso, o script baixa sozinho a distribuição do Maven e o `maven-wrapper.jar` (requer acesso à internet nessa primeira vez; as execuções seguintes usam o cache local).

## Banco de dados

O projeto usa **MySQL 8**. Dinheiro em `NUMERIC(10,2)`/`BigDecimal`; datas em `DATETIME(6)`, gravadas e lidas em UTC (ver [modelo-logico.md](docs/modelo-logico.md)).

### Opção A — Docker Compose (recomendado)

```bash
cp .env.example .env
docker compose up --build
```

- Frontend: http://localhost:5173
- API: http://localhost:8080
- Swagger: http://localhost:8080/swagger-ui.html

### Opção B — Banco em Docker, backend e frontend fora do Docker

```bash
cd backend
docker compose up -d        # sobe só o MySQL, na porta 3306
```

### Opção C — Sem instalar MySQL (avaliação rápida)

O backend sobe sozinho um MySQL 8 em contêiner (Testcontainers) e roda a aplicação:

```bash
cd backend
./mvnw spring-boot:test-run      # Linux/Mac
mvnw.cmd spring-boot:test-run    # Windows
```

Requer Docker em execução. Os dados são descartados ao encerrar.

## Executar o backend

```bash
cd backend
./mvnw spring-boot:run      # Linux/Mac, com o MySQL já em execução (Opção A ou B)
mvnw.cmd spring-boot:run    # Windows
```

Variáveis de ambiente (ver [`.env.example`](.env.example)): `DB_URL`, `DB_USER`, `DB_PASSWORD`. Padrão: `jdbc:mysql://localhost:3306/acai_no_caixa`, usuário/senha `acai`/`acai` (Docker Compose) — ajuste conforme seu MySQL local.

O Flyway roda automaticamente ao iniciar e cria o esquema (`V1__esquema.sql`) e os dados de demonstração (`V2__dados_iniciais.sql`).

## Executar o frontend

```bash
cd frontend
npm install
npm run dev
```

Acesse http://localhost:5173. O Vite encaminha `/api` para `http://localhost:8080` (ajustável em `vite.config.ts`).

## Executar os testes

No Windows, o atalho `executar-projeto.bat` (na raiz) faz tudo em sequência: encontra o JDK 21, confere se o Docker está rodando, roda os testes do backend (saída também em `resultado-testes.log`) e, se passarem, sobe o sistema com o Docker Compose.

### Backend

Requer Docker em execução (Testcontainers sobe um MySQL 8 real para os testes).

```bash
cd backend
./mvnw test       # Linux/Mac
mvnw.cmd test     # Windows
```

Cobre os 10 cenários da proposta (catálogo, cálculo, preços congelados, pagamento, concorrência, fechamento de caixa) — ver [`docs/requisitos-funcionalidades.md`](docs/requisitos-funcionalidades.md) para o mapeamento completo.

### Frontend

```bash
cd frontend
npm run build    # tsc --noEmit && vite build
npm test         # Vitest
```

## Endereços locais

| Serviço | Endereço |
|---|---|
| Frontend | http://localhost:5173 |
| API | http://localhost:8080/api |
| Swagger UI | http://localhost:8080/swagger-ui.html |
| OpenAPI JSON | http://localhost:8080/v3/api-docs |
| MySQL | localhost:3306 (`acai_no_caixa` / usuário `acai`) |

## Estrutura do repositório

```
acainacaixa/
├── backend/     Spring Boot (Java 21) — API REST, migrações Flyway, testes
├── frontend/    React + TypeScript + Vite — Catálogo, Balcão, Fechamento
├── docs/        DER, modelo lógico, API, decisões, roteiro, relatório
├── compose.yaml execução local integrada (banco + backend + frontend)
└── .env.example variáveis de ambiente
```

## Escopo e segurança (extensão futura)

Delivery, controle de estoque e integração com operadoras de pagamento ficam fora do escopo (versões futuras). O Tema A dispensa autenticação e perfis de acesso, dispensa adotada nesta versão.

Como extensão futura: login Google (OAuth2) na entrada do sistema, validação Cloudflare Turnstile nesse login, e dois perfis — `ADMIN` (catálogo e fechamento) e `ATENDENTE` (balcão), implementados com Spring Security. A exigência isolada da validação Cloudflare depende de esclarecimento do professor (ver pendência P1 em [`docs/ajustes-na-proposta.md`](docs/ajustes-na-proposta.md)).
