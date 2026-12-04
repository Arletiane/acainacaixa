package br.com.acainocaixa.dto.erro;

import io.swagger.v3.oas.annotations.media.Schema;

@Schema(description = "Erro associado a um campo")
public record CampoErro(
        @Schema(example = "quantidade") String campo,
        @Schema(example = "deve ser maior ou igual a 1") String mensagem
) {
}
