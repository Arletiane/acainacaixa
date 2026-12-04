package br.com.acainocaixa.model;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;

/**
 * Linha do pedido: uma combinação base + tamanho, quantidade e adicionais.
 * Preços aplicados são congelados na gravação (RN05).
 */
@Entity
@Table(name = "item_pedido")
public class ItemPedido {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "pedido_id", nullable = false)
    private Pedido pedido;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "base_tamanho_id", nullable = false)
    private BaseTamanho baseTamanho;

    @Column(nullable = false)
    private Integer quantidade;

    @Column(name = "preco_base_aplicado", nullable = false, precision = 10, scale = 2)
    private BigDecimal precoBaseAplicado;

    @Column(name = "valor_unitario_aplicado", nullable = false, precision = 10, scale = 2)
    private BigDecimal valorUnitarioAplicado;

    @OneToMany(mappedBy = "item", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<ItemAdicional> adicionais = new ArrayList<>();

    protected ItemPedido() {
    }

    public ItemPedido(BaseTamanho baseTamanho, Integer quantidade, BigDecimal precoBaseAplicado,
                      BigDecimal valorUnitarioAplicado) {
        this.baseTamanho = baseTamanho;
        this.quantidade = quantidade;
        this.precoBaseAplicado = precoBaseAplicado;
        this.valorUnitarioAplicado = valorUnitarioAplicado;
    }

    /** Adiciona um adicional com o preço já aplicado. */
    public void adicionarAdicional(Adicional adicional, BigDecimal precoAplicado) {
        adicionais.add(new ItemAdicional(this, adicional, precoAplicado));
    }

    /** Conjunto de ids dos adicionais, usado para comparar personalizações. */
    public Set<Long> idsAdicionais() {
        return adicionais.stream().map(ia -> ia.getAdicional().getId()).collect(Collectors.toSet());
    }

    public BigDecimal getSubtotal() {
        return valorUnitarioAplicado.multiply(BigDecimal.valueOf(quantidade)).setScale(2, RoundingMode.HALF_UP);
    }

    public void alterarQuantidade(Integer quantidade) {
        this.quantidade = quantidade;
    }

    public void setPedido(Pedido pedido) {
        this.pedido = pedido;
    }

    public Long getId() { return id; }
    public Pedido getPedido() { return pedido; }
    public BaseTamanho getBaseTamanho() { return baseTamanho; }
    public Integer getQuantidade() { return quantidade; }
    public BigDecimal getPrecoBaseAplicado() { return precoBaseAplicado; }
    public BigDecimal getValorUnitarioAplicado() { return valorUnitarioAplicado; }
    public List<ItemAdicional> getAdicionais() { return adicionais; }
}
