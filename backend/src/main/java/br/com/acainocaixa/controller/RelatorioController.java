package br.com.acainocaixa.controller;

import java.time.LocalDate;

import br.com.acainocaixa.dto.caixa.CaixaDtos.FechamentoResponse;
import br.com.acainocaixa.service.CaixaService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** Relatório de faturamento por datas (enunciado): inclui todo o último dia. */
@RestController
@RequestMapping("/api/relatorios")
@Tag(name = "Caixa", description = "Relatórios de faturamento")
public class RelatorioController {

    private final CaixaService servico;

    public RelatorioController(CaixaService servico) {
        this.servico = servico;
    }

    @GetMapping("/faturamento")
    @Operation(summary = "Faturamento entre duas datas (inclusive)",
            description = "GET /api/relatorios/faturamento?dataInicial=AAAA-MM-DD&dataFinal=AAAA-MM-DD")
    public FechamentoResponse faturamento(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dataInicial,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dataFinal) {
        return servico.faturamento(dataInicial, dataFinal);
    }
}
