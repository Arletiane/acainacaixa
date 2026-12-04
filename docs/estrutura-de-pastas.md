# Estrutura de pastas do projeto

## Raiz: `acainacaixa`

Reúne o sistema inteiro. Arquivos principais:

- [`README.md`](../README.md): como instalar e executar.
- [`compose.yaml`](../compose.yaml): sobe banco, API e tela juntos no Docker.
- `.env.example` e `.env`: variáveis de ambiente (modelo e cópia local).
- [`executar-projeto.bat`](../executar-projeto.bat): roda os testes do backend e sobe o sistema no Windows.
- `.gitignore` e `.gitattributes`: o que o Git ignora e como trata quebras de linha.
- `resultado-testes.log`: saída da última execução pelo `.bat`.
- Os arquivos `.png` soltos são as artes originais do banner e do logo. O `package-lock.json` da raiz não tem uso.

## `backend` — a API (Java 21, Spring Boot)

Guarda os dados e aplica as regras. `pom.xml` lista as dependências, `Dockerfile` monta a imagem, `docker-compose.yml` sobe só o MySQL e `mvnw` roda o Maven sem instalá-lo.

| Pasta | Função |
|---|---|
| `.mvn/wrapper` | Configuração do Maven Wrapper |
| `src/main/java/br/com/acainocaixa` | Código da aplicação |
| `…/config` | CORS, Swagger, relógio e fuso |
| `…/controller` | Recebe as chamadas HTTP |
| `…/service` | Regras de negócio, cálculo de preço, pagamento e fechamento |
| `…/repository` | Consultas e gravações no banco |
| `…/model` | Entidades (Pedido, Base, Tamanho, Adicional etc.) |
| `…/dto` | Formatos de entrada e saída, separados em `caixa`, `catalogo`, `pedido` e `erro` |
| `…/exception` | Transforma erros em respostas padronizadas |
| `src/main/resources` | Configuração da aplicação |
| `src/main/resources/db/migration` | Scripts que criam as tabelas e os dados iniciais |
| `src/test/java` | Testes automatizados; a subpasta `service` testa o cálculo |
| `src/test/resources` | Configuração usada só nos testes |
| `target` | Gerada pela compilação |

## `frontend` — a tela (React, TypeScript, Vite)

`package.json` lista as dependências, `vite.config.ts` e `tsconfig.json` configuram a compilação, e `Dockerfile` com `nginx.conf` publicam a tela.

| Pasta | Função |
|---|---|
| `src` | Código da tela, com o ponto de partida e os estilos |
| `src/paginas` | Balcão, Catálogo e Fechamento |
| `src/components` | Peças reutilizadas: cabeçalho, ícones, alertas, diálogo |
| `src/api` | Comunicação com o backend e tipos dos dados |
| `src/utils` | Formatação de moeda e data, descrição de itens, e seus testes |
| `public/imagens` | Logo, banner e fotos dos produtos |
| `dist` | Gerada pelo `npm run build` |
| `node_modules` | Bibliotecas instaladas pelo npm |

## `docs` — documentação

API, modelo de dados, diagrama (`der.*`), requisitos, decisões, roteiro de demonstração, relatório final, guia completo, registro de configuração do ambiente e este arquivo.

## `e2e` — teste de ponta a ponta

`fluxo.test.mjs` usa a tela e o Swagger como um usuário. `prints` recebe as capturas e `node_modules` as bibliotecas; as duas ficam fora do Git.

## `entrega` — material para o professor

O Word e o PDF consolidados. Um arquivo que começa com `~$` é temporário do Word e indica que o documento está aberto (ou não foi fechado corretamente).

## `.git`

Histórico de versões. Não deve ser editada manualmente.

## O que não precisa ir para a entrega

As pastas `target`, `dist` e `node_modules` podem ser recriadas.
