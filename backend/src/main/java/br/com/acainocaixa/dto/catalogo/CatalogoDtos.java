package br.com.acainocaixa.dto.catalogo;

import java.math.BigDecimal;

import br.com.acainocaixa.model.CategoriaAdicional;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

/**
 * DTOs do catálogo. Entrada e saída são separadas; a entidade nunca sai pela API.
 * Campo {@code ativo} omitido na criação assume true.
 */
public final class CatalogoDtos {

    private CatalogoDtos() {
    }

    // ---------- Bases ----------

    @Schema(description = "Dados para criar ou alterar uma base (Açaí, Cupuaçu...)")
    public record BaseRequest(
            @NotBlank(message = "não pode estar em branco")
            @Size(max = 50, message = "deve ter no máximo 50 caracteres")
            @Schema(example = "Açaí") String nome,
            @Schema(example = "true") Boolean ativo
    ) {
    }

    @Schema(description = "Base do catálogo")
    public record BaseResponse(
            @Schema(example = "1") Long id,
            @Schema(example = "Açaí") String nome,
            @Schema(example = "true") boolean ativo
    ) {
    }

    // ---------- Tamanhos ----------

    @Schema(description = "Dados para criar ou alterar um tamanho em ml")
    public record TamanhoRequest(
            @NotNull(message = "não pode ser nulo")
            @Positive(message = "deve ser maior que zero")
            @Schema(example = "500") Integer volumeMl,
            @Schema(example = "true") Boolean ativo
    ) {
    }

    @Schema(description = "Tamanho do catálogo")
    public record TamanhoResponse(
            @Schema(example = "2") Long id,
            @Schema(example = "500") Integer volumeMl,
            @Schema(example = "true") boolean ativo
    ) {
    }

    // ---------- Combinações (base + tamanho + preço) ----------

    @Schema(description = "Cria uma combinação de base e tamanho com preço")
    public record CombinacaoCriacaoRequest(
            @NotNull(message = "não pode ser nulo") @Schema(example = "1") Long baseId,
            @NotNull(message = "não pode ser nulo") @Schema(example = "2") Long tamanhoId,
            @NotNull(message = "não pode ser nulo")
            @DecimalMin(value = "0.00", message = "não pode ser negativo")
            @Digits(integer = 8, fraction = 2, message = "deve ter até 2 casas decimais")
            @Schema(example = "16.00") BigDecimal preco,
            @Schema(example = "true") Boolean ativo
    ) {
    }

    /** Base e tamanho identificam a combinação e não mudam; altera-se preço e situação. */
    @Schema(description = "Altera preço e situação de uma combinação")
    public record CombinacaoAtualizacaoRequest(
            @NotNull(message = "não pode ser nulo")
            @DecimalMin(value = "0.00", message = "não pode ser negativo")
            @Digits(integer = 8, fraction = 2, message = "deve ter até 2 casas decimais")
            @Schema(example = "17.00") BigDecimal preco,
            @Schema(example = "true") Boolean ativo
    ) {
    }

    @Schema(description = "Combinação de base e tamanho com preço")
    public record CombinacaoResponse(
            @Schema(example = "3") Long id,
            @Schema(example = "1") Long baseId,
            @Schema(example = "Açaí") String nomeBase,
            @Schema(example = "2") Long tamanhoId,
            @Schema(example = "500") Integer volumeMl,
            @Schema(example = "16.00") BigDecimal preco,
            @Schema(example = "true") boolean ativo
    ) {
    }

    // ---------- Adicionais ----------

    @Schema(description = "Dados para criar ou alterar um adicional")
    public record AdicionalRequest(
            @NotBlank(message = "não pode estar em branco")
            @Size(max = 60, message = "deve ter no máximo 60 caracteres")
            @Schema(example = "Banana") String nome,
            @NotNull(message = "não pode ser nulo") @Schema(example = "FRUTA") CategoriaAdicional categoria,
            @NotNull(message = "não pode ser nulo")
            @DecimalMin(value = "0.00", message = "não pode ser negativo")
            @Digits(integer = 8, fraction = 2, message = "deve ter até 2 casas decimais")
            @Schema(example = "2.00") BigDecimal preco,
            @Schema(example = "true") Boolean ativo
    ) {
    }

    @Schema(description = "Adicional do catálogo")
    public record AdicionalResponse(
            @Schema(example = "4") Long id,
            @Schema(example = "Banana") String nome,
            @Schema(example = "FRUTA") CategoriaAdicional categoria,
            @Schema(example = "2.00") BigDecimal preco,
            @Schema(example = "true") boolean ativo
    ) {
    }
}
