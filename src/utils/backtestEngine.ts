import type { DrawRecord, ModalityId, StrategyId } from '../types/lottery';
import { generateGames } from './generatorEngine';
import { createDefaultFilterConfig, MODALITIES } from './lotteryConfig';
import { calculateStatistics, RECENT_WINDOW_SIZE } from './statisticsEngine';

const STRATEGIES = ['aleatorio', 'hibrido', 'quentes', 'atrasados'] as const satisfies readonly StrategyId[];
const MAX_CONTESTS = 60;
const GAMES_PER_CONTEST = 20;

export interface BacktestResult {
  firstContest: number;
  lastContest: number;
  contestCount: number;
  gamesPerContest: number;
  strategies: { strategy: typeof STRATEGIES[number]; hitCounts: number[] }[];
}

function createRandom(seed: number) {
  return () => {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    return (seed >>> 0) / 2 ** 32;
  };
}

export function runBacktest(modality: ModalityId, draws: DrawRecord[]): BacktestResult {
  const chronological = [...draws].sort((a, b) => a.concurso - b.concurso);
  const history = chronological.filter((draw, index) => draw.concurso !== chronological[index - 1]?.concurso);
  if (history.length <= RECENT_WINDOW_SIZE) {
    throw new Error('Importe pelo menos 31 concursos distintos para comparar as estratégias.');
  }

  const { pickCount, maxNumber } = MODALITIES[modality];
  const firstIndex = Math.max(RECENT_WINDOW_SIZE, history.length - MAX_CONTESTS);
  const filters = {
    ...createDefaultFilterConfig(modality),
    sumMin: 0, sumMax: pickCount * maxNumber,
    evenMin: 0, evenMax: pickCount,
    repeatMin: 0, repeatMax: pickCount,
    maxConsecutive: pickCount,
    avoidHistoricalExact: false,
  };
  const strategies = STRATEGIES.map((strategy) => ({
    strategy,
    hitCounts: Array<number>(pickCount + 1).fill(0),
  }));

  for (let index = firstIndex; index < history.length; index += 1) {
    const previousDraws = history.slice(0, index);
    const { stats } = calculateStatistics(modality, previousDraws);
    const target = history[index];
    const drawnNumbers = new Set(target.numbers);

    for (const row of strategies) {
      const { games } = generateGames({
        modality, strategy: row.strategy, stats, draws: previousDraws, filters,
        count: GAMES_PER_CONTEST, savedSignatures: new Set(),
        random: createRandom((target.concurso >>> 0) || 1),
      });
      if (games.length !== GAMES_PER_CONTEST) {
        throw new Error('O simulador não conseguiu gerar a mesma quantidade de jogos para todas as estratégias.');
      }

      for (const game of games) {
        const hits = game.numbers.filter((number) => drawnNumbers.has(number)).length;
        row.hitCounts[hits] += 1;
      }
    }
  }

  return {
    firstContest: history[firstIndex].concurso,
    lastContest: history[history.length - 1].concurso,
    contestCount: history.length - firstIndex,
    gamesPerContest: GAMES_PER_CONTEST,
    strategies,
  };
}
