package br.com.acainocaixa.exception;

import java.util.List;

import br.com.acainocaixa.dto.erro.CampoErro;
import org.springframework.http.HttpStatus;

/**
 * Erro de negócio com status HTTP definido pela regra violada:
 * 400 validação, 404 inexistente, 409 conflito/integridade, 422 regra de negócio.
 */
public class ErroNegocio extends RuntimeException {

    private final HttpStatus status;
    private final List<CampoErro> campos;

    public ErroNegocio(HttpStatus status, String mensagem, List<CampoErro> campos) {
        super(mensagem);
        this.status = status;
        this.campos = campos == null ? List.of() : List.copyOf(campos);
    }

    public HttpStatus getStatus() {
        return status;
    }

    public List<CampoErro> getCampos() {
        return campos;
    }

    public static ErroNegocio naoEncontrado(String mensagem) {
        return new ErroNegocio(HttpStatus.NOT_FOUND, mensagem, null);
    }

    public static ErroNegocio conflito(String mensagem) {
        return new ErroNegocio(HttpStatus.CONFLICT, mensagem, null);
    }

    public static ErroNegocio regra(String mensagem) {
        return new ErroNegocio(HttpStatus.UNPROCESSABLE_ENTITY, mensagem, null);
    }

    public static ErroNegocio validacao(String mensagem, List<CampoErro> campos) {
        return new ErroNegocio(HttpStatus.BAD_REQUEST, mensagem, campos);
    }

    public static ErroNegocio validacao(String campo, String mensagem) {
        return validacao("Dados inválidos.", List.of(new CampoErro(campo, mensagem)));
    }
}
