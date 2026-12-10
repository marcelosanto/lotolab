export function binomial(n: number, k: number): number {
  if (k < 0 || k > n) return 0;
  if (k === 0 || k === n) return 1;
  const r = Math.min(k, n - k);
  let res = 1;
  for (let i = 1; i <= r; i += 1) {
    res = Math.round((res * (n - r + i)) / i);
  }
  return res;
}

export function* enumerateCombinations<T>(
  items: T[], size: number, start = 0, selected: T[] = [],
): Generator<T[]> {
  if (selected.length === size) {
    yield [...selected];
    return;
  }

  const remaining = size - selected.length;
  for (let index = start; index <= items.length - remaining; index += 1) {
    selected.push(items[index]);
    yield* enumerateCombinations(items, size, index + 1, selected);
    selected.pop();
  }
}
