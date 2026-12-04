@echo off
setlocal EnableExtensions
title Acai no Caixa - testes e execucao
rem Trabalha sempre na pasta deste arquivo (vale mesmo "como administrador" ou de outro terminal).
cd /d "%~dp0"

echo ===============================================
echo  Acai no Caixa - verificacao e execucao local
echo ===============================================
echo.

if not exist "backend\mvnw.cmd" goto erro_pasta

rem --------------------------------------------------------------------
echo [1/4] Procurando o JDK 21...
set "JDK21="

rem a) JAVA_HOME ja definido
if defined JAVA_HOME call :testar_jdk "%JAVA_HOME%"
if defined JDK21 goto java_ok

rem b) Java que esta no PATH
set "CANDIDATO="
for /f "tokens=1,* delims==" %%a in ('java -XshowSettings:properties -version 2^>^&1 ^| findstr /C:"java.home ="') do set "CANDIDATO=%%b"
if defined CANDIDATO call :testar_jdk "%CANDIDATO:~1%"
if defined JDK21 goto java_ok

rem c) JDKs baixados pelo IntelliJ
if exist "%USERPROFILE%\.jdks\" for /d %%d in ("%USERPROFILE%\.jdks\*") do if not defined JDK21 call :testar_jdk "%%~fd"
if defined JDK21 goto java_ok

rem d) Pastas comuns de instalacao
for /d %%d in ("%ProgramFiles%\Eclipse Adoptium\*" "%ProgramFiles%\Java\*" "%ProgramFiles%\Microsoft\*" "%ProgramFiles%\Amazon Corretto\*" "%ProgramFiles%\Zulu\*") do if not defined JDK21 call :testar_jdk "%%~fd"
if defined JDK21 goto java_ok
goto erro_java

:java_ok
set "JAVA_HOME=%JDK21%"
echo       Usando JAVA_HOME=%JAVA_HOME%
echo.

rem --------------------------------------------------------------------
echo [2/4] Verificando o Docker...
docker info >nul 2>&1
if errorlevel 1 goto erro_docker
echo       Docker em execucao.
echo.

rem --------------------------------------------------------------------
echo [3/4] Rodando os testes do backend (32 testes)...
echo       Na primeira vez baixa o Maven, as dependencias e a imagem do MySQL;
echo       pode levar varios minutos. A saida tambem fica em resultado-testes.log.
echo.
pushd backend
powershell -NoProfile -Command "cmd /c 'mvnw.cmd -B test 2>&1' | Tee-Object -FilePath '..\resultado-testes.log'; exit $LASTEXITCODE"
set "CODIGO=%ERRORLEVEL%"
popd
if not "%CODIGO%"=="0" goto erro_testes
echo.
echo       Testes do backend: OK.
echo.

rem --------------------------------------------------------------------
echo [4/4] Subindo o sistema completo (MySQL + backend + frontend)...
if not exist ".env" copy ".env.example" ".env" >nul
echo        Frontend: http://localhost:5173
echo        API:      http://localhost:8080/api
echo        Swagger:  http://localhost:8080/swagger-ui.html
echo        (Ctrl+C nesta janela encerra tudo)
echo.
docker compose up --build
goto fim

rem ====================================================================
:erro_pasta
echo Erro: coloque este arquivo na raiz do projeto "ACAI NA CAIXA"
echo (a mesma pasta que contem "backend", "frontend" e "compose.yaml").
goto falhou

:erro_java
echo Nao encontrei um JDK 21 neste computador.
echo Procurei no JAVA_HOME, no PATH, em %USERPROFILE%\.jdks e nas pastas
echo de instalacao mais comuns. O backend precisa do JDK 21 (nao basta o JRE).
echo Instale um JDK 21 (por exemplo, Eclipse Temurin 21) ou defina o JAVA_HOME
echo apontando para ele, e rode este arquivo de novo.
goto falhou

:erro_docker
echo O Docker nao respondeu. Abra o Docker Desktop, espere aparecer
echo "Engine running" e rode este arquivo de novo.
echo (Os testes do backend usam o Docker para subir um MySQL de teste.)
goto falhou

:erro_testes
echo.
echo ================================================================
echo  Os testes do backend FALHARAM (codigo %CODIGO%).
echo  Log completo: resultado-testes.log
echo  Relatorios:   backend\target\surefire-reports
echo ================================================================
goto falhou

:falhou
echo.
pause
exit /b 1

:fim
endlocal
exit /b 0

rem ====================================================================
rem Define JDK21 se a pasta %1 tiver um JDK (java + javac) da versao 21.
:testar_jdk
if not exist "%~1\bin\java.exe" exit /b 1
if not exist "%~1\bin\javac.exe" exit /b 1
"%~1\bin\java.exe" -XshowSettings:properties -version 2>&1 | findstr /C:"java.specification.version = 21" >nul
if errorlevel 1 exit /b 1
set "JDK21=%~1"
exit /b 0
