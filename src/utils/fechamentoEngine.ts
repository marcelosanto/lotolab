import {
  DrawRecord,
  FilterConfig,
  GeneratedGame,
  ModalityId,
  NumberStat,
} from '../types/lottery';
import {
  countEvenNumbers,
  formatCanonicalSignature,
  getMaxConsecutiveRun,
  MODALITIES,
  sumNumbers,
} from './lotteryConfig';

import { binomial } from './combinations';

function generateIndexCombinations(
  poolLen: number,
  choose: number,
  limit: number
): number[][] {
  const result: number[][] = [];
  const current = new Array<number>(choose);

  function backtrack(start: number, depth: number) {
    if (result.length >= limit) return;
    if (depth === choose) {
      result.push([...current]);
      return;
    }
    const maxStart = poolLen - (choose - depth);
    for (let i = start; i <= maxStart; i += 1) {
      current[depth] = i;
      backtrack(i + 1, depth + 1);
      if (result.length >= limit) return;
    }
  }

  backtrack(0, 0);
  return result;
}

function generateBitmaskCombinations(
  poolLen: number,
  choose: number,
  limit: number
): number[] {
  const result: number[] = [];

  function backtrack(start: number, depth: number, mask: number) {
    if (result.length >= limit) return;
    if (depth === choose) {
      result.push(mask);
      return;
    }
    const maxStart = poolLen - (choose - depth);
    for (let i = start; i <= maxStart; i += 1) {
      backtrack(i + 1, depth + 1, mask | (1 << i));
      if (result.length >= limit) return;
    }
  }

  backtrack(0, 0, 0);
  return result;
}

function sampleDistinctCombinations(
  poolLen: number,
  choose: number,
  targetCount: number
): number[][] {
  const seen = new Set<number>();
  const result: number[][] = [];
  const indices = Array.from({ length: poolLen }, (_, i) => i);
  let attempts = 0;
  const maxAttempts = targetCount * 8;

  while (result.length < targetCount && attempts < maxAttempts) {
    attempts += 1;
    // Partial Fisher-Yates
    for (let i = 0; i < choose; i += 1) {
      const j = i + Math.floor(Math.random() * (poolLen - i));
      const tmp = indices[i];
      indices[i] = indices[j];
      indices[j] = tmp;
    }
    const chosen = indices.slice(0, choose).sort((a, b) => a - b);
    let mask = 0;
    for (const idx of chosen) mask |= 1 << idx;
    if (!seen.has(mask)) {
      seen.add(mask);
      result.push(chosen);
    }
  }

  return result;
}

function sampleDistinctBitmasks(
  poolLen: number,
  choose: number,
  targetCount: number
): number[] {
  const seen = new Set<number>();
  const result: number[] = [];
  const indices = Array.from({ length: poolLen }, (_, i) => i);
  let attempts = 0;
  const maxAttempts = targetCount * 8;

  while (result.length < targetCount && attempts < maxAttempts) {
    attempts += 1;
    for (let i = 0; i < choose; i += 1) {
      const j = i + Math.floor(Math.random() * (poolLen - i));
      const tmp = indices[i];
      indices[i] = indices[j];
      indices[j] = tmp;
    }
    let mask = 0;
    for (let i = 0; i < choose; i += 1) {
      mask |= 1 << indices[i];
    }
    if (!seen.has(mask)) {
      seen.add(mask);
      result.push(mask);
    }
  }

  return result;
}

export interface FechamentoOptions {
  modality: ModalityId;
  poolNumbers: number[];
  guarantee: number;
  maxGames: number | null;
  applyFilters: boolean;
  filters: FilterConfig;
  stats: NumberStat[];
  draws: DrawRecord[];
  savedSignatures: Set<string>;
}

export interface FechamentoOutcome {
  games: GeneratedGame[];
  totalCombinationsFull: number;
  totalTargetSubsets: number;
  evaluatedTargetSubsets: number;
  coveredSubsets: number;
  coveragePercent: number;
  isExactCoverage: boolean;
  evaluatedCandidates: number;
  rejectedByFilters: number;
  rejectedBySaved: number;
  notice?: string;
}

const MAX_EXACT_SUBSETS = 12000;
const MAX_EXACT_CANDIDATES = 4500;

export function runFechamentoSetCover(options: FechamentoOptions): FechamentoOutcome {
  const {
    modality,
    poolNumbers,
    guarantee,
    maxGames,
    applyFilters,
    filters,
    stats,
    draws,
    savedSignatures,
  } = options;

  const config = MODALITIES[modality];
  const k = config.pickCount;
  const sortedPool = Array.from(new Set(poolNumbers)).sort((a, b) => a - b);
  const n = sortedPool.length;

  const totalCombinationsFull = binomial(n, k);
  const totalTargetSubsets = binomial(n, guarantee);

  if (n <= k) {
    return {
      games: [],
      totalCombinationsFull,
      totalTargetSubsets,
      evaluatedTargetSubsets: 0,
      coveredSubsets: 0,
      coveragePercent: 0,
      isExactCoverage: true,
      evaluatedCandidates: 0,
      rejectedByFilters: 0,
      rejectedBySaved: 0,
      notice: `Selecione pelo menos ${k + 1} dezenas no pool para realizar um fechamento de ${config.name}.`,
    };
  }

  if (n > 22) {
    return {
      games: [],
      totalCombinationsFull,
      totalTargetSubsets,
      evaluatedTargetSubsets: 0,
      coveredSubsets: 0,
      coveragePercent: 0,
      isExactCoverage: false,
      evaluatedCandidates: 0,
      rejectedByFilters: 0,
      rejectedBySaved: 0,
      notice: 'Para manter o cálculo rápido no navegador, utilize no máximo 22 dezenas no pool de fechamento.',
    };
  }

  const statByNumber = new Map<number, NumberStat>();
  for (const s of stats) statByNumber.set(s.number, s);

  const hasDraws = draws.length > 0;
  const latestDrawNumbers = hasDraws ? new Set(draws[draws.length - 1].numbers) : null;
  const historicalSignatures = new Set(draws.map((d) => d.signature));

  // 1. Build target subsets of size `guarantee`
  const useExactSubsets = totalTargetSubsets <= MAX_EXACT_SUBSETS;
  const targetSubsetMasks = useExactSubsets
    ? generateBitmaskCombinations(n, guarantee, MAX_EXACT_SUBSETS)
    : sampleDistinctBitmasks(n, guarantee, MAX_EXACT_SUBSETS);

  const subsetMaskToId = new Map<number, number>();
  for (let i = 0; i < targetSubsetMasks.length; i += 1) {
    subsetMaskToId.set(targetSubsetMasks[i], i);
  }

  // 2. Build candidate tickets of size `k`
  const useExactCandidates = totalCombinationsFull <= MAX_EXACT_CANDIDATES;
  const rawCandidateIndices = useExactCandidates
    ? generateIndexCombinations(n, k, MAX_EXACT_CANDIDATES)
    : sampleDistinctCombinations(n, k, MAX_EXACT_CANDIDATES);

  interface CandidateTicket {
    numbers: number[];
    signature: string;
    sum: number;
    evenCount: number;
    maxConsecutive: number;
    repeatedFromLast: number;
    avgHybridScore: number;
    coveredIds: number[];
  }

  const candidates: CandidateTicket[] = [];
  let rejectedByFilters = 0;
  let rejectedBySaved = 0;

  // Precompute sub-combinations of `guarantee` indices out of `k` positions
  const subPositions = generateIndexCombinations(k, guarantee, binomial(k, guarantee));

  for (const idxCombo of rawCandidateIndices) {
    const numbers = idxCombo.map((idx) => sortedPool[idx]);
    const signature = formatCanonicalSignature(numbers);

    if (
      savedSignatures.has(signature) ||
      (applyFilters && filters.avoidHistoricalExact && historicalSignatures.has(signature))
    ) {
      rejectedBySaved += 1;
      continue;
    }

    const sum = sumNumbers(numbers);
    const evenCount = countEvenNumbers(numbers);
    const maxConsecutive = getMaxConsecutiveRun(numbers);
    let repeatedFromLast = 0;
    if (latestDrawNumbers) {
      for (const num of numbers) {
        if (latestDrawNumbers.has(num)) repeatedFromLast += 1;
      }
    }

    if (applyFilters) {
      if (sum < filters.sumMin || sum > filters.sumMax) {
        rejectedByFilters += 1;
        continue;
      }
      if (evenCount < filters.evenMin || evenCount > filters.evenMax) {
        rejectedByFilters += 1;
        continue;
      }
      if (maxConsecutive > filters.maxConsecutive) {
        rejectedByFilters += 1;
        continue;
      }
      if (
        latestDrawNumbers &&
        (repeatedFromLast < filters.repeatMin || repeatedFromLast > filters.repeatMax)
      ) {
        rejectedByFilters += 1;
        continue;
      }
    }

    // Map which target subset IDs this candidate covers
    const coveredIds: number[] = [];
    for (const posTuple of subPositions) {
      let subMask = 0;
      for (const pos of posTuple) {
        subMask |= 1 << idxCombo[pos];
      }
      const subId = subsetMaskToId.get(subMask);
      if (subId !== undefined) {
        coveredIds.push(subId);
      }
    }

    let scoreSum = 0;
    for (const num of numbers) {
      scoreSum += statByNumber.get(num)?.hybridScore ?? 0.5;
    }

    candidates.push({
      numbers,
      signature,
      sum,
      evenCount,
      maxConsecutive,
      repeatedFromLast,
      avgHybridScore: scoreSum / k,
      coveredIds,
    });
  }

  if (candidates.length === 0) {
    return {
      games: [],
      totalCombinationsFull,
      totalTargetSubsets,
      evaluatedTargetSubsets: targetSubsetMasks.length,
      coveredSubsets: 0,
      coveragePercent: 0,
      isExactCoverage: useExactSubsets,
      evaluatedCandidates: rawCandidateIndices.length,
      rejectedByFilters,
      rejectedBySaved,
      notice:
        'Nenhum bilhete candidato dentro do pool selecionado passou pelos filtros combinatórios e pelo bloqueio anti-repetição. Tente desativar os filtros combinatórios ou ampliar o pool.',
    };
  }

  // 3. Greedy Set Cover
  const totalEvaluated = targetSubsetMasks.length;
  const coveredFlag = new Uint8Array(totalEvaluated);
  const candidateIdsBySubset = Array.from({ length: totalEvaluated }, () => [] as number[]);
  const gains = Int32Array.from(candidates, ({ coveredIds }, candidateId) => {
    for (const subsetId of coveredIds) candidateIdsBySubset[subsetId].push(candidateId);
    return coveredIds.length;
  });

  const selectedGames: GeneratedGame[] = [];
  let coveredCount = 0;
  const hardLimit = maxGames ?? candidates.length;
  const nowIso = new Date().toISOString();

  while (coveredCount < totalEvaluated && selectedGames.length < hardLimit) {
    let bestIdx = -1;
    let bestGain = 0;
    let bestTieScore = -1;

    for (let c = 0; c < candidates.length; c += 1) {
      const gain = gains[c];
      const cand = candidates[c];

      if (
        gain > bestGain ||
        (gain > 0 && gain === bestGain && cand.avgHybridScore > bestTieScore)
      ) {
        bestGain = gain;
        bestIdx = c;
        bestTieScore = cand.avgHybridScore;
      }
    }

    if (bestIdx === -1 || bestGain === 0) {
      break;
    }

    const chosen = candidates[bestIdx];
    for (const id of chosen.coveredIds) {
      if (coveredFlag[id] === 0) {
        coveredFlag[id] = 1;
        coveredCount += 1;
        for (const candidateId of candidateIdsBySubset[id]) gains[candidateId] -= 1;
      }
    }

    selectedGames.push({
      id: `${modality}-fech-${Date.now()}-${selectedGames.length}-${Math.random().toString(36).slice(2, 6)}`,
      modality,
      numbers: chosen.numbers,
      signature: chosen.signature,
      strategy: 'fechamento',
      sum: chosen.sum,
      evenCount: chosen.evenCount,
      oddCount: chosen.numbers.length - chosen.evenCount,
      maxConsecutive: chosen.maxConsecutive,
      repeatedFromLast: chosen.repeatedFromLast,
      createdAt: nowIso,
      newlyCoveredCount: bestGain,
    });
  }

  const coveragePercent =
    totalEvaluated > 0
      ? coveredCount === totalEvaluated
        ? 100
        : Math.min(99.9, Number(((coveredCount / totalEvaluated) * 100).toFixed(1)))
      : 0;

  let notice: string | undefined;
  if (coveragePercent < 100) {
    if (maxGames !== null && selectedGames.length >= maxGames) {
      notice = `Limite de ${maxGames} jogos atingido com ${coveragePercent}% dos subconjuntos avaliados cobertos.`;
    } else if (applyFilters && rejectedByFilters > 0) {
      notice = `Cobertura parou em ${coveragePercent}% dos subconjuntos avaliados. Os filtros rejeitaram ${rejectedByFilters} candidatos.`;
    }
  }

  return {
    games: selectedGames,
    totalCombinationsFull,
    totalTargetSubsets,
    evaluatedTargetSubsets: totalEvaluated,
    coveredSubsets: coveredCount,
    coveragePercent,
    isExactCoverage: useExactSubsets,
    evaluatedCandidates: rawCandidateIndices.length,
    rejectedByFilters,
    rejectedBySaved,
    notice,
  };
}
