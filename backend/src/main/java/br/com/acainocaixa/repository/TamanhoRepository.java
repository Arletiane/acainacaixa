package br.com.acainocaixa.repository;

import br.com.acainocaixa.model.Tamanho;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TamanhoRepository extends JpaRepository<Tamanho, Long> {

    boolean existsByVolumeMl(Integer volumeMl);

    boolean existsByVolumeMlAndIdNot(Integer volumeMl, Long id);
}
