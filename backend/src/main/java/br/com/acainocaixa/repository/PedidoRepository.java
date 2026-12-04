package br.com.acainocaixa.repository;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import br.com.acainocaixa.model.FormaPagamento;
import br.com.acainocaixa.model.Pedido;
import br.com.acainocaixa.model.StatusPedido;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PedidoRepository extends JpaRepository<Pedido, Long>, JpaSpecificationExecutor<Pedido> {

    /**
     * Carrega o pedido com bloqueio pessimista (SELECT ... FOR UPDATE).
     * Serializa alterações de itens e confirmações de pagamento do mesmo pedido.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from Pedido p where p.id = :id")
    Optional<Pedido> findByIdParaAtualizar(@Param("id") Long id);

    /**
     * Agregação no banco: uma linha por forma de pagamento, contando cada pedido uma única vez
     * (a tabela pedido não é unida a itens, então não há duplicação por join).
     * Colunas: forma_pagamento, quantidade de pedidos, soma de valor_total.
     */
    @Query("""
            select p.formaPagamento, count(p), coalesce(sum(p.valorTotal), 0)
            from Pedido p
            where p.status = :status
              and p.pagoEm >= :inicio
              and p.pagoEm < :fim
            group by p.formaPagamento
            """)
    List<Object[]> resumoPagosPorFormaPagamento(@Param("status") StatusPedido status,
                                                @Param("inicio") Instant inicio,
                                                @Param("fim") Instant fim);

    boolean existsByIdAndStatus(Long id, StatusPedido status);

    @Query("select p.formaPagamento from Pedido p where p.id = :id")
    Optional<FormaPagamento> findFormaPagamentoPorId(@Param("id") Long id);
}
