// Fluxo de ponta a ponta contra o sistema no ar (docker compose up). Grava vendas reais no banco local.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import puppeteer from 'puppeteer-core';

const TELA = process.env.TELA_URL ?? 'http://127.0.0.1:5173';
const API = process.env.API_URL ?? 'http://127.0.0.1:8080';
const NAVEGADOR = process.env.NAVEGADOR ?? [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/google-chrome',
].find((c) => fs.existsSync(c));
const PRINTS = path.join(import.meta.dirname, 'prints');
const hoje = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());

let navegador, page, pedidoId, antes;
let n = 0;

const api = async (rota) => (await fetch(API + rota)).json();
const print = async (nome, inteira = true) =>
  page.screenshot({ path: path.join(PRINTS, `${String(++n).padStart(2, '0')}-${nome}.png`), fullPage: inteira });

const esperarTexto = (seletor, texto) =>
  page.waitForFunction(
    (s, t) => [...document.querySelectorAll(s)].some((e) => e.textContent.replace(/\s+/g, ' ').includes(t)),
    { timeout: 15000 }, seletor, texto,
  );

async function clicar(seletor, texto) {
  await esperarTexto(seletor, texto);
  const alvo = await page.evaluateHandle(
    (s, t) => [...document.querySelectorAll(s)].find((e) => e.textContent.replace(/\s+/g, ' ').includes(t) && !e.disabled),
    seletor, texto,
  );
  assert.ok(alvo.asElement(), `elemento habilitado não encontrado: ${seletor} "${texto}"`);
  await alvo.evaluate((e) => { e.scrollIntoView({ block: 'center' }); e.click(); });
}

async function montarItem(base, volume, adicionais, quantidade, subtotal) {
  await clicar('label.produto', base);
  await clicar('label.tamanho', `${volume} ml`);
  await page.$$eval('.produto--adicional input:checked', (marcados) => marcados.forEach((m) => m.click()));
  for (const nome of adicionais) await clicar('.produto--adicional', nome);
  await page.click('#quantidade-montagem', { count: 3 });
  await page.type('#quantidade-montagem', String(quantidade));
  await esperarTexto('.montagem__valores', subtotal);
}

before(async () => {
  assert.ok(NAVEGADOR, 'Chrome ou Edge não encontrado; defina a variável NAVEGADOR');
  fs.rmSync(PRINTS, { recursive: true, force: true });
  fs.mkdirSync(PRINTS, { recursive: true });
  antes = await api(`/api/caixa/fechamento?data=${hoje}`);
  navegador = await puppeteer.launch({ executablePath: NAVEGADOR });
  page = await navegador.newPage();
  await page.setViewport({ width: 1440, height: 900 });
});
after(() => navegador?.close());

test('Balcão: dois itens personalizados com preço do servidor', async () => {
  await page.goto(`${TELA}/balcao`, { waitUntil: 'networkidle0' });
  await esperarTexto('.status', 'API conectada');
  await print('balcao-inicial');

  await montarItem('Açaí', 500, ['Banana', 'Granola'], 2, 'R$ 39,00');
  await print('balcao-previa-item-1');
  await clicar('button', 'Incluir no pedido');
  await esperarTexto('.total', 'R$ 39,00');

  await montarItem('Cupuaçu', 300, ['Leite condensado'], 1, 'R$ 15,50');
  await clicar('button', 'Incluir no pedido');
  await esperarTexto('.total', 'R$ 54,50');
  pedidoId = Number((await page.$eval('.pedido__numero', (e) => e.textContent)).match(/\d+/)[0]);
  await print('balcao-pedido-com-2-itens');
});

test('Balcão: pagamento em PIX com confirmação', async () => {
  await clicar('.pagamento__opcao', 'PIX');
  await clicar('button', 'Finalizar pedido');
  await esperarTexto('[role=dialog]', 'Confirmar recebimento?');
  await print('balcao-confirmar-recebimento', false);
  await clicar('[role=dialog] button', 'Confirmar pagamento');
  await page.waitForFunction(() => !document.querySelector('[role=dialog]'));
  await esperarTexto('.linha-pago', `Nº ${pedidoId} `);
  await print('balcao-venda-concluida');

  const pedido = await api(`/api/pedidos/${pedidoId}`);
  assert.equal(pedido.status, 'PAGO');
  assert.equal(pedido.formaPagamento, 'PIX');
  assert.equal(Number(pedido.valorTotal), 54.5);
});

test('Fechamento: a venda entra no total do dia', async () => {
  await page.goto(`${TELA}/fechamento`, { waitUntil: 'networkidle0' });
  await esperarTexto('tbody td', String(pedidoId));
  await print('fechamento-do-dia');
  const depois = await api(`/api/caixa/fechamento?data=${hoje}`);
  assert.equal(Math.round((depois.totalArrecadado - antes.totalArrecadado) * 100), 5450);
  assert.equal(depois.quantidadePedidosPagos, antes.quantidadePedidosPagos + 1);
});

test('Catálogo: cadastrar, desativar e excluir um adicional', async () => {
  const nome = `Teste E2E ${Date.now()}`;
  const linha = async (acao) => {
    await page.waitForFunction((t) => [...document.querySelectorAll('tbody tr')].some((r) => r.textContent.includes(t)), {}, nome);
    await page.evaluate((t, a) => {
      const r = [...document.querySelectorAll('tbody tr')].find((x) => x.textContent.includes(t));
      [...r.querySelectorAll('button')].find((b) => b.textContent.trim() === a).click();
    }, nome, acao);
  };
  await page.goto(`${TELA}/catalogo`, { waitUntil: 'networkidle0' });
  await clicar('[role=tab]', 'Adicionais');
  await page.waitForSelector('form input[inputmode=decimal]');
  const campos = await page.$$('form input:not([type=checkbox])');
  await campos[0].type(nome);
  await campos[1].type('1,23');
  await clicar('button', 'Cadastrar adicional');
  await esperarTexto('tbody tr', nome);
  await print('catalogo-adicional-cadastrado');
  await linha('Desativar');
  await esperarTexto('tbody tr', 'Inativo');
  await print('catalogo-adicional-desativado');
  await linha('Excluir');
  await clicar('[role=dialog] button', 'Excluir');
  await page.waitForFunction((t) => ![...document.querySelectorAll('tbody tr')].some((r) => r.textContent.includes(t)), {}, nome);
});

async function swagger({ grupo = 'Pedidos', metodo, rota, parametros = {}, corpo, status, nome }) {
  // recarrega a cada chamada para o print mostrar só uma operação aberta
  await page.goto('about:blank');
  await page.goto(`${API}/swagger-ui/index.html?urls.primaryName=${grupo}`, { waitUntil: 'networkidle0' });
  await page.waitForSelector('.opblock-summary-path');
  const bloco = await page.evaluateHandle((m, r) =>
    [...document.querySelectorAll(`.opblock-${m}`)].find((b) => b.querySelector('.opblock-summary-path')?.dataset.path === r), metodo, rota);
  assert.ok(bloco.asElement(), `operação não encontrada no Swagger: ${metodo} ${rota}`);
  const el = bloco.asElement();
  await (await el.$('.opblock-summary-control')).click();
  await (await el.waitForSelector('.try-out__btn')).click();
  for (const [p, valor] of Object.entries(parametros)) {
    const campo = await el.waitForSelector(`tr[data-param-name="${p}"] input:not([disabled])`);
    await campo.click({ count: 3 });
    await campo.type(String(valor));
  }
  if (corpo) {
    const area = await el.waitForSelector('textarea.body-param__text');
    await area.click();
    await page.keyboard.down('Control');
    await page.keyboard.press('KeyA');
    await page.keyboard.up('Control');
    await page.keyboard.press('Backspace');
    await area.type(JSON.stringify(corpo));
  }
  await (await el.$('button.execute')).click();
  const celula = await el.waitForSelector('.live-responses-table tbody .response-col_status');
  const obtido = Number((await celula.evaluate((c) => c.textContent)).match(/\d{3}/)[0]);
  await el.screenshot({ path: path.join(PRINTS, `${String(++n).padStart(2, '0')}-swagger-${nome}.png`) });
  assert.equal(obtido, status);
}

test('Swagger: consultar o cardápio (200)', () =>
  swagger({ metodo: 'get', rota: '/api/cardapio', status: 200, nome: 'cardapio' }));

test('Swagger: consultar o pedido vendido (200)', () =>
  swagger({ metodo: 'get', rota: '/api/pedidos/{id}', parametros: { id: pedidoId }, status: 200, nome: 'pedido' }));

test('Swagger: pagar de novo é recusado (409)', () =>
  swagger({ metodo: 'post', rota: '/api/pedidos/{id}/pagamento', parametros: { id: pedidoId }, corpo: { formaPagamento: 'PIX' }, status: 409, nome: 'pagamento-repetido' }));

test('Swagger: fechamento do dia (200)', () =>
  swagger({ grupo: 'Caixa', metodo: 'get', rota: '/api/caixa/fechamento', parametros: { data: hoje }, status: 200, nome: 'fechamento' }));
