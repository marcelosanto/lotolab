import { DrawRecord, HistoricalSummary, ModalityId, NumberStat } from '../types/lottery';
import {
  countEvenNumbers,
  getMaxConsecutiveRun,
  MODALITIES,
  sumNumbers,
} from './lotteryConfig';

export const RECENT_WINDOW_SIZE = 30;

export function calculateStatistics(
  modality: ModalityId,
  draws: DrawRecord[]
): {
  stats: NumberStat[];
  summary: HistoricalSummary;
} {
  const config = MODALITIES[modality];
  const totalDraws = draws.length;
  const recentWindow = Math.min(RECENT_WINDOW_SIZE, totalDraws);
  const recentStartIndex = Math.max(0, totalDraws - recentWindow);

  const totalCounts = new Map<number, number>();
  const recentCounts = new Map<number, number>();
  const lastSeenIndex = new Map<number, number>();

  for (let n = 1; n <= config.maxNumber; n += 1) {
    totalCounts.set(n, 0);
    recentCounts.set(n, 0);
    lastSeenIndex.set(n, -1);
  }

  let sumOfSums = 0;
  let minSum = totalDraws > 0 ? Number.POSITIVE_INFINITY : 0;
  let maxSum = 0;
  let sumEven = 0;
  let sumConsecutive = 0;
  let sumRepeat = 0;
  let prevSet: Set<number> | null = null;

  for (let i = 0; i < totalDraws; i += 1) {
    const draw = draws[i];
    const drawSum = sumNumbers(draw.numbers);
    sumOfSums += drawSum;
    if (drawSum < minSum) minSum = drawSum;
    if (drawSum > maxSum) maxSum = drawSum;
    sumEven += countEvenNumbers(draw.numbers);
    sumConsecutive += getMaxConsecutiveRun(draw.numbers);

    if (prevSet) {
      let rep = 0;
      for (const n of draw.numbers) {
        if (prevSet.has(n)) rep += 1;
      }
      sumRepeat += rep;
    }
    prevSet = new Set(draw.numbers);

    for (const n of draw.numbers) {
      totalCounts.set(n, (totalCounts.get(n) ?? 0) + 1);
      if (i >= recentStartIndex) {
        recentCounts.set(n, (recentCounts.get(n) ?? 0) + 1);
      }
      lastSeenIndex.set(n, i);
    }
  }

  const rawList = Array.from({ length: config.maxNumber }, (_, idx) => {
    const number = idx + 1;
    const totalFreq = totalCounts.get(number) ?? 0;
    const recentFreq = recentCounts.get(number) ?? 0;
    const seenIdx = lastSeenIndex.get(number) ?? -1;
    const currentDelay =
      totalDraws === 0 ? 0 : seenIdx === -1 ? totalDraws : totalDraws - 1 - seenIdx;

    return { number, totalFreq, recentFreq, currentDelay };
  });

  const minTotal = Math.min(...rawList.map((s) => s.totalFreq));
  const maxTotal = Math.max(...rawList.map((s) => s.totalFreq));
  const minRecent = Math.min(...rawList.map((s) => s.recentFreq));
  const maxRecent = Math.max(...rawList.map((s) => s.recentFreq));
  const minDelay = Math.min(...rawList.map((s) => s.currentDelay));
  const maxDelay = Math.max(...rawList.map((s) => s.currentDelay));

  const normalize = (value: number, min: number, max: number): number => {
    if (max === min) return 0.5;
    return (value - min) / (max - min);
  };

  const stats: NumberStat[] = rawList.map((item) => {
    const totalNorm = normalize(item.totalFreq, minTotal, maxTotal);
    const recentNorm = normalize(item.recentFreq, minRecent, maxRecent);
    const delayNorm = normalize(item.currentDelay, minDelay, maxDelay);
    const hybridScore = 0.4 * totalNorm + 0.35 * recentNorm + 0.25 * delayNorm;

    return {
      ...item,
      totalNorm,
      recentNorm,
      delayNorm,
      hybridScore,
    };
  });

  const latestDraw = totalDraws > 0 ? draws[totalDraws - 1] : null;
  const repeatDenom = Math.max(1, totalDraws - 1);

  return {
    stats,
    summary: {
      totalDraws,
      recentWindow,
      latestDraw,
      avgSum: totalDraws > 0 ? Math.round(sumOfSums / totalDraws) : 0,
      minSum,
      maxSum,
      avgEven: totalDraws > 0 ? Number((sumEven / totalDraws).toFixed(1)) : 0,
      avgConsecutive: totalDraws > 0 ? Number((sumConsecutive / totalDraws).toFixed(1)) : 0,
      avgRepeatLast: totalDraws > 1 ? Number((sumRepeat / repeatDenom).toFixed(1)) : 0,
    },
  };
}
