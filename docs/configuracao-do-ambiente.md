# Configuração do ambiente — registro de passos

Registro de tudo o que foi feito para preparar este computador para compilar, testar e executar o Açaí no Caixa. Cada passo traz o que foi feito, o comando usado, o motivo e o resultado. As entradas mais novas ficam no fim. Data: 04/12/2026, horário de Brasília.

## Computador

| Item | Valor |
|---|---|
| Sistema | Windows 11 Home Single Language (versão 10.0.26200) |
| Máquina | Lenovo 83NS, Intel Core i7-13620H (16 threads) |
| Pasta principal do projeto | `Desktop\acainacaixa` (clone do GitHub, ramo `fix/verificacao-backend`) |
| Cópia antiga | `Desktop\ACAI NA CAIXA` (arquivos do `programa.zip`; este registro começou lá) |

## Situação atual das ferramentas

| Ferramenta | Versão | Situação |
|---|---|---|
| JDK 21 (Eclipse Temurin) | 21.0.13 | ✅ Usado pelo Maven, via variável `JAVA_HOME` |
| Java do `PATH` (Oracle) | 27.0.1.1 | ⚠️ Não é usado pelo projeto: o `mvnw.cmd` usa o `JAVA_HOME` |
| Node.js / npm | 24.21.0 / 11.19.0 | ✅ |
| Maven (pelo Maven Wrapper) | 3.9.9 | ✅ Baixado automaticamente para `%USERPROFILE%\.m2` |
| WSL (Subsistema do Windows para Linux) | 3.0.5, kernel 6.18.58.1-1 | ✅ Instalado |
| Plataforma de Máquina Virtual (recurso do Windows) | — | ✅ Ativa depois do reinício |
| Docker Desktop / Docker Engine | 4.101.0 / 29.10.1 | ✅ Motor em execução (distribuição `docker-desktop`, WSL 2) |

## Por que foi preciso instalar o WSL e o Docker

- **O projeto usa MySQL 8**, e o MySQL roda em contêineres Docker em dois momentos:
  1. **Testes de integração** (29 dos 32 testes): a biblioteca Testcontainers cria um MySQL temporário num contêiner, roda os testes contra ele e o apaga no fim.
  2. **Execução do sistema**: o `compose.yaml` sobe três contêineres, o banco (MySQL), a API (backend) e a tela (frontend, servida pelo nginx).
- **Contêineres Docker são Linux.** Eles usam o núcleo (kernel) do Linux, que o Windows não tem. No Windows, o Docker Desktop roda uma pequena máquina virtual Linux, gerenciada pelo **WSL 2**.
- **O WSL 2 depende da Plataforma de Máquina Virtual**, um recurso do Windows que só passa a funcionar depois de reiniciar o computador.
- **Não foi instalado um Linux completo para uso.** O `wsl -l -v` mostra só a distribuição `docker-desktop`, criada e gerenciada pelo próprio Docker Desktop.
- **De onde veio essa dependência:** a proposta prevê PostgreSQL, e a primeira solução usava um PostgreSQL embutido nos testes, sem Docker. Durante a implementação, o banco foi trocado para MySQL 8 a pedido. Como não há um equivalente embutido maduro para o MySQL 8, os testes passaram a usar o Testcontainers, que precisa de Docker (ver [`ajustes-na-proposta.md`](ajustes-na-proposta.md)). A divergência PostgreSQL × MySQL continua pendente. A migração estimada no [relatório final](relatorio-final.md) (4 a 5 horas) volta ao PostgreSQL, mas mantém o Testcontainers, ou seja, os testes continuariam exigindo Docker.

## Passo a passo

### 1. Tentativa de ativar a Plataforma de Máquina Virtual pelo terminal do Claude

- **Comando:** `Enable-WindowsOptionalFeature -Online -FeatureName VirtualMachinePlatform -NoRestart`
- **Por quê:** o Docker Desktop usa o WSL 2, que depende desse recurso do Windows.
- **Resultado:** ❌ `A operação solicitada requer elevação`. Ativar recursos do Windows exige administrador, e o terminal do Claude não roda como administrador.

### 2. Instalação do WSL (no PowerShell como administrador)

- **Comando:** `wsl --install`. O comando do passo 1 também foi digitado nesse terminal, mas foi cancelado com Ctrl+C e substituído por este.
- **Por quê:** o `wsl --install` instala o WSL e ativa a Plataforma de Máquina Virtual de uma vez.
- **Resultado:** ✅ WSL 3.0.5 instalado. A ativação da Plataforma de Máquina Virtual ficou à espera de um reinício (ver passo 6). Nenhuma distribuição Linux (como Ubuntu) ficou instalada, e ela não é necessária para o projeto.

### 3. Verificação das ferramentas de desenvolvimento

- **Comandos:** `echo %JAVA_HOME%`, `java -version`, `node --version`, `npm --version`, `docker --version`
- **Por quê:** o backend exige o JDK 21, o frontend exige o Node.js 20 ou mais novo, e os testes de integração exigem o Docker.
- **Resultado:**
  - ✅ `JAVA_HOME` aponta para o JDK 21 (`C:\Program Files\Eclipse Adoptium\jdk-21.0.13.10002-hotspot`). Também há um Java 27 no `PATH`, mas ele não atrapalha, porque o `mvnw.cmd` usa o `JAVA_HOME`.
  - ✅ Node.js 24.21.0 e npm 11.19.0.
  - ✅ Docker Desktop já instalado (Docker 29.10.1).

### 4. Frontend: dependências, testes e build (feito enquanto o WSL instalava)

- **Pasta:** `frontend`
- **Comandos:** `npm ci --no-audit --no-fund`, depois `npm test`, depois `npm run build`
- **Por quê:** confirmar neste computador o que antes só tinha sido verificado no ambiente em nuvem. Nada disso precisa de Docker.
- **Resultado:** ✅ 144 pacotes instalados; **7 de 7 testes** aprovados (Vitest 3.2.7); build sem erros (Vite 6.4.6, 41 módulos, pasta `frontend\dist`).
- **Observação:** o npm 11 avisou que o script de instalação do pacote `esbuild` não está na lista de scripts aprovados (`allowScripts`). Isso não afetou os testes nem o build.

### 5. Backend: compilação e teste unitário (feito enquanto o WSL instalava)

- **Pasta:** `backend`
- **Comando:** `mvnw.cmd -B -ntp test "-Dtest=CalculadoraPrecoTest"`
- **Por quê:** compilar todo o código e rodar o único teste que não precisa de Docker (o cálculo de preços).
- **Resultado:** ✅ 36 classes do sistema e 6 de teste compiladas, sem erros; **3 de 3 testes** aprovados; `BUILD SUCCESS` em 3min20s (às 04:21). Esse tempo inclui o primeiro download do Maven 3.9.9 e das dependências, que agora ficam guardados em `%USERPROFILE%\.m2`.

### 6. Problema: o Docker Desktop abria, mas o motor não ligava

- **Sintoma:** o comando `docker version` ficava travado, sem resposta.
- **Diagnóstico:**
  - O log do Docker (`%LOCALAPPDATA%\Docker\log\host\com.docker.backend.exe.log`) dizia `Virtual Machine Platform not enabled` e `No virtualization available`.
  - O Windows tinha um **reinício pendente** (chave `RebootPending` no registro) desde o `wsl --install`. O último boot tinha sido às 00:26, antes da instalação.
  - A virtualização na BIOS estava ligada. Prova: o hipervisor do Windows já estava em execução, o que só acontece com a virtualização ativa. Por isso não foi preciso mexer na BIOS.
- **Solução:** reiniciar o computador pelo menu **Iniciar → Energia → Reiniciar**. Não usar "Desligar", porque a inicialização rápida do Windows pode pular a conclusão de instalações pendentes.

### 7. Reinício e primeira inicialização do Docker

- **04:32:** computador reiniciado; o reinício pendente foi concluído.
- **04:34:** Docker Desktop aberto pelo Claude: `Start-Process "C:\Program Files\Docker\Docker\Docker Desktop.exe"`
- **Verificação:** `docker version`, `docker info`, `wsl -l -v`
- **Resultado:** ✅ Docker Engine 29.10.1 respondendo (API 1.57; aceita clientes a partir da API 1.40). São 16 CPUs e 7,6 GB de memória disponíveis para os contêineres. A distribuição `docker-desktop` está rodando no WSL 2.
- **Observação:** o Testcontainers 1.20.4 usaria por padrão a API 1.32, que este Docker recusa. O arquivo `backend/src/test/resources/docker-java.properties` força a API 1.44 para evitar esse erro; o passo 8 confirma se funcionou.

### 8. Testes do backend com o Docker, pasta `ACAI NA CAIXA` — ❌ falharam

- **Comando:** `mvnw.cmd -B -ntp test` na pasta `backend` (04:43 a 04:57). Na mesma pasta, o `executar-projeto.bat` foi aberto manualmente às 04:41 e chegou ao mesmo resultado.
- **Por quê:** era a principal verificação que faltava. Os 29 testes de integração nunca tinham sido executados contra um MySQL real.
- **Resultado:** 32 testes, **2 falhas e 25 erros** (`BUILD FAILURE`). Os 3 testes unitários passaram.
- **Causa dos 25 erros** (`Communications link failure / Connection refused`): com `@Testcontainers`/`@Container` na classe-base, cada classe de teste ligava um MySQL novo, em outra porta, e desligava o anterior. O Spring reaproveitava a mesma aplicação, que continuava apontando para o banco já desligado.
- **Causa das 2 falhas** (fechamento de caixa): o teste comparava o resultado de um filtro do JsonPath com `value(List.of(...))`, que recebe `null` mesmo com a resposta certa.
- **Solução:** as duas já estavam corrigidas no repositório do GitHub (commits `c02718d` e `904f111`).

### 9. Sistema completo com Docker Compose, pasta `ACAI NA CAIXA` — ✅

- **Comandos:** cópia de `.env.example` para `.env` e `docker compose up --build -d`
- **Por quê:** montar as imagens e subir o banco, a API e a tela. A opção `-d` deixa os contêineres rodando em segundo plano.
- **Resultado:** terminou em 9min43s, com o primeiro download das imagens e dependências. Os contêineres `mysql` (saudável), `backend` e `frontend` ficaram no ar às 04:52. O Flyway aplicou `V1__esquema.sql` e `V2__dados_iniciais.sql` num MySQL 8.4.13, o Hibernate validou o esquema e a API iniciou em 10,6 s.

### 10. Testes no clone do repositório — ✅ 32 de 32

- **Pasta:** `Desktop\acainacaixa`, ramo `fix/verificacao-backend` (commit `c02718d`)
- **Comando:** `executar-projeto.bat`, aberto manualmente às 04:55
- **Resultado:** **32 testes, 0 falhas, 0 erros**, `BUILD SUCCESS` em 52,6 s. Em seguida o script iniciou `docker compose up --build` (04:56), que às 05:03 ainda montava as imagens.

### 11. `spring-boot:test-run` no clone — ❌ porta 8080 ocupada

- **Comando:** `mvnw.cmd spring-boot:test-run` na pasta `acainacaixa\backend`, rodado manualmente (terminou às 04:56)
- **Erro:** `Web server failed to start. Port 8080 was already in use.`
- **Causa:** o contêiner `acai-no-caixa-backend-1`, do passo 9, já publicava a porta 8080. Não é defeito no código: eram duas cópias do backend disputando a mesma porta.
- **Solução:** usar um modo de cada vez. Com o Docker Compose no ar, o sistema já está rodando e o `test-run` é desnecessário. Para usar o `test-run`, encerrar antes o Compose com `docker compose down` (os dados do banco são mantidos).

### 12. Roteiro de demonstração pela API — ✅ 41 de 41 verificações

- **Como:** script automatizado (temporário, fora do projeto) que segue o [roteiro](roteiro-demonstracao.md), contra os contêineres do passo 9, por `http://127.0.0.1:8080` (por volta das 05:00).
- **Resultado:** cálculo (R$ 19,50 e R$ 39,00), preços congelados, pagamento repetido recusado (409), pedido vazio (422), fechamento por forma de pagamento, exclusão bloqueada e erros 400 e 404: tudo como o esperado.
- **Atenção:** ficaram no banco local as vendas de teste (PIX R$ 54,50, dinheiro R$ 20,00 e cartão R$ 17,00) e um pedido aberto. A Granola voltou a R$ 1,50, ativa.

### 13. Acesso à tela pelo navegador — ❌ dois problemas

- **`http://localhost:5173` não termina de carregar.** O `localhost` usa primeiro o IPv6 (`::1`). A conexão abre, atendida por um processo `dllhost.exe` do Windows (provavelmente o repasse de rede do WSL), mas a resposta não chega. Por `127.0.0.1` (IPv4) e por dentro do Docker, o sistema responde.
- **`http://127.0.0.1:5173` carrega, mas o cálculo de preço recebe 403 `Invalid CORS request`**, o mesmo que barraria as gravações. O `frontend/nginx.conf` repassa o endereço sem a porta (`Host $host`), e o backend trata a própria tela como um site de fora.
- **Correção testada** num contêiner nginx temporário, já removido: `proxy_set_header Host $http_host;`. A própria tela passou (200) e um site de fora continuou barrado (403). Aplicada ao projeto no passo 14.

### 14. Correção da tela aplicada no clone — ✅

- **Arquivo:** `frontend/nginx.conf`: `proxy_set_header Host $host;` passou a ser `proxy_set_header Host $http_host;`
- **Comando:** `docker compose up -d --build --no-deps frontend`, que reconstrói só a tela (12 s). Antes disso, às 05:03, o `docker compose up --build` aberto pelo `executar-projeto.bat` já tinha recriado o backend e a tela a partir do clone.
- **Resultado:** o cálculo de preço responde 200 por `127.0.0.1` e por `localhost` (testado com IPv4), e um site de fora continua barrado (403). O `localhost` por IPv6 (`::1`) continua sem resposta.

### 15. Venda pela tela no navegador — ✅

- **Como:** navegador embutido do Claude, em `http://127.0.0.1:5173`, depois da correção do passo 14 (05:08 a 05:09).
- **Balcão:** prévia de R$ 19,50 por unidade e R$ 39,00 para 2 unidades; botão **Confirmar pagamento** desabilitado com o pedido vazio; pedido nº 7, com 2 itens (R$ 54,50), pago em PIX depois da caixa de confirmação.
- **Venda manual:** na mesma janela, outra venda (nº 6, R$ 33,00 em dinheiro) foi feita manualmente e também foi aceita.
- **Fechamento:** R$ 179,00 em 5 pedidos pagos: dinheiro R$ 53,00 (2), PIX R$ 109,00 (2) e cartão R$ 17,00 (1). O pedido aberto não entrou.
- **Catálogo:** a tela carrega, sem erros no console. Cadastro, desativação e exclusão pela tela ainda não foram testados.

### 16. Documento Word consolidado — ✅

- **Como:** o texto dos arquivos de `docs/` foi consolidado e gerado com a biblioteca Node `docx`, os diagramas com `mermaid-cli`, e o Microsoft Word atualizou o sumário e exportou o PDF. As bibliotecas foram instaladas numa pasta temporária, fora do projeto.
- **Resultado:** `entrega\Acai-no-Caixa-Documentacao-Completa.docx` e o PDF correspondente.

### 17. Catálogo pela tela — ✅

- **Como:** navegador embutido do Claude, aba **Adicionais**, com um adicional de teste.
- **Resultado:** cadastrar, editar o preço, desativar e excluir funcionaram. O adicional de teste foi removido. As abas Bases, Tamanhos e Preços não foram exercitadas dessa forma.

### 18. Teste automatizado de ponta a ponta — ✅ 8 de 8

- **Pasta:** `e2e` (Node.js e `puppeteer-core`, usando o Edge ou o Chrome já instalado)
- **Comandos:** com o sistema no ar (`docker compose up -d`), `npm install` e `npm test` na pasta `e2e`
- **Cobre:** venda de dois itens no Balcão (R$ 54,50) em PIX, fechamento do dia, cadastro, desativação e exclusão de um adicional, e quatro chamadas pelo Swagger (cardápio 200, pedido 200, pagamento repetido 409, fechamento 200).
- **Prints:** pasta `e2e\prints` (não versionada, refeita a cada execução).
- **Problemas na primeira execução:** três chamadas do Swagger falharam porque a página mostra um grupo por vez (Catálogo, Pedidos, Caixa); o teste passou a abrir o grupo certo.
- **Atenção:** cada execução grava uma venda paga de R$ 54,50 no banco local, inclusive a execução que falhou.

### 19. Banner do Balcão com texto duplicado — ✅ corrigido

- **Sintoma:** os prints do teste mostraram "Monte do seu jeito!" duas vezes: o texto da tela ficava por cima da nova imagem do banner, que já traz o texto.
- **Correção:** removido o texto sobreposto em `Balcao.tsx` (virou o texto alternativo da imagem) e simplificado o estilo em `prototipo.css`, para a imagem aparecer inteira.
- **Comandos:** `npm run build`, `docker compose up -d --build --no-deps frontend` e `npm test` na pasta `e2e` (8 de 8).

## Problemas encontrados e soluções

| Problema | Causa | Solução |
|---|---|---|
| `A operação solicitada requer elevação` | Ativar recursos do Windows exige administrador | Rodar o comando no PowerShell aberto como administrador |
| `docker version` travado; log com `Virtual Machine Platform not enabled` | Reinício pendente depois do `wsl --install` | Reiniciar pelo menu Iniciar → Energia → Reiniciar |
| 25 testes com `Connection refused` | Um MySQL novo por classe de teste, com a aplicação reaproveitada apontando para o antigo | Um único contêiner para todas as classes (commit `c02718d`) |
| 2 testes do fechamento com `but was:<null>` | Comparação inadequada do filtro do JsonPath | Comparar com `contains` do Hamcrest (commit `904f111`) |
| `Port 8080 was already in use` | Docker Compose já no ar | Rodar um modo por vez (`docker compose down` antes do `test-run`) |
| `localhost` não carrega no navegador | O IPv6 (`::1`) aceita a conexão e não responde | Usar `127.0.0.1` |
| 403 `Invalid CORS request` na tela aberta por `127.0.0.1` | O `nginx.conf` repassava o endereço sem a porta | `proxy_set_header Host $http_host;` (passo 14) |

## Como configurar outro computador do zero

1. Abrir o PowerShell **como administrador** e rodar `wsl --install`. Depois, **reiniciar** o computador.
2. Instalar o Docker Desktop, abri-lo e esperar aparecer **Engine running**.
3. Instalar o JDK 21 e apontar a variável `JAVA_HOME` para ele.
4. Instalar o Node.js 20 ou mais novo.
5. Clonar o repositório do GitHub (a versão mais nova) e, na pasta dele, rodar o `executar-projeto.bat`, que roda os testes e sobe o sistema. Também dá para seguir os comandos do `README.md`.
6. Não rodar o `spring-boot:test-run` com o Docker Compose no ar, porque os dois usam a porta 8080.
7. Abrir a tela em `http://localhost:5173`. Se ela não carregar, usar `http://127.0.0.1:5173`.
