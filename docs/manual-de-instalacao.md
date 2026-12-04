# Manual de instalação do zero

Este manual leva um computador com Windows 10 ou 11, sem nada instalado, até o Açaí no Caixa funcionando. Todos os comandos são para o PowerShell. O histórico de como o primeiro computador foi preparado está em [`configuracao-do-ambiente.md`](configuracao-do-ambiente.md).

## 1. O que instalar

| Programa | Para que serve |
|---|---|
| Git | Obrigatório. Baixa o projeto |
| WSL 2 e Docker Desktop | Obrigatórios. Rodam o banco, a API e a tela |
| JDK 21 | Só para testar ou programar o backend |
| Node.js 20 ou mais novo | Só para testar ou programar a tela e o teste de ponta a ponta |

São necessários acesso de administrador e internet. A primeira execução baixa imagens e dependências e pode levar cerca de 10 minutos.

## 2. Instalar o WSL 2

Abra o PowerShell como administrador e execute:

```powershell
wsl --install
```

Depois, reinicie pelo menu Iniciar, Energia, Reiniciar. Não use "Desligar", porque a inicialização rápida do Windows pode não concluir a instalação.

## 3. Instalar os programas

Os comandos abaixo usam o `winget`, que acompanha o Windows. Eles não foram executados no computador de referência; se algum falhar, use o instalador do site oficial do programa.

```powershell
winget install --id Git.Git -e
```

```powershell
winget install --id Docker.DockerDesktop -e
```

Os dois seguintes são opcionais (ver a tabela da seção 1):

```powershell
winget install --id EclipseAdoptium.Temurin.21.JDK -e
```

```powershell
winget install --id OpenJS.NodeJS.LTS -e
```

Feche e abra o PowerShell. Abra o Docker Desktop e espere aparecer "Engine running".

## 4. Configurar o JAVA_HOME (só com o JDK)

Troque o caminho pela pasta em que o JDK 21 foi instalado:

```powershell
[Environment]::SetEnvironmentVariable('JAVA_HOME', 'C:\Program Files\Eclipse Adoptium\PASTA-DO-JDK-21', 'User')
```

Feche e abra o PowerShell.

## 5. Conferir a instalação

```powershell
git --version
```

```powershell
docker version
```

```powershell
& "$env:JAVA_HOME\bin\java.exe" -version
```

```powershell
node --version
```

O `docker version` precisa mostrar as seções `Client` e `Server`.

## 6. Baixar o projeto

```powershell
git clone --branch fix/verificacao-backend https://github.com/Arletiane/acainacaixa.git
```

```powershell
cd acainacaixa
```

O download traz somente o que já foi enviado ao GitHub. Alterações feitas em outro computador e ainda não enviadas não aparecem.

## 7. Subir o sistema

```powershell
Copy-Item .env.example .env
```

```powershell
docker compose up --build -d
```

Confira se os três serviços (`mysql`, `backend` e `frontend`) estão no ar:

```powershell
docker compose ps
```

O banco é criado e preenchido com os dados de demonstração automaticamente. Não é preciso instalar o MySQL.

## 8. Acessar

| Serviço | Endereço |
|---|---|
| Tela | `http://127.0.0.1:5173` |
| API | `http://127.0.0.1:8080/api/cardapio` |
| Swagger | `http://127.0.0.1:8080/swagger-ui.html` |

`localhost` também costuma funcionar. No computador de referência ele não respondeu, por isso o manual usa `127.0.0.1`. No Swagger, escolha o grupo (Catálogo, Pedidos ou Caixa) na lista do topo da página.

Para validar: abra o Balcão, escolha Açaí 500 ml com Banana e Granola, quantidade 2. O subtotal esperado, com os preços iniciais, é R$ 39,00.

## 9. Uso diário

Ligar (com o Docker Desktop aberto):

```powershell
docker compose up -d
```

Desligar, mantendo os dados:

```powershell
docker compose down
```

Ver o registro de erros da API:

```powershell
docker compose logs backend --tail 100
```

Atualizar o projeto e reconstruir:

```powershell
git pull
```

```powershell
docker compose up --build -d
```

O comando `docker compose down -v` apaga o banco de dados, inclusive todas as vendas. Use somente para recomeçar do zero.

## 10. Testes (opcional)

Testes do backend, com JDK 21 e Docker em execução:

```powershell
cd backend
```

```powershell
.\mvnw.cmd test
```

```powershell
cd ..
```

Testes da tela, com Node.js:

```powershell
cd frontend
```

```powershell
npm ci
```

```powershell
npm test
```

```powershell
cd ..
```

Teste de ponta a ponta, com o sistema no ar, Node.js e Edge ou Chrome (disponível quando a pasta `e2e` estiver no repositório):

```powershell
cd e2e
```

```powershell
npm install
```

```powershell
npm test
```

Esse teste grava uma venda de R$ 54,50 no banco a cada execução.

O atalho `executar-projeto.bat`, na raiz, roda os testes do backend e sobe o sistema.

## 11. Problemas comuns

| Problema | Solução |
|---|---|
| `A operação solicitada requer elevação` | Abrir o PowerShell como administrador |
| `docker version` trava ou o motor não liga | Reiniciar o computador e abrir o Docker Desktop. Se persistir, conferir se a virtualização está ativa na BIOS |
| Porta 3306, 8080 ou 5173 ocupada | Encerrar o programa que usa a porta. Para a 3306, também é possível mudar `MYSQL_PORTA` no `.env` |
| `localhost` não carrega | Usar `127.0.0.1` |
| `Port 8080 was already in use` ao usar `spring-boot:test-run` | Executar antes `docker compose down` |
| `mvnw.cmd` não encontra o Java | Conferir o `JAVA_HOME` (seção 4) |

## Linux e macOS

Com Docker e Git instalados, os passos 6 e 7 são os mesmos, trocando `Copy-Item` por `cp`. Nos testes do backend, use `./mvnw test`. Esses sistemas não foram verificados.
