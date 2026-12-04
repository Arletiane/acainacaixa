package br.com.acainocaixa.model;

import java.io.Serializable;
import java.math.BigDecimal;
import java.util.Objects;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.MapsId;
import jakarta.persistence.Table;

/**
 * Entidade associativa item <-> adicional (N:N). Guarda o preço aplicado ao adicional
 * no momento da venda; a chave primária composta é (item_id, adicional_id).
 */
@Entity
@Table(name = "item_adicional")
public class ItemAdicional {

    @EmbeddedId
    private ItemAdicionalId id = new ItemAdicionalId();

    @MapsId("itemId")
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "item_id", nullable = false)
    private ItemPedido item;

    @MapsId("adicionalId")
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "adicional_id", nullable = false)
    private Adicional adicional;

    @Column(name = "preco_aplicado", nullable = false, precision = 10, scale = 2)
    private BigDecimal precoAplicado;

    protected ItemAdicional() {
    }

    public ItemAdicional(ItemPedido item, Adicional adicional, BigDecimal precoAplicado) {
        this.item = item;
        this.adicional = adicional;
        this.precoAplicado = precoAplicado;
    }

    public ItemAdicionalId getId() { return id; }
    public ItemPedido getItem() { return item; }
    public Adicional getAdicional() { return adicional; }
    public BigDecimal getPrecoAplicado() { return precoAplicado; }

    @Embeddable
    public static class ItemAdicionalId implements Serializable {

        @Column(name = "item_id")
        private Long itemId;

        @Column(name = "adicional_id")
        private Long adicionalId;

        protected ItemAdicionalId() {
        }

        @Override
        public boolean equals(Object o) {
            if (this == o) return true;
            if (!(o instanceof ItemAdicionalId other)) return false;
            return Objects.equals(itemId, other.itemId) && Objects.equals(adicionalId, other.adicionalId);
        }

        @Override
        public int hashCode() {
            return Objects.hash(itemId, adicionalId);
        }
    }
}
