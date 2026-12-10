export type ModalityId = 'lotofacil' | 'megasena' | 'quina';

export type StrategyId = 'hibrido' | 'quentes' | 'atrasados' | 'aleatorio' | 'fechamento';

export interface FilterConfig {
  sumMin: number;
  sumMax: number;
  evenMin: number;
  evenMax: number;
  maxConsecutive: number;
  repeatMin: number;
  repeatMax: number;
  avoidHistoricalExact: boolean;
  fixedNumbers: number[];
  excludedNumbers: number[];
}

export interface ModalityTheme {
  pageBg: string;
  headerBorder: string;
  brandText: string;
  navActive: string;
  primaryBtn: string;
  softSurface: string;
  cardBorder: string;
  focusBorder: string;
  selectedStrategy: string;
  strategyBadge: string;
  volanteHot: string;
  accentBar: string;
  matchBadge: string;
}

export interface GuaranteeOption {
  guarantee: number;
  label: string;
  shortLabel: string;
  maxRecommendedPool: number;
}

export interface ModalityConfig {
  id: ModalityId;
  name: string;
  shortName: string;
  excelPath: string;
  maxNumber: number;
  pickCount: number;
  gridCols: number;
  storageKey: string;
  accentBg: string;
  accentText: string;
  accentBorder: string;
  ballBg: string;
  ballBorder: string;
  theme: ModalityTheme;
  guaranteeOptions: GuaranteeOption[];
  defaultPoolSize: number;
  defaultFilters: Omit<FilterConfig, 'fixedNumbers' | 'excludedNumbers' | 'avoidHistoricalExact'>;
}

export interface DrawRecord {
  concurso: number;
  data?: string;
  numbers: number[];
  signature: string;
}

export interface NumberStat {
  number: number;
  totalFreq: number;
  recentFreq: number;
  currentDelay: number;
  totalNorm: number;
  recentNorm: number;
  delayNorm: number;
  hybridScore: number;
}

export interface HistoricalSummary {
  totalDraws: number;
  recentWindow: number;
  latestDraw: DrawRecord | null;
  avgSum: number;
  minSum: number;
  maxSum: number;
  avgEven: number;
  avgConsecutive: number;
  avgRepeatLast: number;
}

export interface GeneratedGame {
  id: string;
  modality: ModalityId;
  numbers: number[];
  signature: string;
  strategy: StrategyId;
  sum: number;
  evenCount: number;
  oddCount: number;
  maxConsecutive: number;
  repeatedFromLast: number;
  createdAt: string;
  newlyCoveredCount?: number;
}

export interface SavedGame extends GeneratedGame {
  savedAt: string;
}

export interface ParsedWorkbookResult {
  modality: ModalityId;
  draws: DrawRecord[];
  fileName: string;
  detectedReason: string;
  warnings: string[];
}
