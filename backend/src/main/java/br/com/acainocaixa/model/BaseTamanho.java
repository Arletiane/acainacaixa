package br.com.acainocaixa.model;

import java.math.BigDecimal;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

/**
 * Combinação de base e tamanho com preço próprio (RN02).
 * Resolve o N:N entre base e tamanho. A unicidade do par é garantida no banco.
 */
@Entity
@Table(name = "base_tamanho", uniqueConstraints = @UniqueConstraint(name = "uq_base_tamanho_par", columnNames = {"base_id", "tamanho_id"}))
public class BaseTamanho {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "base_id", nullable = false)
    private Base base;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "tamanho_id", nullable = false)
    private Tamanho tamanho;

    @Column(name = "preco", nullable = false, precision = 10, scale = 2)
    private BigDecimal preco;

    @Column(nullable = false)
    private boolean ativo = true;

    protected BaseTamanho() {
    }

    public BaseTamanho(Base base, Tamanho tamanho, BigDecimal preco, boolean ativo) {
        this.base = base;
        this.tamanho = tamanho;
        this.preco = preco;
        this.ativo = ativo;
    }

    public Long getId() { return id; }
    public Base getBase() { return base; }
    public Tamanho getTamanho() { return tamanho; }
    public BigDecimal getPreco() { return preco; }
    public void setPreco(BigDecimal preco) { this.preco = preco; }
    public boolean isAtivo() { return ativo; }
    public void setAtivo(boolean ativo) { this.ativo = ativo; }
}
