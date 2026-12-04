package br.com.acainocaixa.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Collection;

/**
 * Regras de precificação (RN04).
 * <ul>
 *   <li>Escala monetária: 2 casas decimais (compatível com NUMERIC(10,2)).</li>
 *   <li>Arredondamento: HALF_UP, aplicado ao resultado de cada operação.</li>
 *   <li>Valor unitário = preço da combinação + soma dos preços dos adicionais.</li>
 *   <li>Subtotal = valor unitário × quantidade. Total = soma dos subtotais.</li>
 * </ul>
 * Dinheiro sempre em BigDecimal; nunca double.
 */
public final class CalculadoraPreco {

    public static final int ESCALA = 2;
    public static final RoundingMode ARREDONDAMENTO = RoundingMode.HALF_UP;

    private CalculadoraPreco() {
    }

    public static BigDecimal escalar(BigDecimal valor) {
        return valor.setScale(ESCALA, ARREDONDAMENTO);
    }

    public static BigDecimal valorUnitario(BigDecimal precoBase, Collection<BigDecimal> precosAdicionais) {
        BigDecimal total = escalar(precoBase);
        for (BigDecimal preco : precosAdicionais) {
            total = total.add(preco);
        }
        return escalar(total);
    }

    public static BigDecimal subtotal(BigDecimal valorUnitario, int quantidade) {
        return escalar(valorUnitario.multiply(BigDecimal.valueOf(quantidade)));
    }

    public static BigDecimal total(Collection<BigDecimal> subtotais) {
        BigDecimal total = BigDecimal.ZERO;
        for (BigDecimal subtotal : subtotais) {
            total = total.add(subtotal);
        }
        return escalar(total);
    }
}
