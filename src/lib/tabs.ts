/**
 * Move o foco de um tablist horizontal seguindo o padrão ARIA: setas circulam
 * entre os itens, Home/End vão para os extremos. Retorna `null` para teclas
 * que não são de navegação, permitindo ao chamador ignorar o evento.
 */
export function moveTabFocus<T extends string>(
  ids: readonly T[],
  current: T,
  key: string,
): T | null {
  if (ids.length === 0) return null;
  const index = ids.indexOf(current);
  if (index < 0) return null;
  if (key === "ArrowRight") return ids[(index + 1) % ids.length];
  if (key === "ArrowLeft") return ids[(index - 1 + ids.length) % ids.length];
  if (key === "Home") return ids[0];
  if (key === "End") return ids[ids.length - 1];
  return null;
}
