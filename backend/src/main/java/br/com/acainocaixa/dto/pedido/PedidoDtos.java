package br.com.acainocaixa.dto.pedido;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

import br.com.acainocaixa.model.CategoriaAdicional;
import br.com.acainocaixa.model.FormaPagamento;
import br.com.acainocaixa.model.StatusPedido;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

/**
 * DTOs de pedidos, cardápio e simulação.
 * Nenhum DTO de entrada recebe preço, subtotal ou total: esses valores são sempre calculados no servidor.
 */
public final class PedidoDtos {

    private PedidoDtos() {
    }

    // ---------- Entrada ----------

    @Schema(description = "Escolhas do cliente para um item. O preço é calculado pelo servidor.")
    public record ItemRequest(
            @NotNull(message = "não pode ser nulo")
            @Schema(description = "Id da combinação base + tamanho (ativa)", example = "3") Long combinacaoId,
            @NotNull(message = "não pode ser nulo")
            @Min(value = 1, message = "deve ser maior ou igual a 1")
            @Schema(description = "Unidades com a mesma personalização", example = "2") Integer quantidade,
            @Schema(description = "Ids dos adicionais (cada um no máximo uma vez)", example = "[4, 7]")
            List<Long> adicionalIds
    ) {
    }

    @Schema(description = "Simulação de item, sem gravar nada")
    public record SimulacaoRequest(
            @NotNull(message = "não pode ser nulo") @Schema(example = "3") Long combinacaoId,
            @NotNull(message = "não pode ser nulo")
            @Min(value = 1, message = "deve ser maior ou igual a 1")
            @Schema(example = "2") Integer quantidade,
            @Schema(example = "[4, 7]") List<Long> adicionalIds
    ) {
    }

    @Schema(description = "Confirmação de pagamento")
    public record PagamentoRequest(
            @NotNull(message = "é obrigatória (DINHEIRO, PIX ou CARTAO)")
            @Schema(example = "PIX") FormaPagamento formaPagamento
    ) {
    }

    // ---------- Saída ----------

    @Schema(description = "Adicional aplicado a um item, com o preço congelado")
    public record AdicionalAplicadoResponse(
            @Schema(example = "4") Long adicionalId,
            @Schema(example = "Banana") String nome,
            @Schema(example = "FRUTA") CategoriaAdicional categoria,
            @Schema(example = "2.00") BigDecimal precoAplicado
    ) {
    }

    @Schema(description = "Item do pedido com preços aplicados e subtotal")
    public record ItemResponse(
            @Schema(example = "10") Long id,
            @Schema(example = "3") Long combinacaoId,
            @Schema(example = "Açaí") String base,
            @Schema(example = "500") Integer volumeMl,
            @Schema(example = "16.00") BigDecimal precoBaseAplicado,
            @Schema(example = "19.50") BigDecimal valorUnitarioAplicado,
            @Schema(example = "2") Integer quantidade,
            @Schema(example = "39.00") BigDecimal subtotal,
            @Schema(example = "Açaí 500 ml + Banana, Granola") String descricao,
            List<AdicionalAplicadoResponse> adicionais
    ) {
    }

    @Schema(description = "Pedido completo com itens e total oficial")
    public record PedidoResponse(
            @Schema(example = "12") Long id,
            @Schema(example = "ABERTO") StatusPedido status,
            @Schema(example = "2026-12-03T15:10:00Z") Instant abertoEm,
            @Schema(example = "2026-12-03T15:20:00Z") Instant pagoEm,
            @Schema(example = "PIX") FormaPagamento formaPagamento,
            @Schema(example = "39.00") BigDecimal valorTotal,
            List<ItemResponse> itens
    ) {
    }

    @Schema(description = "Resultado da simulação de um item")
    public record SimulacaoResponse(
            @Schema(example = "3") Long combinacaoId,
            @Schema(example = "Açaí 500 ml") String descricao,
            @Schema(example = "16.00") BigDecimal precoBase,
            @Schema(example = "19.50") BigDecimal valorUnitario,
            @Schema(example = "2") Integer quantidade,
            @Schema(example = "39.00") BigDecimal subtotal,
            List<AdicionalAplicadoResponse> adicionais
    ) {
    }

    // ---------- Cardápio ----------

    @Schema(description = "Combinação disponível no balcão")
    public record CardapioCombinacao(
            @Schema(example = "3") Long combinacaoId,
            @Schema(example = "Açaí") String base,
            @Schema(example = "500") Integer volumeMl,
            @Schema(example = "16.00") BigDecimal preco
    ) {
    }

    @Schema(description = "Adicional disponível no balcão")
    public record CardapioAdicional(
            @Schema(example = "4") Long id,
            @Schema(example = "Banana") String nome,
            @Schema(example = "2.00") BigDecimal preco
    ) {
    }

    @Schema(description = "Cardápio ativo: bases, tamanhos, combinações e adicionais agrupados por categoria")
    public record CardapioResponse(
            List<String> bases,
            List<Integer> tamanhosMl,
            List<CardapioCombinacao> combinacoes,
            List<CardapioAdicional> fruta,
            List<CardapioAdicional> calda,
            List<CardapioAdicional> acompanhamento
    ) {
    }
}
