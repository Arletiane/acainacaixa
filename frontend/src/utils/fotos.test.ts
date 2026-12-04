import { describe, expect, it } from 'vitest';
import { fotoDoProduto, iconeDoProduto, normalizarNome } from './fotos';

describe('normalizarNome', () => {
  it('remove acentos, usa minúsculas e troca espaços por hífen', () => {
    expect(normalizarNome('Açaí')).toBe('acai');
    expect(normalizarNome('  Leite condensado ')).toBe('leite-condensado');
    expect(normalizarNome('Paçoca')).toBe('pacoca');
  });
});

describe('fotoDoProduto', () => {
  it('aponta para a foto quando ela existe', () => {
    expect(fotoDoProduto('Cupuaçu')).toBe('/produtos/cupuacu.webp');
    expect(fotoDoProduto('Leite condensado')).toBe('/produtos/leite-condensado.webp');
  });

  it('devolve null para produto sem foto', () => {
    expect(fotoDoProduto('Kiwi')).toBeNull();
    expect(fotoDoProduto('Base nova')).toBeNull();
  });
});

describe('iconeDoProduto', () => {
  it('usa o ícone do produto e, na falta dele, o da categoria', () => {
    expect(iconeDoProduto('Kiwi', 'FRUTA')).toBe('🥝');
    expect(iconeDoProduto('Amora', 'FRUTA')).toBe('🍓');
    expect(iconeDoProduto('Base nova', 'BASE')).toBe('🍧');
  });
});
