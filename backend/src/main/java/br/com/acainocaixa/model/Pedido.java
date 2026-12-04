package br.com.acainocaixa.model;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;
import jakarta.persistence.Version;

/**
 * Pedido do balcão.
 * <ul>
 *   <li>{@code versao} (@Version): controle de concorrência otimista. Serve de rede de segurança
 *       além do bloqueio pessimista usado nas operações de item e pagamento.</li>
 *   <li>{@code valorTotal}: soma dos subtotais, recalculada pelo servidor a cada alteração de itens.</li>
 * </ul>
 */
@Entity
@Table(name = "pedido", indexes = {
        @Index(name = "ix_pedido_pago_em", columnList = "pago_em"),
        @Index(name = "ix_pedido_status", columnList = "status")
})
public class Pedido {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private StatusPedido status;

    @Column(name = "aberto_em", nullable = false)
    private Instant abertoEm;

    @Column(name = "pago_em")
    private Instant pagoEm;

    @Enumerated(EnumType.STRING)
    @Column(name = "forma_pagamento", length = 10)
    private FormaPagamento formaPagamento;

    @Column(name = "valor_total", nullable = false, precision = 10, scale = 2)
    private BigDecimal valorTotal = BigDecimal.ZERO.setScale(2);

    @Version
    @Column(nullable = false)
    private Long versao;

    @OneToMany(mappedBy = "pedido", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("id ASC")
    private List<ItemPedido> itens = new ArrayList<>();

    protected Pedido() {
    }

    public Pedido(Instant abertoEm) {
        this.status = StatusPedido.ABERTO;
        this.abertoEm = abertoEm;
    }

    public boolean estaAberto() {
        return status == StatusPedido.ABERTO;
    }

    /** Marca o pedido como pago. A validação de estado é responsabilidade do serviço. */
    public void registrarPagamento(FormaPagamento forma, Instant momento) {
        this.status = StatusPedido.PAGO;
        this.formaPagamento = forma;
        this.pagoEm = momento;
    }

    public void adicionarItem(ItemPedido item) {
        itens.add(item);
        item.setPedido(this);
    }

    public void removerItem(ItemPedido item) {
        itens.remove(item);
    }

    /** Total oficial = soma dos subtotais (RN04). */
    public void recalcularTotal() {
        BigDecimal total = BigDecimal.ZERO;
        for (ItemPedido item : itens) {
            total = total.add(item.getSubtotal());
        }
        this.valorTotal = total.setScale(2);
    }

    public Long getId() { return id; }
    public StatusPedido getStatus() { return status; }
    public Instant getAbertoEm() { return abertoEm; }
    public Instant getPagoEm() { return pagoEm; }
    public FormaPagamento getFormaPagamento() { return formaPagamento; }
    public BigDecimal getValorTotal() { return valorTotal; }
    public Long getVersao() { return versao; }
    public List<ItemPedido> getItens() { return itens; }
}
