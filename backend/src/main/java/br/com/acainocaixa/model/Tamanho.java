package br.com.acainocaixa.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "tamanho")
public class Tamanho {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "volume_ml", nullable = false, unique = true)
    private Integer volumeMl;

    @Column(nullable = false)
    private boolean ativo = true;

    protected Tamanho() {
    }

    public Tamanho(Integer volumeMl, boolean ativo) {
        this.volumeMl = volumeMl;
        this.ativo = ativo;
    }

    public Long getId() { return id; }
    public Integer getVolumeMl() { return volumeMl; }
    public void setVolumeMl(Integer volumeMl) { this.volumeMl = volumeMl; }
    public boolean isAtivo() { return ativo; }
    public void setAtivo(boolean ativo) { this.ativo = ativo; }
}
