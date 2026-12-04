package br.com.acainocaixa.repository;

import java.util.List;
import java.util.Optional;

import br.com.acainocaixa.model.BaseTamanho;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface BaseTamanhoRepository extends JpaRepository<BaseTamanho, Long> {

    boolean existsByBaseIdAndTamanhoId(Long baseId, Long tamanhoId);

    List<BaseTamanho> findAllByBaseId(Long baseId);

    List<BaseTamanho> findAllByTamanhoId(Long tamanhoId);

    @Query("select bt from BaseTamanho bt join fetch bt.base join fetch bt.tamanho order by bt.base.nome, bt.tamanho.volumeMl")
    List<BaseTamanho> findAllComDetalhes();

    @Query("select bt from BaseTamanho bt join fetch bt.base join fetch bt.tamanho where bt.id = :id")
    Optional<BaseTamanho> findComDetalhes(@Param("id") Long id);
}
