import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import type { DrawRecord } from '../src/types/lottery';
import { runBacktest } from '../src/utils/backtestEngine';
import { binomial, enumerateCombinations } from '../src/utils/combinations';
import { runFechamentoSetCover } from '../src/utils/fechamentoEngine';
import { generateGames } from '../src/utils/generatorEngine';
import { createDefaultFilterConfig, formatCanonicalSignature } from '../src/utils/lotteryConfig';
import { calculateStatistics } from '../src/utils/statisticsEngine';

const range = (length: number) => Array.from({ length }, (_, index) => index + 1);
const openFilters = {
  ...createDefaultFilterConfig('lotofacil'),
  sumMin: 0, sumMax: 375,
  evenMin: 0, evenMax: 15,
  repeatMin: 0, repeatMax: 15,
  maxConsecutive: 15,
  avoidHistoricalExact: false,
};

describe('fechamento', () => {
  const modality = 'lotofacil';
  const { stats } = calculateStatistics(modality, []);
  const options = {
    modality, stats, draws: [] as DrawRecord[], filters: openFilters,
    savedSignatures: new Set<string>(), applyFilters: false, maxGames: 1,
  } as const;

  test('contabiliza todos os subconjuntos de um bilhete acima do antigo teto de 500', () => {
    const poolNumbers = range(16);
    const guarantee = 10;
    const result = runFechamentoSetCover({ ...options, poolNumbers, guarantee });
    const winner = new Set(result.games[0].numbers);
    const covered = [...enumerateCombinations(poolNumbers, guarantee)]
      .filter((subset) => subset.every((number) => winner.has(number))).length;
    assert.equal(result.isExactCoverage, true);
    assert.equal(covered, 3003);
    assert.equal(result.coveredSubsets, covered);
  });

  test('mede cobertura exata mesmo quando a busca de candidatos é amostrada', () => {
    const result = runFechamentoSetCover({ ...options, poolNumbers: range(22), guarantee: 3 });
    assert.equal(result.isExactCoverage, true);
    assert.ok(result.evaluatedCandidates < result.totalCombinationsFull);
    assert.equal(result.evaluatedTargetSubsets, binomial(22, 3));
    assert.equal(result.coveredSubsets, binomial(15, 3));
  });

  test('identifica subconjuntos amostrados separadamente dos candidatos', () => {
    const result = runFechamentoSetCover({ ...options, poolNumbers: range(22), guarantee: 13 });
    assert.equal(result.isExactCoverage, false);
    assert.equal(result.evaluatedTargetSubsets, 12000);
    assert.ok(result.evaluatedTargetSubsets < result.totalTargetSubsets);
  });
});

describe('geração e simulação', () => {
  const modality = 'lotofacil';
  const { stats } = calculateStatistics(modality, []);
  const options = {
    modality, stats, draws: [] as DrawRecord[], strategy: 'aleatorio', count: 3,
    savedSignatures: new Set([formatCanonicalSignature(range(15))]),
  } as const;

  test('esgota o espaço pequeno sem repetir bilhetes', () => {
    const filters = {
      ...openFilters,
      fixedNumbers: range(14),
      excludedNumbers: range(25).slice(16),
    };
    const result = generateGames({ ...options, filters });
    assert.deepEqual(result.games.map((game) => game.numbers.at(-1)), [16]);
    assert.equal(result.rejectedDuplicates, 1);
    assert.ok(result.warning?.includes('busca completa'));
  });

  test('detecta filtro impossível antes de gerar', () => {
    const filters = { ...openFilters, fixedNumbers: range(14), evenMax: 1 };
    const result = generateGames({ ...options, filters });
    assert.equal(result.games.length, 0);
    assert.equal(result.rejectedFilters, 0);
    assert.ok(result.warning?.includes('quantidade de pares'));
  });

  test('repete resultados históricos e mantém a mesma quantidade de jogos por estratégia', () => {
    const draws: DrawRecord[] = range(32).map((concurso) => {
      const numbers = range(15).map((number) => ((number + concurso) % 25) + 1).sort((a, b) => a - b);
      return { concurso, numbers, signature: formatCanonicalSignature(numbers) };
    });
    const result = runBacktest(modality, draws);
    assert.equal(result.firstContest, 31);
    assert.equal(result.lastContest, 32);
    assert.deepEqual(
      result.strategies.map(({ hitCounts }) => hitCounts.reduce((sum, count) => sum + count, 0)),
      [40, 40, 40, 40],
    );
    assert.deepEqual(runBacktest(modality, [...draws].reverse()), result);
  });
});
