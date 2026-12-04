package br.com.acainocaixa.repository;

import java.util.Optional;

import br.com.acainocaixa.model.ItemPedido;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ItemPedidoRepository extends JpaRepository<ItemPedido, Long> {

    Optional<ItemPedido> findByIdAndPedidoId(Long id, Long pedidoId);

    /** Verifica se a combinação já aparece em algum item vendido (RN08). */
    @Query("select case when count(i) > 0 then true else false end from ItemPedido i where i.baseTamanho.id = :id")
    boolean existsUsoCombinacao(@Param("id") Long id);

    @Query("select case when count(i) > 0 then true else false end from ItemPedido i where i.baseTamanho.base.id = :baseId")
    boolean existsUsoBase(@Param("baseId") Long baseId);

    @Query("select case when count(i) > 0 then true else false end from ItemPedido i where i.baseTamanho.tamanho.id = :tamanhoId")
    boolean existsUsoTamanho(@Param("tamanhoId") Long tamanhoId);

    @Query("select case when count(ia) > 0 then true else false end from ItemAdicional ia where ia.adicional.id = :adicionalId")
    boolean existsUsoAdicional(@Param("adicionalId") Long adicionalId);
}
