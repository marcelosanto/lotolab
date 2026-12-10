import { FilterConfig, ModalityConfig, ModalityId, StrategyId } from '../types/lottery';

export const MODALITIES: Record<ModalityId, ModalityConfig> = {
  lotofacil: {
    id: 'lotofacil',
    name: 'Lotofácil',
    shortName: 'Lotofácil',
    excelPath: './planilhas/lotofacil.xlsx',
    maxNumber: 25,
    pickCount: 15,
    gridCols: 5,
    storageKey: 'loteria_salvos_lotofacil',
    accentBg: 'bg-purple-700',
    accentText: 'text-purple-800',
    accentBorder: 'border-purple-200',
    ballBg: 'bg-purple-700 text-white',
    ballBorder: 'border-purple-700',
    defaultPoolSize: 18,
    guaranteeOptions: [
      {
        guarantee: 14,
        label: 'Garantir 14 pontos (se 14+ no grupo)',
        shortLabel: '14 pts',
        maxRecommendedPool: 19,
      },
      {
        guarantee: 13,
        label: 'Garantir 13 pontos (se 13+ no grupo)',
        shortLabel: '13 pts',
        maxRecommendedPool: 18,
      },
      {
        guarantee: 12,
        label: 'Garantir 12 pontos (se 12+ no grupo)',
        shortLabel: '12 pts',
        maxRecommendedPool: 17,
      },
    ],
    theme: {
      pageBg: 'bg-purple-50/40',
      headerBorder: 'border-purple-200/80',
      brandText: 'text-purple-900',
      navActive: 'border-purple-700 text-purple-900',
      primaryBtn: 'bg-purple-700 hover:bg-purple-800 text-white',
      softSurface: 'bg-purple-50 border-purple-200 text-purple-900',
      cardBorder: 'border-purple-200/75',
      focusBorder: 'focus:border-purple-700',
      selectedStrategy: 'bg-purple-700 text-white border-purple-700',
      strategyBadge: 'text-purple-200',
      volanteHot: 'bg-purple-50 text-purple-950 border-purple-200 hover:border-purple-400',
      accentBar: 'bg-purple-700',
      matchBadge: 'bg-purple-100 text-purple-900 border-purple-300',
    },
    defaultFilters: {
      sumMin: 170,
      sumMax: 220,
      evenMin: 6,
      evenMax: 9,
      maxConsecutive: 4,
      repeatMin: 7,
      repeatMax: 10,
    },
  },
  megasena: {
    id: 'megasena',
    name: 'Mega-Sena',
    shortName: 'Mega-Sena',
    excelPath: './planilhas/megasena.xlsx',
    maxNumber: 60,
    pickCount: 6,
    gridCols: 10,
    storageKey: 'loteria_salvos_megasena',
    accentBg: 'bg-emerald-700',
    accentText: 'text-emerald-800',
    accentBorder: 'border-emerald-200',
    ballBg: 'bg-emerald-700 text-white',
    ballBorder: 'border-emerald-700',
    defaultPoolSize: 12,
    guaranteeOptions: [
      {
        guarantee: 4,
        label: 'Garantir Quadra (se 4+ no grupo)',
        shortLabel: 'Quadra (4)',
        maxRecommendedPool: 15,
      },
      {
        guarantee: 3,
        label: 'Garantir Terno (se 3+ no grupo)',
        shortLabel: 'Terno (3)',
        maxRecommendedPool: 16,
      },
      {
        guarantee: 5,
        label: 'Garantir Quina (se 5+ no grupo)',
        shortLabel: 'Quina (5)',
        maxRecommendedPool: 12,
      },
    ],
    theme: {
      pageBg: 'bg-emerald-50/40',
      headerBorder: 'border-emerald-200/80',
      brandText: 'text-emerald-900',
      navActive: 'border-emerald-700 text-emerald-900',
      primaryBtn: 'bg-emerald-700 hover:bg-emerald-800 text-white',
      softSurface: 'bg-emerald-50 border-emerald-200 text-emerald-900',
      cardBorder: 'border-emerald-200/75',
      focusBorder: 'focus:border-emerald-700',
      selectedStrategy: 'bg-emerald-700 text-white border-emerald-700',
      strategyBadge: 'text-emerald-200',
      volanteHot: 'bg-emerald-50 text-emerald-950 border-emerald-200 hover:border-emerald-400',
      accentBar: 'bg-emerald-700',
      matchBadge: 'bg-emerald-100 text-emerald-900 border-emerald-300',
    },
    defaultFilters: {
      sumMin: 130,
      sumMax: 230,
      evenMin: 2,
      evenMax: 4,
      maxConsecutive: 2,
      repeatMin: 0,
      repeatMax: 2,
    },
  },
  quina: {
    id: 'quina',
    name: 'Quina',
    shortName: 'Quina',
    excelPath: './planilhas/quina.xlsx',
    maxNumber: 80,
    pickCount: 5,
    gridCols: 10,
    storageKey: 'loteria_salvos_quina',
    accentBg: 'bg-blue-700',
    accentText: 'text-blue-800',
    accentBorder: 'border-blue-200',
    ballBg: 'bg-blue-700 text-white',
    ballBorder: 'border-blue-700',
    defaultPoolSize: 12,
    guaranteeOptions: [
      {
        guarantee: 3,
        label: 'Garantir Terno (se 3+ no grupo)',
        shortLabel: 'Terno (3)',
        maxRecommendedPool: 16,
      },
      {
        guarantee: 4,
        label: 'Garantir Quadra (se 4+ no grupo)',
        shortLabel: 'Quadra (4)',
        maxRecommendedPool: 14,
      },
      {
        guarantee: 2,
        label: 'Garantir Duque (se 2+ no grupo)',
        shortLabel: 'Duque (2)',
        maxRecommendedPool: 20,
      },
    ],
    theme: {
      pageBg: 'bg-blue-50/40',
      headerBorder: 'border-blue-200/80',
      brandText: 'text-blue-900',
      navActive: 'border-blue-700 text-blue-900',
      primaryBtn: 'bg-blue-700 hover:bg-blue-800 text-white',
      softSurface: 'bg-blue-50 border-blue-200 text-blue-900',
      cardBorder: 'border-blue-200/75',
      focusBorder: 'focus:border-blue-700',
      selectedStrategy: 'bg-blue-700 text-white border-blue-700',
      strategyBadge: 'text-blue-200',
      volanteHot: 'bg-blue-50 text-blue-950 border-blue-200 hover:border-blue-400',
      accentBar: 'bg-blue-700',
      matchBadge: 'bg-blue-100 text-blue-900 border-blue-300',
    },
    defaultFilters: {
      sumMin: 150,
      sumMax: 250,
      evenMin: 1,
      evenMax: 4,
      maxConsecutive: 2,
      repeatMin: 0,
      repeatMax: 2,
    },
  },
};

export const STRATEGIES: Array<{
  id: Exclude<StrategyId, 'fechamento'>;
  label: string;
  description: string;
}> = [
  {
    id: 'hibrido',
    label: 'Híbrido Ponderado',
    description: '40% frequência total + 35% frequência recente (30 concursos) + 25% atraso atual.',
  },
  {
    id: 'quentes',
    label: 'Números Quentes',
    description: 'Prioriza dezenas com maior incidência histórica e recorrência recente.',
  },
  {
    id: 'atrasados',
    label: 'Números Atrasados',
    description: 'Prioriza dezenas com maior número de concursos seguidos sem sorteio.',
  },
  {
    id: 'aleatorio',
    label: 'Aleatório com Filtros',
    description: 'Distribuição uniforme sujeita exclusivamente aos filtros combinatórios ativos.',
  },
];

export function getStrategyLabel(id: StrategyId): string {
  if (id === 'fechamento') return 'Fechamento Matemático';
  return STRATEGIES.find((s) => s.id === id)?.label ?? id;
}

export function createDefaultFilterConfig(modality: ModalityId): FilterConfig {
  const defaults = MODALITIES[modality].defaultFilters;
  return {
    ...defaults,
    avoidHistoricalExact: true,
    fixedNumbers: [],
    excludedNumbers: [],
  };
}

export function getPrizeTierInfo(
  modality: ModalityId,
  hits: number
): { label: string; isPrize: boolean } | null {
  if (modality === 'lotofacil') {
    if (hits >= 11) {
      return {
        label: hits === 15 ? 'Prêmio máximo (15 pts)' : `${hits} pontos (Premiado)`,
        isPrize: true,
      };
    }
    return null;
  }
  if (modality === 'megasena') {
    if (hits === 6) return { label: 'Sena (Premiado)', isPrize: true };
    if (hits === 5) return { label: 'Quina (Premiado)', isPrize: true };
    if (hits === 4) return { label: 'Quadra (Premiado)', isPrize: true };
    return null;
  }
  if (modality === 'quina') {
    if (hits === 5) return { label: 'Quina (Premiado)', isPrize: true };
    if (hits === 4) return { label: 'Quadra (Premiado)', isPrize: true };
    if (hits === 3) return { label: 'Terno (Premiado)', isPrize: true };
    if (hits === 2) return { label: 'Duque (Premiado)', isPrize: true };
    return null;
  }
  return null;
}

export function padTwoDigits(n: number): string {
  return String(n).padStart(2, '0');
}

export function formatCanonicalSignature(numbers: number[]): string {
  return [...numbers]
    .sort((a, b) => a - b)
    .map(padTwoDigits)
    .join('-');
}

export function getMaxConsecutiveRun(sortedNumbers: number[]): number {
  if (sortedNumbers.length === 0) return 0;
  let maxRun = 1;
  let currentRun = 1;
  for (let i = 1; i < sortedNumbers.length; i += 1) {
    if (sortedNumbers[i] === sortedNumbers[i - 1] + 1) {
      currentRun += 1;
      if (currentRun > maxRun) maxRun = currentRun;
    } else {
      currentRun = 1;
    }
  }
  return maxRun;
}

export function countEvenNumbers(numbers: number[]): number {
  let count = 0;
  for (const n of numbers) {
    if (n % 2 === 0) count += 1;
  }
  return count;
}

export function sumNumbers(numbers: number[]): number {
  return numbers.reduce((acc, n) => acc + n, 0);
}
