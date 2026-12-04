package br.com.acainocaixa.controller;

import java.net.URI;
import java.util.List;

import br.com.acainocaixa.dto.catalogo.CatalogoDtos.AdicionalRequest;
import br.com.acainocaixa.dto.catalogo.CatalogoDtos.AdicionalResponse;
import br.com.acainocaixa.dto.catalogo.CatalogoDtos.BaseRequest;
import br.com.acainocaixa.dto.catalogo.CatalogoDtos.BaseResponse;
import br.com.acainocaixa.dto.catalogo.CatalogoDtos.CombinacaoAtualizacaoRequest;
import br.com.acainocaixa.dto.catalogo.CatalogoDtos.CombinacaoCriacaoRequest;
import br.com.acainocaixa.dto.catalogo.CatalogoDtos.CombinacaoResponse;
import br.com.acainocaixa.dto.catalogo.CatalogoDtos.TamanhoRequest;
import br.com.acainocaixa.dto.catalogo.CatalogoDtos.TamanhoResponse;
import br.com.acainocaixa.dto.pedido.PedidoDtos.CardapioResponse;
import br.com.acainocaixa.model.CategoriaAdicional;
import br.com.acainocaixa.service.CardapioService;
import br.com.acainocaixa.service.CatalogoService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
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

/**
 * Controllers do catálogo. Apenas recebem, validam (@Valid) e delegam ao serviço.
 * Regras de negócio ficam em {@link CatalogoService}.
 */
public final class CatalogoController {

    private CatalogoController() {
    }

    @RestController
    @RequestMapping("/api/bases")
    @Tag(name = "Catálogo", description = "Bases de produto (Açaí, Cupuaçu...)")
    public static class BaseController {

        private final CatalogoService servico;

        public BaseController(CatalogoService servico) {
            this.servico = servico;
        }

        @GetMapping
        @Operation(summary = "Lista bases", description = "Filtro opcional ?ativo=true|false")
        public List<BaseResponse> listar(@RequestParam(required = false) Boolean ativo) {
            return servico.listarBases(ativo);
        }

        @GetMapping("/{id}")
        @Operation(summary = "Consulta uma base")
        public BaseResponse buscar(@PathVariable Long id) {
            return servico.buscarBase(id);
        }

        @PostMapping
        @Operation(summary = "Cria uma base")
        public ResponseEntity<BaseResponse> criar(@Valid @RequestBody BaseRequest req) {
            BaseResponse criado = servico.criarBase(req);
            return ResponseEntity.created(URI.create("/api/bases/" + criado.id())).body(criado);
        }

        @PutMapping("/{id}")
        @Operation(summary = "Altera uma base (nome e situação ativa)")
        public BaseResponse atualizar(@PathVariable Long id, @Valid @RequestBody BaseRequest req) {
            return servico.atualizarBase(id, req);
        }

        @DeleteMapping("/{id}")
        @Operation(summary = "Exclui uma base sem vínculo com vendas (senão 409: desative-a)")
        public ResponseEntity<Void> excluir(@PathVariable Long id) {
            servico.excluirBase(id);
            return ResponseEntity.noContent().build();
        }
    }

    @RestController
    @RequestMapping("/api/tamanhos")
    @Tag(name = "Catálogo", description = "Tamanhos em mililitros")
    public static class TamanhoController {

        private final CatalogoService servico;

        public TamanhoController(CatalogoService servico) {
            this.servico = servico;
        }

        @GetMapping
        @Operation(summary = "Lista tamanhos", description = "Filtro opcional ?ativo=true|false")
        public List<TamanhoResponse> listar(@RequestParam(required = false) Boolean ativo) {
            return servico.listarTamanhos(ativo);
        }

        @GetMapping("/{id}")
        @Operation(summary = "Consulta um tamanho")
        public TamanhoResponse buscar(@PathVariable Long id) {
            return servico.buscarTamanho(id);
        }

        @PostMapping
        @Operation(summary = "Cria um tamanho")
        public ResponseEntity<TamanhoResponse> criar(@Valid @RequestBody TamanhoRequest req) {
            TamanhoResponse criado = servico.criarTamanho(req);
            return ResponseEntity.created(URI.create("/api/tamanhos/" + criado.id())).body(criado);
        }

        @PutMapping("/{id}")
        @Operation(summary = "Altera um tamanho")
        public TamanhoResponse atualizar(@PathVariable Long id, @Valid @RequestBody TamanhoRequest req) {
            return servico.atualizarTamanho(id, req);
        }

        @DeleteMapping("/{id}")
        @Operation(summary = "Exclui um tamanho sem vínculo com vendas (senão 409: desative-o)")
        public ResponseEntity<Void> excluir(@PathVariable Long id) {
            servico.excluirTamanho(id);
            return ResponseEntity.noContent().build();
        }
    }

    @RestController
    @RequestMapping("/api/combinacoes")
    @Tag(name = "Catálogo", description = "Combinações de base e tamanho com preço")
    public static class CombinacaoController {

        private final CatalogoService servico;

        public CombinacaoController(CatalogoService servico) {
            this.servico = servico;
        }

        @GetMapping
        @Operation(summary = "Lista combinações com preço", description = "Filtro opcional ?ativo=true|false")
        public List<CombinacaoResponse> listar(@RequestParam(required = false) Boolean ativo) {
            return servico.listarCombinacoes(ativo);
        }

        @GetMapping("/{id}")
        @Operation(summary = "Consulta uma combinação")
        public CombinacaoResponse buscar(@PathVariable Long id) {
            return servico.buscarCombinacao(id);
        }

        @PostMapping
        @Operation(summary = "Cria uma combinação base + tamanho com preço (par único)")
        public ResponseEntity<CombinacaoResponse> criar(@Valid @RequestBody CombinacaoCriacaoRequest req) {
            CombinacaoResponse criada = servico.criarCombinacao(req);
            return ResponseEntity.created(URI.create("/api/combinacoes/" + criada.id())).body(criada);
        }

        @PutMapping("/{id}")
        @Operation(summary = "Altera preço e situação. Não altera itens já vendidos.")
        public CombinacaoResponse atualizar(@PathVariable Long id,
                                            @Valid @RequestBody CombinacaoAtualizacaoRequest req) {
            return servico.atualizarCombinacao(id, req);
        }

        @DeleteMapping("/{id}")
        @Operation(summary = "Exclui uma combinação sem vínculo com vendas (senão 409: desative-a)")
        public ResponseEntity<Void> excluir(@PathVariable Long id) {
            servico.excluirCombinacao(id);
            return ResponseEntity.noContent().build();
        }
    }

    @RestController
    @RequestMapping("/api/adicionais")
    @Tag(name = "Catálogo", description = "Adicionais por categoria: FRUTA, CALDA, ACOMPANHAMENTO")
    public static class AdicionalController {

        private final CatalogoService servico;

        public AdicionalController(CatalogoService servico) {
            this.servico = servico;
        }

        @GetMapping
        @Operation(summary = "Lista adicionais", description = "Filtros opcionais ?categoria= e ?ativo=")
        public List<AdicionalResponse> listar(@RequestParam(required = false) CategoriaAdicional categoria,
                                              @RequestParam(required = false) Boolean ativo) {
            return servico.listarAdicionais(categoria, ativo);
        }

        @GetMapping("/{id}")
        @Operation(summary = "Consulta um adicional")
        public AdicionalResponse buscar(@PathVariable Long id) {
            return servico.buscarAdicional(id);
        }

        @PostMapping
        @Operation(summary = "Cria um adicional")
        public ResponseEntity<AdicionalResponse> criar(@Valid @RequestBody AdicionalRequest req) {
            AdicionalResponse criado = servico.criarAdicional(req);
            return ResponseEntity.created(URI.create("/api/adicionais/" + criado.id())).body(criado);
        }

        @PutMapping("/{id}")
        @Operation(summary = "Altera um adicional (inclusive ativo/inativo)")
        public AdicionalResponse atualizar(@PathVariable Long id, @Valid @RequestBody AdicionalRequest req) {
            return servico.atualizarAdicional(id, req);
        }

        @DeleteMapping("/{id}")
        @Operation(summary = "Exclui um adicional sem vínculo com vendas (senão 409: desative-o)")
        public ResponseEntity<Void> excluir(@PathVariable Long id) {
            servico.excluirAdicional(id);
            return ResponseEntity.noContent().build();
        }
    }

    @RestController
    @RequestMapping("/api/cardapio")
    @Tag(name = "Pedidos", description = "Cardápio ativo para o balcão")
    public static class CardapioController {

        private final CardapioService servico;

        public CardapioController(CardapioService servico) {
            this.servico = servico;
        }

        @GetMapping
        @Operation(summary = "Cardápio: somente itens ativos, adicionais agrupados por categoria")
        public CardapioResponse obter() {
            return servico.obter();
        }
    }
}
