package br.com.acainocaixa.dto.erro;

import java.time.OffsetDateTime;
import java.util.List;

import io.swagger.v3.oas.annotations.media.Schema;

/** Formato padrão de todo erro da API. */
@Schema(description = "Resposta padrão de erro")
public record ErroResposta(
        @Schema(example = "2026-12-03T15:20:00-03:00") OffsetDateTime timestamp,
        @Schema(example = "409") int status,
        @Schema(example = "Conflict") String erro,
        @Schema(example = "O pedido 12 já foi pago e não pode ser alterado.") String mensagem,
        @Schema(example = "/api/pedidos/12/itens") String caminho,
        @Schema(description = "Campos com erro de validação, quando aplicável") List<CampoErro> campos
) {
}
