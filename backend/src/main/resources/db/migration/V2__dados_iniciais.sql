-- Dados iniciais de demonstração (proposta, seção 5, e enunciado do professor).

INSERT INTO base (nome, ativo) VALUES
    ('Açaí', TRUE),
    ('Cupuaçu', TRUE);

INSERT INTO tamanho (volume_ml, ativo) VALUES
    (300, TRUE),
    (500, TRUE),
    (700, TRUE);

-- Açaí: 300 ml R$ 12,00 | 500 ml R$ 16,00 | 700 ml R$ 20,00
-- Cupuaçu: 300 ml R$ 13,00 | 500 ml R$ 17,00 | 700 ml R$ 21,00
INSERT INTO base_tamanho (base_id, tamanho_id, preco, ativo)
SELECT b.id, t.id, v.preco, TRUE
FROM (
    SELECT 'Açaí' AS nome_base, 300 AS volume, 12.00 AS preco
    UNION ALL SELECT 'Açaí', 500, 16.00
    UNION ALL SELECT 'Açaí', 700, 20.00
    UNION ALL SELECT 'Cupuaçu', 300, 13.00
    UNION ALL SELECT 'Cupuaçu', 500, 17.00
    UNION ALL SELECT 'Cupuaçu', 700, 21.00
) AS v
JOIN base b ON b.nome = v.nome_base
JOIN tamanho t ON t.volume_ml = v.volume;

INSERT INTO adicional (nome, categoria, preco, ativo) VALUES
    ('Banana', 'FRUTA', 2.00, TRUE),
    ('Morango', 'FRUTA', 3.00, TRUE),
    ('Kiwi', 'FRUTA', 3.50, TRUE),
    ('Leite condensado', 'CALDA', 2.50, TRUE),
    ('Calda de chocolate', 'CALDA', 2.50, TRUE),
    ('Mel', 'CALDA', 2.00, TRUE),
    ('Granola', 'ACOMPANHAMENTO', 1.50, TRUE),
    ('Paçoca', 'ACOMPANHAMENTO', 2.00, TRUE),
    ('Leite em pó', 'ACOMPANHAMENTO', 2.00, TRUE);
