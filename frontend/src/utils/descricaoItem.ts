/** Descrição do item para a revisão do pedido, ex.: "Açaí 500 ml + Banana, Granola". */
export function descreverItem(item: { base: string; volumeMl: number; adicionais: { nome: string }[] }): string {
  const base = `${item.base} ${item.volumeMl} ml`;
  if (item.adicionais.length === 0) {
    return base;
  }
  return `${base} + ${item.adicionais.map((a) => a.nome).join(', ')}`;
}
