import {
  DrawRecord,
  FilterConfig,
  GeneratedGame,
  ModalityId,
  NumberStat,
  StrategyId,
} from '../types/lottery';
import {
  countEvenNumbers,
  formatCanonicalSignature,
  getMaxConsecutiveRun,
  MODALITIES,
  sumNumbers,
} from './lotteryConfig';

export interface GenerationOptions {
  modality: ModalityId;
  count: number;
  strategy: StrategyId;
  filters: FilterConfig;
  stats: NumberStat[];
  draws: DrawRecord[];
  savedSignatures: Set<string>;
}

export interface GenerationOutcome {
  games: GeneratedGame[];
  rejectedDuplicates: number;
  rejectedFilters: number;
  warning?: string;
}

function getStrategyWeight(stat: NumberStat, strategy: StrategyId, hasDraws: boolean): number {
  if (!hasDraws || strategy === 'aleatorio') {
    return 1;
  }
  switch (strategy) {
    case 'hibrido':
      return 0.2 + stat.hybridScore * 1.8;
    case 'quentes':
      return 0.2 + (0.55 * stat.totalNorm + 0.45 * stat.recentNorm) * 2.0;
    case 'atrasados':
      return 0.2 + stat.delayNorm * 2.2;
    default:
      return 1;
  }
}

function pickWeightedWithoutReplacement(
  candidates: Array<{ number: number; weight: number }>,
  amount: number
): number[] {
  const pool = candidates.map((c) => ({ ...c }));
  const picked: number[] = [];

  for (let i = 0; i < amount && pool.length > 0; i += 1) {
    const totalWeight = pool.reduce((acc, item) => acc + item.weight, 0);
    let threshold = Math.random() * totalWeight;
    let chosenIdx = pool.length - 1;

    for (let j = 0; j < pool.length; j += 1) {
      threshold -= pool[j].weight;
      if (threshold <= 0) {
        chosenIdx = j;
        break;
      }
    }

    picked.push(pool[chosenIdx].number);
    pool.splice(chosenIdx, 1);
  }

  return picked;
}

export function generateGames(options: GenerationOptions): GenerationOutcome {
  const { modality, count, strategy, filters, stats, draws, savedSignatures } = options;
  const config = MODALITIES[modality];

  const excludedSet = new Set(filters.excludedNumbers);
  const fixedValid = Array.from(
    new Set(
      filters.fixedNumbers.filter(
        (n) => n >= 1 && n <= config.maxNumber && !excludedSet.has(n)
      )
    )
  );

  if (fixedValid.length > config.pickCount) {
    return {
      games: [],
      rejectedDuplicates: 0,
      rejectedFilters: 0,
      warning: `Você marcou ${fixedValid.length} dezenas fixas, mas ${config.name} permite no máximo ${config.pickCount}.`,
    };
  }

  const fixedSet = new Set(fixedValid);
  const remainingNeeded = config.pickCount - fixedValid.length;
  const hasDraws = draws.length > 0;

  const candidatePool = stats
    .filter((s) => !fixedSet.has(s.number) && !excludedSet.has(s.number))
    .map((s) => ({
      number: s.number,
      weight: getStrategyWeight(s, strategy, hasDraws),
    }));

  if (candidatePool.length < remainingNeeded) {
    return {
      games: [],
      rejectedDuplicates: 0,
      rejectedFilters: 0,
      warning: 'Poucas dezenas disponíveis após aplicar exclusões. Reduza as dezenas excluídas.',
    };
  }

  const latestDrawNumbers = hasDraws ? new Set(draws[draws.length - 1].numbers) : null;
  const historicalSignatures = new Set(draws.map((d) => d.signature));
  const batchSignatures = new Set<string>();

  const generated: GeneratedGame[] = [];
  let rejectedDuplicates = 0;
  let rejectedFilters = 0;

  const maxTotalAttempts = Math.max(4000, count * 1200);
  let attempts = 0;

  while (generated.length < count && attempts < maxTotalAttempts) {
    attempts += 1;

    const chosenRest =
      remainingNeeded > 0
        ? pickWeightedWithoutReplacement(candidatePool, remainingNeeded)
        : [];
    const numbers = [...fixedValid, ...chosenRest].sort((a, b) => a - b);

    const sum = sumNumbers(numbers);
    if (sum < filters.sumMin || sum > filters.sumMax) {
      rejectedFilters += 1;
      continue;
    }

    const evenCount = countEvenNumbers(numbers);
    if (evenCount < filters.evenMin || evenCount > filters.evenMax) {
      rejectedFilters += 1;
      continue;
    }

    const maxConsecutive = getMaxConsecutiveRun(numbers);
    if (maxConsecutive > filters.maxConsecutive) {
      rejectedFilters += 1;
      continue;
    }

    let repeatedFromLast = 0;
    if (latestDrawNumbers) {
      for (const n of numbers) {
        if (latestDrawNumbers.has(n)) repeatedFromLast += 1;
      }
      if (repeatedFromLast < filters.repeatMin || repeatedFromLast > filters.repeatMax) {
        rejectedFilters += 1;
        continue;
      }
    }

    const signature = formatCanonicalSignature(numbers);

    if (
      savedSignatures.has(signature) ||
      batchSignatures.has(signature) ||
      (filters.avoidHistoricalExact && historicalSignatures.has(signature))
    ) {
      rejectedDuplicates += 1;
      continue;
    }

    batchSignatures.add(signature);
    generated.push({
      id: `${modality}-${Date.now()}-${generated.length}-${Math.random().toString(36).slice(2, 7)}`,
      modality,
      numbers,
      signature,
      strategy,
      sum,
      evenCount,
      oddCount: numbers.length - evenCount,
      maxConsecutive,
      repeatedFromLast,
      createdAt: new Date().toISOString(),
    });
  }

  let warning: string | undefined;
  if (generated.length < count) {
    warning =
      generated.length === 0
        ? 'Nenhuma combinação atendeu todos os filtros combinatórios e o bloqueio anti-repetição. Tente ampliar a faixa de soma, pares/ímpares ou repetições.'
        : `Foram gerados ${generated.length} de ${count} jogos solicitados antes de atingir o limite de tentativas dos filtros atuais.`;
  }

  return {
    games: generated,
    rejectedDuplicates,
    rejectedFilters,
    warning,
  };
}
