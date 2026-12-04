package br.com.acainocaixa.service;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;

import br.com.acainocaixa.dto.caixa.CaixaDtos.FechamentoResponse;
import br.com.acainocaixa.dto.caixa.CaixaDtos.TotalPorForma;
import br.com.acainocaixa.exception.ErroNegocio;
import br.com.acainocaixa.model.FormaPagamento;
import br.com.acainocaixa.model.StatusPedido;
import br.com.acainocaixa.repository.PedidoRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Fechamento de caixa (RN09).
 * Considera somente pedidos PAGOS, pela data/hora do pagamento, no intervalo [inicio, fim)
 * no fuso da loja. A agregação é feita no banco (GROUP BY).
 */
@Service
@Transactional(readOnly = true)
public class CaixaService {

    private final PedidoRepository pedidos;
    private final ZoneId fusoLoja;

    public CaixaService(PedidoRepository pedidos, ZoneId fusoLoja) {
        this.pedidos = pedidos;
        this.fusoLoja = fusoLoja;
    }

    /** Fechamento de um dia civil da loja: [data 00:00, data+1 00:00). */
    public FechamentoResponse fechamentoDoDia(LocalDate data) {
        return calcular(data.atStartOfDay(fusoLoja).toInstant(),
                data.plusDays(1).atStartOfDay(fusoLoja).toInstant());
    }

    /** Fechamento por data e hora local da loja, intervalo [inicio, fim). */
    public FechamentoResponse fechamento(LocalDateTime inicio, LocalDateTime fim) {
        if (!inicio.isBefore(fim)) {
            throw ErroNegocio.validacao("fim", "deve ser posterior ao início (intervalo invertido)");
        }
        return calcular(inicio.atZone(fusoLoja).toInstant(), fim.atZone(fusoLoja).toInstant());
    }

    /**
     * Faturamento entre duas datas inclusive: [dataInicial 00:00, dataFinal+1 00:00).
     * Inclui todo o último dia.
     */
    public FechamentoResponse faturamento(LocalDate dataInicial, LocalDate dataFinal) {
        if (dataFinal.isBefore(dataInicial)) {
            throw ErroNegocio.validacao("dataFinal", "não pode ser anterior à dataInicial (intervalo invertido)");
        }
        return calcular(dataInicial.atStartOfDay(fusoLoja).toInstant(),
                dataFinal.plusDays(1).atStartOfDay(fusoLoja).toInstant());
    }

    private FechamentoResponse calcular(Instant inicio, Instant fim) {
        List<Object[]> linhas = pedidos.resumoPagosPorFormaPagamento(StatusPedido.PAGO, inicio, fim);

        Map<FormaPagamento, BigDecimal> valores = new EnumMap<>(FormaPagamento.class);
        Map<FormaPagamento, Long> quantidades = new EnumMap<>(FormaPagamento.class);
        for (FormaPagamento forma : FormaPagamento.values()) {
            valores.put(forma, BigDecimal.ZERO.setScale(2));
            quantidades.put(forma, 0L);
        }
        for (Object[] linha : linhas) {
            FormaPagamento forma = (FormaPagamento) linha[0];
            quantidades.put(forma, ((Number) linha[1]).longValue());
            valores.put(forma, CalculadoraPreco.escalar((BigDecimal) linha[2]));
        }

        BigDecimal total = BigDecimal.ZERO.setScale(2);
        long quantidadeTotal = 0;
        List<TotalPorForma> porForma = new java.util.ArrayList<>();
        for (FormaPagamento forma : FormaPagamento.values()) {
            total = total.add(valores.get(forma));
            quantidadeTotal += quantidades.get(forma);
            porForma.add(new TotalPorForma(forma, valores.get(forma), quantidades.get(forma)));
        }

        return new FechamentoResponse(inicio, fim, CalculadoraPreco.escalar(total), quantidadeTotal, porForma);
    }
}
