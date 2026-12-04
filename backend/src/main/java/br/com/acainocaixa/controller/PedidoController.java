package br.com.acainocaixa.controller;

import java.net.URI;
import java.time.Instant;
import java.util.List;

import br.com.acainocaixa.dto.pedido.PedidoDtos.ItemRequest;
import br.com.acainocaixa.dto.pedido.PedidoDtos.PagamentoRequest;
import br.com.acainocaixa.dto.pedido.PedidoDtos.PedidoResponse;
import br.com.acainocaixa.dto.pedido.PedidoDtos.SimulacaoRequest;
import br.com.acainocaixa.dto.pedido.PedidoDtos.SimulacaoResponse;
import br.com.acainocaixa.model.StatusPedido;
import br.com.acainocaixa.service.PedidoService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.ExampleObject;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** Pedidos do balcão. Regras ficam no serviço; o controller não decide nada. */
@RestController
@RequestMapping("/api")
@Tag(name = "Pedidos", description = "Montagem de pedidos, itens, simulação e pagamento")
public class PedidoController {

    private final PedidoService servico;

    public PedidoController(PedidoService servico) {
        this.servico = servico;
    }

    @PostMapping("/pedidos/simular-item")
    @Operation(summary = "Simula um item e devolve valor unitário e subtotal oficiais, sem gravar nada")
    public SimulacaoResponse simular(@Valid @RequestBody SimulacaoRequest req) {
        return servico.simular(req);
    }

    @PostMapping("/pedidos")
    @Operation(summary = "Cria um pedido aberto (201 com Location)")
    public ResponseEntity<PedidoResponse> criar() {
        PedidoResponse criado = servico.criar();
        return ResponseEntity.created(URI.create("/api/pedidos/" + criado.id())).body(criado);
    }

    @GetMapping("/pedidos")
    @Operation(summary = "Lista pedidos", description = "Filtros: status (ABERTO|PAGO), inicio e fim (ISO 8601) pela data de abertura")
    public List<PedidoResponse> listar(
            @RequestParam(required = false) StatusPedido status,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Instant inicio,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Instant fim) {
        return servico.listar(status, inicio, fim);
    }

    @GetMapping("/pedidos/{id}")
    @Operation(summary = "Consulta um pedido com itens, adicionais, preços aplicados e total")
    public PedidoResponse buscar(@PathVariable Long id) {
        return servico.buscar(id);
    }

    @DeleteMapping("/pedidos/{id}")
    @Operation(summary = "Exclui um pedido aberto (pedido pago retorna 409)")
    public ResponseEntity<Void> excluir(@PathVariable Long id) {
        servico.excluir(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/pedidos/{id}/itens")
    @Operation(summary = "Adiciona um item ao pedido aberto",
            requestBody = @io.swagger.v3.oas.annotations.parameters.RequestBody(content = @Content(
                    schema = @Schema(implementation = ItemRequest.class),
                    examples = @ExampleObject(name = "Açaí 500 ml + banana + granola",
                            value = "{\"combinacaoId\": 2, \"quantidade\": 2, \"adicionalIds\": [1, 7]}"))))
    public ResponseEntity<PedidoResponse> adicionarItem(@PathVariable Long id, @Valid @RequestBody ItemRequest req) {
        return ResponseEntity.status(201).body(servico.adicionarItem(id, req));
    }

    @PutMapping("/pedidos/{id}/itens/{itemId}")
    @Operation(summary = "Altera quantidade e/ou composição de um item do pedido aberto")
    public PedidoResponse atualizarItem(@PathVariable Long id, @PathVariable Long itemId,
                                        @Valid @RequestBody ItemRequest req) {
        return servico.atualizarItem(id, itemId, req);
    }

    @DeleteMapping("/pedidos/{id}/itens/{itemId}")
    @Operation(summary = "Remove um item do pedido aberto e devolve o pedido atualizado")
    public PedidoResponse removerItem(@PathVariable Long id, @PathVariable Long itemId) {
        return servico.removerItem(id, itemId);
    }

    @PostMapping("/pedidos/{id}/pagamento")
    @Operation(summary = "Confirma o recebimento do pedido (DINHEIRO, PIX ou CARTAO)",
            requestBody = @io.swagger.v3.oas.annotations.parameters.RequestBody(content = @Content(
                    schema = @Schema(implementation = PagamentoRequest.class),
                    examples = @ExampleObject(name = "Pagamento em PIX",
                            value = "{\"formaPagamento\": \"PIX\"}"))))
    public PedidoResponse pagar(@PathVariable Long id, @Valid @RequestBody PagamentoRequest req) {
        return servico.pagar(id, req);
    }
}
