package br.com.acainocaixa.model;

/** Ciclo do pedido: ABERTO pode ser editado; PAGO é imutável (RN06). */
public enum StatusPedido {
    ABERTO,
    PAGO
}
