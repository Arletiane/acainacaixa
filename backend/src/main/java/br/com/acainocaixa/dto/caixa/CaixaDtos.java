package br.com.acainocaixa.dto.caixa;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

import br.com.acainocaixa.model.FormaPagamento;
import io.swagger.v3.oas.annotations.media.Schema;

public final class CaixaDtos {

    private CaixaDtos() {
    }

    @Schema(description = "Totais de uma forma de pagamento no período")
    public record TotalPorForma(
            @Schema(example = "PIX") FormaPagamento formaPagamento,
            @Schema(example = "39.00") BigDecimal valor,
            @Schema(example = "1") long quantidadePedidos
    ) {
    }

    @Schema(description = "Fechamento de caixa. Considera somente pedidos pagos, intervalo [inicio, fim).")
    public record FechamentoResponse(
            @Schema(example = "2026-12-03T03:00:00Z") Instant inicio,
            @Schema(example = "2026-12-04T03:00:00Z") Instant fim,
            @Schema(example = "54.50") BigDecimal totalArrecadado,
            @Schema(example = "2") long quantidadePedidosPagos,
            @Schema(description = "Sempre contém as três formas, com zero quando não houve venda")
            List<TotalPorForma> porFormaPagamento
    ) {
    }
}
