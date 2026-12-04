import { describe, expect, it } from 'vitest';
import { formatarData, formatarMoeda, lerDecimal, somarDias } from './formatacao';

describe('formatarMoeda', () => {
  it('formata em reais no padrão brasileiro', () => {
    expect(formatarMoeda(39)).toBe('R$ 39,00');
    expect(formatarMoeda('19.50')).toBe('R$ 19,50');
    expect(formatarMoeda(1234.5)).toBe('R$ 1.234,50');
  });

  it('mostra travessão quando não há valor', () => {
    expect(formatarMoeda(null)).toBe('—');
    expect(formatarMoeda(undefined)).toBe('—');
    expect(formatarMoeda('abc')).toBe('—');
  });
});

describe('lerDecimal', () => {
  it('aceita vírgula decimal e rejeita texto inválido', () => {
    expect(lerDecimal('16,50')).toBe(16.5);
    expect(lerDecimal('2')).toBe(2);
    expect(lerDecimal('-1')).toBeNaN();
    expect(lerDecimal('abc')).toBeNaN();
  });
});

describe('datas', () => {
  it('formata AAAA-MM-DD como dd/mm/aaaa', () => {
    expect(formatarData('2026-12-03')).toBe('03/12/2026');
  });

  it('soma dias respeitando virada de mês', () => {
    expect(somarDias('2026-12-31', 1)).toBe('2027-01-01');
    expect(somarDias('2026-12-03', 1)).toBe('2026-12-04');
  });
});
