export interface SiblingSortItem {
  sheetOrder: number;
  year?: number;
}

export function orderSiblings<T extends SiblingSortItem>(items: T[]): T[] {
  const inSheetOrder = [...items].sort((a, b) => a.sheetOrder - b.sheetOrder);
  const dated = inSheetOrder.filter((s) => s.year !== undefined);
  if (dated.length === 0) return inSheetOrder;
  const byYear = [...dated].sort((a, b) => a.year! - b.year! || a.sheetOrder - b.sheetOrder);
  let next = 0;
  return inSheetOrder.map((s) => (s.year === undefined ? s : byYear[next++]));
}
