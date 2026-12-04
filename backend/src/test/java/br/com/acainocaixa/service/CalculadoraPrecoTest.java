package br.com.acainocaixa.service;

import static org.assertj.core.api.Assertions.assertThat;

import java.math.BigDecimal;
import java.util.List;

import org.junit.jupiter.api.Test;

/** Teste unitário da regra de cálculo (RN04) e do exemplo obrigatório da proposta. */
class CalculadoraPrecoTest {

    @Test
    void exemploObrigatorioAcaiGranolaBananaSomaDezenoveEMeioEDuasUnidadesTrintaENove() {
        BigDecimal acai500 = new BigDecimal("16.00");
        BigDecimal banana = new BigDecimal("2.00");
        BigDecimal granola = new BigDecimal("1.50");

        BigDecimal unitario = CalculadoraPreco.valorUnitario(acai500, List.of(banana, granola));
        BigDecimal subtotal = CalculadoraPreco.subtotal(unitario, 2);

        assertThat(unitario).isEqualByComparingTo("19.50");
        assertThat(unitario.scale()).isEqualTo(2);
        assertThat(subtotal).isEqualTo(new BigDecimal("39.00"));
    }

    @Test
    void totalEhSomaDosSubtotais() {
        BigDecimal total = CalculadoraPreco.total(List.of(new BigDecimal("39.00"), new BigDecimal("15.50")));
        assertThat(total).isEqualTo(new BigDecimal("54.50"));
    }

    @Test
    void arredondaParaDuasCasasHalfUp() {
        assertThat(CalculadoraPreco.escalar(new BigDecimal("1.005"))).isEqualTo(new BigDecimal("1.01"));
        assertThat(CalculadoraPreco.escalar(new BigDecimal("1.004"))).isEqualTo(new BigDecimal("1.00"));
    }
}
