-- Esquema inicial do Açaí no Caixa (MySQL 8).
-- Valores monetários: NUMERIC(10,2), arredondamento HALF_UP na aplicação, escala 2.
-- Datas: DATETIME(6) em UTC (a conexão JDBC e o Hibernate usam UTC; a interface exibe em America/Sao_Paulo).
-- Motor InnoDB (padrão do MySQL 8): obrigatório para chaves estrangeiras e CHECK aplicado.

CREATE TABLE base (
    id     BIGINT        AUTO_INCREMENT PRIMARY KEY,
    nome   VARCHAR(50)   NOT NULL,
    ativo  BOOLEAN       NOT NULL DEFAULT TRUE,
    CONSTRAINT uq_base_nome UNIQUE (nome)
) ENGINE=InnoDB;

CREATE TABLE tamanho (
    id         BIGINT   AUTO_INCREMENT PRIMARY KEY,
    volume_ml  INTEGER  NOT NULL,
    ativo      BOOLEAN  NOT NULL DEFAULT TRUE,
    CONSTRAINT uq_tamanho_volume UNIQUE (volume_ml),
    CONSTRAINT ck_tamanho_volume_positivo CHECK (volume_ml > 0)
) ENGINE=InnoDB;

-- Resolve o N:N entre base e tamanho e guarda o preço da combinação.
CREATE TABLE base_tamanho (
    id          BIGINT        AUTO_INCREMENT PRIMARY KEY,
    base_id     BIGINT        NOT NULL,
    tamanho_id  BIGINT        NOT NULL,
    preco       NUMERIC(10,2) NOT NULL,
    ativo       BOOLEAN       NOT NULL DEFAULT TRUE,
    CONSTRAINT uq_base_tamanho_par UNIQUE (base_id, tamanho_id),
    CONSTRAINT ck_base_tamanho_preco CHECK (preco >= 0),
    CONSTRAINT fk_base_tamanho_base FOREIGN KEY (base_id) REFERENCES base (id),
    CONSTRAINT fk_base_tamanho_tamanho FOREIGN KEY (tamanho_id) REFERENCES tamanho (id)
) ENGINE=InnoDB;
CREATE INDEX ix_base_tamanho_tamanho ON base_tamanho (tamanho_id);

CREATE TABLE adicional (
    id         BIGINT        AUTO_INCREMENT PRIMARY KEY,
    nome       VARCHAR(60)   NOT NULL,
    categoria  VARCHAR(20)   NOT NULL,
    preco      NUMERIC(10,2) NOT NULL,
    ativo      BOOLEAN       NOT NULL DEFAULT TRUE,
    CONSTRAINT uq_adicional_nome UNIQUE (nome),
    CONSTRAINT ck_adicional_categoria CHECK (categoria IN ('FRUTA', 'CALDA', 'ACOMPANHAMENTO')),
    CONSTRAINT ck_adicional_preco CHECK (preco >= 0)
) ENGINE=InnoDB;
CREATE INDEX ix_adicional_categoria ON adicional (categoria);

-- versao: controle de concorrência otimista (@Version). Incrementa a cada alteração do pedido.
CREATE TABLE pedido (
    id                BIGINT        AUTO_INCREMENT PRIMARY KEY,
    status            VARCHAR(10)   NOT NULL,
    aberto_em         DATETIME(6)   NOT NULL,
    pago_em           DATETIME(6),
    forma_pagamento   VARCHAR(10),
    valor_total       NUMERIC(10,2) NOT NULL DEFAULT 0,
    versao            BIGINT        NOT NULL DEFAULT 0,
    CONSTRAINT ck_pedido_status CHECK (status IN ('ABERTO', 'PAGO')),
    CONSTRAINT ck_pedido_forma CHECK (forma_pagamento IN ('DINHEIRO', 'PIX', 'CARTAO')),
    CONSTRAINT ck_pedido_valor_total CHECK (valor_total >= 0),
    CONSTRAINT ck_pedido_estado CHECK (
        (status = 'ABERTO' AND pago_em IS NULL AND forma_pagamento IS NULL)
        OR
        (status = 'PAGO' AND pago_em IS NOT NULL AND forma_pagamento IS NOT NULL)
    )
) ENGINE=InnoDB;
CREATE INDEX ix_pedido_pago_em ON pedido (pago_em);
CREATE INDEX ix_pedido_status ON pedido (status);

CREATE TABLE item_pedido (
    id                       BIGINT        AUTO_INCREMENT PRIMARY KEY,
    pedido_id                BIGINT        NOT NULL,
    base_tamanho_id          BIGINT        NOT NULL,
    quantidade               INTEGER       NOT NULL,
    preco_base_aplicado      NUMERIC(10,2) NOT NULL,
    valor_unitario_aplicado  NUMERIC(10,2) NOT NULL,
    CONSTRAINT ck_item_quantidade CHECK (quantidade >= 1),
    CONSTRAINT ck_item_preco_base CHECK (preco_base_aplicado >= 0),
    CONSTRAINT ck_item_valor_unitario CHECK (valor_unitario_aplicado >= 0),
    CONSTRAINT fk_item_pedido_pedido FOREIGN KEY (pedido_id) REFERENCES pedido (id) ON DELETE CASCADE,
    CONSTRAINT fk_item_pedido_base_tamanho FOREIGN KEY (base_tamanho_id) REFERENCES base_tamanho (id)
) ENGINE=InnoDB;
CREATE INDEX ix_item_pedido_pedido ON item_pedido (pedido_id);
CREATE INDEX ix_item_pedido_base_tamanho ON item_pedido (base_tamanho_id);

-- Entidade associativa: guarda o preço do adicional no momento da venda.
CREATE TABLE item_adicional (
    item_id        BIGINT        NOT NULL,
    adicional_id   BIGINT        NOT NULL,
    preco_aplicado NUMERIC(10,2) NOT NULL,
    CONSTRAINT pk_item_adicional PRIMARY KEY (item_id, adicional_id),
    CONSTRAINT ck_item_adicional_preco CHECK (preco_aplicado >= 0),
    CONSTRAINT fk_item_adicional_item FOREIGN KEY (item_id) REFERENCES item_pedido (id) ON DELETE CASCADE,
    CONSTRAINT fk_item_adicional_adicional FOREIGN KEY (adicional_id) REFERENCES adicional (id)
) ENGINE=InnoDB;
CREATE INDEX ix_item_adicional_adicional ON item_adicional (adicional_id);
