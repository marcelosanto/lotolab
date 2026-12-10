import { Bookmark, Check, Copy, Layers, Sparkles } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  DrawRecord,
  FilterConfig,
  GeneratedGame,
  ModalityId,
  NumberStat,
} from '../types/lottery';
import { binomial } from '../utils/combinations';
import type { FechamentoOutcome } from '../utils/fechamentoEngine';
import { runTask } from '../utils/taskClient';
import { MODALITIES, padTwoDigits } from '../utils/lotteryConfig';
import { LotteryBall } from './LotteryBall';

type PoolRankMode = 'hibrido' | 'quentes' | 'atrasados';

interface FechamentoViewProps {
  modality: ModalityId;
  draws: DrawRecord[];
  stats: NumberStat[];
  filters: FilterConfig;
  savedSignatures: Set<string>;
  onSaveGame: (game: GeneratedGame) => void;
  onSaveAllGames: (games: GeneratedGame[]) => void;
}

function buildTopPool(
  stats: NumberStat[],
  count: number,
  rankMode: PoolRankMode
): number[] {
  const sorted = [...stats].sort((a, b) => {
    if (rankMode === 'quentes') {
      return b.totalFreq + b.recentFreq * 2 - (a.totalFreq + a.recentFreq * 2);
    }
    if (rankMode === 'atrasados') {
      return b.currentDelay - a.currentDelay;
    }
    return b.hybridScore - a.hybridScore;
  });
  return sorted
    .slice(0, count)
    .map((s) => s.number)
    .sort((a, b) => a - b);
}

export function FechamentoView({
  modality,
  draws,
  stats,
  filters,
  savedSignatures,
  onSaveGame,
  onSaveAllGames,
}: FechamentoViewProps) {
  const config = MODALITIES[modality];
  const theme = config.theme;

  const [poolSizeTarget, setPoolSizeTarget] = useState<number>(config.defaultPoolSize);
  const [rankMode, setRankMode] = useState<PoolRankMode>('hibrido');
  const [hasCustomPool, setHasCustomPool] = useState<boolean>(false);
  const [poolNumbers, setPoolNumbers] = useState<number[]>(() =>
    buildTopPool(stats, config.defaultPoolSize, 'hibrido')
  );
  const [guarantee, setGuarantee] = useState<number>(
    config.guaranteeOptions[0].guarantee
  );
  const [maxGames, setMaxGames] = useState<number | null>(10);
  const [applyFilters, setApplyFilters] = useState<boolean>(true);
  const [outcome, setOutcome] = useState<FechamentoOutcome | null>(null);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState('');
  const request = useRef<AbortController | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    setRunning(false);
    setOutcome(null);
    setError('');
    return () => request.current?.abort();
  }, [draws, filters, poolNumbers, guarantee, maxGames, applyFilters]);

  // Re-sync Top-N pool when spreadsheet stats arrive and user hasn't customized manually
  useEffect(() => {
    if (!hasCustomPool) {
      setPoolNumbers(buildTopPool(stats, poolSizeTarget, rankMode));
    }
  }, [stats, hasCustomPool, poolSizeTarget, rankMode]);

  const poolSet = useMemo(() => new Set(poolNumbers), [poolNumbers]);
  const currentGuaranteeOption =
    config.guaranteeOptions.find((o) => o.guarantee === guarantee) ??
    config.guaranteeOptions[0];

  const totalFull = binomial(poolNumbers.length, config.pickCount);
  const totalTargetSubsets = binomial(poolNumbers.length, guarantee);
  const poolReady =
    poolNumbers.length > config.pickCount && poolNumbers.length <= 22;

  const handleSelectTopPool = (nextCount = poolSizeTarget, nextRank = rankMode) => {
    setHasCustomPool(false);
    setPoolSizeTarget(nextCount);
    setRankMode(nextRank);
    setPoolNumbers(buildTopPool(stats, nextCount, nextRank));
    setOutcome(null);
  };

  const handleTogglePoolNumber = (num: number) => {
    setHasCustomPool(true);
    setOutcome(null);
    if (poolSet.has(num)) {
      setPoolNumbers((prev) => prev.filter((x) => x !== num));
    } else if (poolNumbers.length < 22) {
      setPoolNumbers((prev) => [...prev, num].sort((a, b) => a - b));
    }
  };

  const handleRunFechamento = async () => {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setRunning(true);
    setError('');
    setOutcome(null);

    try {
      const result = await runTask('fechamento', {
        modality, poolNumbers, guarantee, maxGames, applyFilters, filters, stats, draws, savedSignatures,
      }, { signal: controller.signal });
      if (!controller.signal.aborted) setOutcome(result);
    } catch (error) {
      if (!controller.signal.aborted) {
        setError(error instanceof Error ? error.message : 'Falha no cálculo do fechamento.');
      }
    } finally {
      if (!controller.signal.aborted) setRunning(false);
    }
  };

  const handleCopy = async (game: GeneratedGame) => {
    try {
      await navigator.clipboard.writeText(game.signature);
      setCopiedId(game.id);
      window.setTimeout(() => {
        setCopiedId((curr) => (curr === game.id ? null : curr));
      }, 1500);
    } catch {
      // Clipboard blocked in restricted iframe
    }
  };

  const gridColsClass =
    config.gridCols === 5 ? 'grid-cols-5' : 'grid-cols-5 sm:grid-cols-10';

  const generatedGames = outcome?.games ?? [];
  const unsavedGames = generatedGames.filter(
    (g) => !savedSignatures.has(g.signature)
  );
  const savingsPct =
    outcome && outcome.totalCombinationsFull > 0 && outcome.games.length > 0
      ? Math.max(
          0,
          Number(
            (
              (1 - outcome.games.length / outcome.totalCombinationsFull) *
              100
            ).toFixed(1)
          )
        )
      : 0;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 items-start">
      {/* Left Configurator & Pool Selector */}
      <div className="lg:col-span-6 space-y-4 sm:space-y-6">
        <section className={`bg-white border ${theme.cardBorder} rounded-xl p-4 sm:p-6 space-y-4`}>
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                1. Universo Selecionado (Pool) · {config.name}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                {poolNumbers.length} dezenas selecionadas (mínimo {config.pickCount + 1}, máx. 22)
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                setHasCustomPool(true);
                setPoolNumbers([]);
                setOutcome(null);
              }}
              className="min-h-[36px] px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-50 cursor-pointer"
            >
              Limpar Pool
            </button>
          </div>

          {/* Statistical Top-N Quick Selector */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            <label className="block">
              <span className="text-xs font-medium text-slate-600">Qtd. automática</span>
              <select
                value={poolSizeTarget}
                onChange={(e) =>
                  handleSelectTopPool(Number(e.target.value), rankMode)
                }
                className={`mt-1 w-full h-10 px-3 rounded-lg border border-slate-200 bg-white text-xs font-mono tabular-nums text-slate-900 focus:outline-none ${theme.focusBorder}`}
              >
                {Array.from(
                  { length: Math.min(22, config.maxNumber) - config.pickCount },
                  (_, idx) => config.pickCount + 1 + idx
                ).map((qty) => (
                  <option key={qty} value={qty}>
                    Top {qty} dezenas
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-600">Critério ranking</span>
              <select
                value={rankMode}
                onChange={(e) =>
                  handleSelectTopPool(poolSizeTarget, e.target.value as PoolRankMode)
                }
                className={`mt-1 w-full h-10 px-3 rounded-lg border border-slate-200 bg-white text-xs text-slate-900 focus:outline-none ${theme.focusBorder}`}
              >
                <option value="hibrido">Peso Híbrido</option>
                <option value="quentes">Mais Quentes</option>
                <option value="atrasados">Mais Atrasadas</option>
              </select>
            </label>

            <div className="col-span-2 sm:col-span-1 flex items-end">
              <button
                type="button"
                onClick={() => handleSelectTopPool(poolSizeTarget, rankMode)}
                className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-800 cursor-pointer whitespace-nowrap"
              >
                Aplicar Top {poolSizeTarget}
              </button>
            </div>
          </div>

          {/* Interactive Pool Grid */}
          <div className={`grid ${gridColsClass} gap-1.5 sm:gap-2`}>
            {stats.map((stat) => {
              const selected = poolSet.has(stat.number);
              return (
                <button
                  key={stat.number}
                  type="button"
                  onClick={() => handleTogglePoolNumber(stat.number)}
                  aria-pressed={selected}
                  className={`h-11 rounded-lg border font-mono tabular-nums text-sm font-semibold transition-colors flex items-center justify-center cursor-pointer ${
                    selected
                      ? `${config.ballBg} border-transparent font-bold`
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-400 hover:bg-white'
                  }`}
                >
                  {padTwoDigits(stat.number)}
                </button>
              );
            })}
          </div>
        </section>

        {/* Step 2: Guarantee & Greedy Set Cover Parameters */}
        <section className={`bg-white border ${theme.cardBorder} rounded-xl p-4 sm:p-6 space-y-4`}>
          <div className="pb-3 border-b border-slate-100">
            <h2 className="text-base font-semibold text-slate-900">
              2. Cobertura do fechamento
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Escolha quantas dezenas cada subconjunto-alvo contém. A cobertura indica a fração desses subconjuntos que aparece em pelo menos um jogo.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs font-medium text-slate-600">Dezenas por subconjunto-alvo</span>
              <select
                value={guarantee}
                onChange={(e) => {
                  setGuarantee(Number(e.target.value));
                  setOutcome(null);
                }}
                className={`mt-1 w-full h-10 px-3 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-900 focus:outline-none ${theme.focusBorder}`}
              >
                {config.guaranteeOptions.map((opt) => (
                  <option key={opt.guarantee} value={opt.guarantee}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-600">Limite máximo de jogos</span>
              <select
                value={maxGames === null ? 'unlimited' : String(maxGames)}
                onChange={(e) => {
                  const v = e.target.value;
                  setMaxGames(v === 'unlimited' ? null : Number(v));
                }}
                className={`mt-1 w-full h-10 px-3 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-900 focus:outline-none ${theme.focusBorder}`}
              >
                <option value="unlimited">Sem limite de jogos</option>
                <option value="10">Até 10 jogos</option>
                <option value="20">Até 20 jogos</option>
                <option value="30">Até 30 jogos</option>
                <option value="50">Até 50 jogos</option>
                <option value="100">Até 100 jogos</option>
              </select>
            </label>
          </div>

          <label className="flex items-start gap-2.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={applyFilters}
              onChange={(e) => setApplyFilters(e.target.checked)}
              className="mt-0.5 w-4 h-4 rounded border-slate-300 text-slate-900"
            />
            <span className="text-xs text-slate-600 leading-relaxed">
              Aplicar os filtros do gerador. Jogos já salvos são excluídos em qualquer configuração.
            </span>
          </label>

          {/* Live Combinatorial Math Summary */}
          <div className={`p-3.5 rounded-lg border ${theme.softSurface} grid grid-cols-2 gap-3 text-xs tabular-nums`}>
            <div>
              <div className="opacity-75">Desdobramento total</div>
              <div className="font-mono font-bold text-sm mt-0.5">
                {poolReady
                  ? `${totalFull.toLocaleString('pt-BR')} jogos`
                  : '—'}
              </div>
            </div>
            <div>
              <div className="opacity-75">
                Subconjuntos-alvo ({currentGuaranteeOption.shortLabel})
              </div>
              <div className="font-mono font-bold text-sm mt-0.5">
                {poolReady
                  ? `${totalTargetSubsets.toLocaleString('pt-BR')} combinações`
                  : '—'}
              </div>
            </div>
          </div>

          {poolReady && totalTargetSubsets > 12000 && (
            <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-3">
              Para {poolNumbers.length} dezenas no pool e subconjuntos de {guarantee}, existem{' '}
              {totalTargetSubsets.toLocaleString('pt-BR')} subconjuntos. O motor avaliará uma amostra de até 12.000 subconjuntos. Reduza o pool para avaliar todos os subconjuntos.
            </p>
          )}

          <button
            type="button"
            disabled={!poolReady || running}
            onClick={handleRunFechamento}
            className={`w-full h-11 px-5 rounded-lg ${theme.primaryBtn} text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed`}
          >
            <Sparkles className="w-4 h-4" />
            <span>{running ? 'Calculando…' : 'Calcular fechamento'}</span>
          </button>
          {running && <p role="status" className="text-sm text-slate-600">Calculando cobertura em segundo plano…</p>}
          {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        </section>
      </div>

      {/* Right Column: Fechamento Output */}
      <div className="lg:col-span-6 space-y-4 sm:space-y-6">
        <section className={`bg-white border ${theme.cardBorder} rounded-xl p-4 sm:p-6`}>
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                3. Volantes do Fechamento · {config.name}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                {outcome
                  ? `${outcome.games.length} jogos selecionados · ${outcome.coveragePercent}% de cobertura ${outcome.isExactCoverage ? 'exata' : 'na amostra'}`
                  : 'Selecione o pool e calcule a cobertura para visualizar os jogos'}
              </p>
            </div>

            {unsavedGames.length > 0 && (
              <button
                type="button"
                onClick={() => onSaveAllGames(generatedGames)}
                className={`min-h-[40px] px-4 py-2 rounded-lg ${theme.primaryBtn} text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap`}
              >
                <Bookmark className="w-3.5 h-3.5" />
                <span>Salvar Todos ({unsavedGames.length})</span>
              </button>
            )}
          </div>

          {outcome && (
            <div className="mt-4 grid grid-cols-3 gap-3 p-3.5 rounded-lg bg-slate-50 border border-slate-200 tabular-nums">
              <div>
                <div className="text-[11px] font-medium text-slate-500">
                  Economia de apostas
                </div>
                <div className={`text-base sm:text-lg font-bold font-mono ${theme.brandText}`}>
                  {savingsPct}%
                </div>
                <div className="text-[11px] text-slate-500">
                  {outcome.games.length} de {outcome.totalCombinationsFull.toLocaleString('pt-BR')}
                </div>
              </div>

              <div>
                <div className="text-[11px] font-medium text-slate-500">
                  Cobertura ({currentGuaranteeOption.shortLabel})
                </div>
                <div className={`text-base sm:text-lg font-bold font-mono ${theme.brandText}`}>
                  {outcome.coveragePercent}%
                </div>
                <div className="text-[11px] text-slate-500">
                  {outcome.isExactCoverage ? 'Exata' : 'Amostrada'}
                </div>
              </div>

              <div>
                <div className="text-[11px] font-medium text-slate-500">
                  Subconjuntos cobertos
                </div>
                <div className="text-base sm:text-lg font-bold font-mono text-slate-900">
                  {outcome.coveredSubsets.toLocaleString('pt-BR')}
                </div>
                <div className="text-[11px] text-slate-500">
                  de {outcome.evaluatedTargetSubsets.toLocaleString('pt-BR')} avaliados
                  {' · '}{outcome.totalTargetSubsets.toLocaleString('pt-BR')} possíveis
                </div>
              </div>
            </div>
          )}

          {!!outcome?.evaluatedCandidates && (
            <p className="mt-3 text-xs text-slate-600">
              Busca {outcome.evaluatedCandidates === outcome.totalCombinationsFull ? 'completa' : 'amostrada'} de bilhetes:
              {' '}{outcome.evaluatedCandidates.toLocaleString('pt-BR')} de {outcome.totalCombinationsFull.toLocaleString('pt-BR')} candidatos avaliados.
            </p>
          )}

          {outcome?.isExactCoverage && outcome.coveragePercent === 100 && (
            <p className="mt-3 text-sm text-slate-700">
              Se pelo menos {guarantee} dezenas sorteadas estiverem no pool, algum jogo selecionado terá pelo menos {guarantee} acertos.
            </p>
          )}

          {outcome?.notice && (
            <div className="mt-4 p-3.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 leading-relaxed">
              {outcome.notice}
            </div>
          )}

          {!outcome || outcome.games.length === 0 ? (
            <div className="py-12 text-center">
              <div className={`w-11 h-11 rounded-xl border ${theme.softSurface} flex items-center justify-center mx-auto mb-3`}>
                <Layers className="w-5 h-5" />
              </div>
              <p className="text-sm font-medium text-slate-700">
                Pronto para calcular o fechamento matemático.
              </p>
              <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto leading-relaxed">
                A cada etapa, o algoritmo escolhe o bilhete que cobre mais subconjuntos ainda descobertos.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 mt-3">
              {outcome.games.map((game, index) => {
                const isSaved = savedSignatures.has(game.signature);
                const isCopied = copiedId === game.id;

                return (
                  <div key={game.id} className="py-4 flex flex-col gap-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 tabular-nums">
                        <span className="font-semibold text-slate-800">
                          Bilhete {String(index + 1).padStart(2, '0')}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>Soma {game.sum}</span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {game.evenCount}P / {game.oddCount}Í
                        </span>
                        {typeof game.newlyCoveredCount === 'number' && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className={`font-medium ${config.accentText}`}>
                              +{game.newlyCoveredCount} cobertas
                            </span>
                          </>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleCopy(game)}
                          className="min-h-[36px] px-2.5 py-1.5 rounded-md border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                        >
                          {isCopied ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-700" />
                              <span>Copiado</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>Copiar</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          disabled={isSaved}
                          onClick={() => onSaveGame(game)}
                          className={`min-h-[36px] px-3 py-1.5 rounded-md text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                            isSaved
                              ? `${theme.softSurface} border cursor-default`
                              : `${theme.primaryBtn} cursor-pointer`
                          }`}
                        >
                          {isSaved ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              <span>Salvo</span>
                            </>
                          ) : (
                            <>
                              <Bookmark className="w-3.5 h-3.5" />
                              <span>Salvar</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {game.numbers.map((num, ballIdx) => (
                        <LotteryBall
                          key={`${game.id}-${num}`}
                          number={num}
                          modality={modality}
                          size="sm"
                          animate
                          animationIndex={index * 2 + ballIdx}
                        />
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
