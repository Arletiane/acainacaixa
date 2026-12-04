import { describe, expect, it } from 'vitest';
import { descreverItem } from './descricaoItem';

describe('descreverItem', () => {
  it('descreve base, tamanho e adicionais', () => {
    expect(
      descreverItem({
        base: 'Açaí',
        volumeMl: 500,
        adicionais: [{ nome: 'Banana' }, { nome: 'Granola' }],
      }),
    ).toBe('Açaí 500 ml + Banana, Granola');
  });

  it('omite o sinal de adição quando não há adicionais', () => {
    expect(descreverItem({ base: 'Cupuaçu', volumeMl: 300, adicionais: [] })).toBe('Cupuaçu 300 ml');
  });
});
