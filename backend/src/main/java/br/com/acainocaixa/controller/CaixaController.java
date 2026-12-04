package br.com.acainocaixa.controller;

import java.time.LocalDate;
import java.time.LocalDateTime;

import br.com.acainocaixa.dto.caixa.CaixaDtos.FechamentoResponse;
import br.com.acainocaixa.exception.ErroNegocio;
import br.com.acainocaixa.service.CaixaService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/caixa")
@Tag(name = "Caixa", description = "Fechamento de caixa: faturamento por período e forma de pagamento")
public class CaixaController {

    private final CaixaService servico;

    public CaixaController(CaixaService servico) {
        this.servico = servico;
    }

    @GetMapping("/fechamento")
    @Operation(summary = "Fechamento de caixa",
            description = "Use ?data=AAAA-MM-DD (dia inteiro) ou ?inicio=AAAA-MM-DDTHH:mm&fim=AAAA-MM-DDTHH:mm "
                    + "(intervalo [inicio, fim), horário de São Paulo). Considera somente pedidos pagos.")
    public FechamentoResponse fechamento(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate data,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime inicio,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime fim) {
        if (data != null) {
            if (inicio != null || fim != null) {
                throw ErroNegocio.validacao("data", "não combine ?data com ?inicio/?fim");
            }
            return servico.fechamentoDoDia(data);
        }
        if (inicio == null || fim == null) {
            throw ErroNegocio.validacao("data", "informe ?data ou ?inicio e ?fim");
        }
        return servico.fechamento(inicio, fim);
    }
}
