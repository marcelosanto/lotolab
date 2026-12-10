import { Bookmark, Check, ChevronDown, ChevronUp, Copy, RotateCcw, SlidersHorizontal, Sparkles } from 'lucide-react';
import { useState } from 'react';
import {
  DrawRecord,
  FilterConfig,
  GeneratedGame,
  HistoricalSummary,
  ModalityId,
  NumberStat,
  StrategyId,
} from '../types/lottery';
import { MODALITIES, STRATEGIES } from '../utils/lotteryConfig';
import { InteractiveVolante } from './InteractiveVolante';
import { LotteryBall } from './LotteryBall';

interface GeneratorWorkspaceProps {
  modality: ModalityId;
  draws: DrawRecord[];
  stats: NumberStat[];
  summary: HistoricalSummary;
  strategy: StrategyId;
  onStrategyChange: (s: StrategyId) => void;
  filters: FilterConfig;
  onFiltersChange: (next: FilterConfig) => void;
  onResetFilters: () => void;
  gameCount: number;
  onGameCountChange: (count: number) => void;
  generatedGames: GeneratedGame[];
  savedSignatures: Set<string>;
  generationNotice: string | null;
  rejectedDuplicates: number;
  onGenerate: () => void;
  onSaveGame: (game: GeneratedGame) => void;
  onSaveAllGames: () => void;
}

export function GeneratorWorkspace({
  modality,
  draws,
  stats,
  summary,
  strategy,
  onStrategyChange,
  filters,
  onFiltersChange,
  onResetFilters,
  gameCount,
  onGameCountChange,
  generatedGames,
  savedSignatures,
  generationNotice,
  rejectedDuplicates,
  onGenerate,
  onSaveGame,
  onSaveAllGames,
}: GeneratorWorkspaceProps) {
  const config = MODALITIES[modality];
  const theme = config.theme;
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showMobileFilters, setShowMobileFilters] = useState(false);

  const hasDraws = draws.length > 0;
  const latestNumbers = summary.latestDraw?.numbers ?? [];
  const activeStrategyInfo = STRATEGIES.find((s) => s.id === strategy);

  const handleToggleFixed = (n: number) => {
    const isFixed = filters.fixedNumbers.includes(n);
    const nextExcluded = filters.excludedNumbers.filter((x) => x !== n);
    let nextFixed = filters.fixedNumbers;
    if (isFixed) {
      nextFixed = filters.fixedNumbers.filter((x) => x !== n);
    } else if (filters.fixedNumbers.length < config.pickCount) {
      nextFixed = [...filters.fixedNumbers, n].sort((a, b) => a - b);
    }
    onFiltersChange({
      ...filters,
      fixedNumbers: nextFixed,
      excludedNumbers: nextExcluded,
    });
  };

  const handleToggleExcluded = (n: number) => {
    const isExcluded = filters.excludedNumbers.includes(n);
    const nextFixed = filters.fixedNumbers.filter((x) => x !== n);
    let nextExcluded = filters.excludedNumbers;
    if (isExcluded) {
      nextExcluded = filters.excludedNumbers.filter((x) => x !== n);
    } else if (config.maxNumber - filters.excludedNumbers.length > config.pickCount) {
      nextExcluded = [...filters.excludedNumbers, n].sort((a, b) => a - b);
    }
    onFiltersChange({
      ...filters,
      fixedNumbers: nextFixed,
      excludedNumbers: nextExcluded,
    });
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

  const unsavedCount = generatedGames.filter((g) => !savedSignatures.has(g.signature)).length;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 items-start">
      {/* Left Configuration Column */}
      <aside className={`lg:col-span-5 bg-white border ${theme.cardBorder} rounded-xl p-4 sm:p-6 space-y-5`}>
        <div>
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 className="text-base font-semibold text-slate-900">
              Estratégia
            </h2>
            {!hasDraws && (
              <span className="text-xs text-amber-700 font-medium">
                Modo uniforme
              </span>
            )}
          </div>

          {/* Mobile: compact 2x2 grid; Desktop: stacked descriptive cards */}
          <div className="grid grid-cols-2 lg:grid-cols-1 gap-2">
            {STRATEGIES.map((item) => {
              const active = strategy === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onStrategyChange(item.id)}
                  className={`w-full text-left p-3 sm:p-3.5 rounded-lg border transition-colors cursor-pointer min-h-[44px] ${
                    active
                      ? theme.selectedStrategy
                      : 'bg-slate-50/70 text-slate-800 border-slate-200 hover:bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs sm:text-sm font-semibold leading-snug">
                      {item.label}
                    </span>
                    {item.id === 'hibrido' && (
                      <span
                        className={`hidden sm:inline text-[11px] font-medium ${
                          active ? theme.strategyBadge : config.accentText
                        }`}
                      >
                        Padrão
                      </span>
                    )}
                  </div>
                  <p
                    className={`hidden lg:block text-xs mt-1 leading-relaxed ${
                      active ? 'text-white/85' : 'text-slate-500'
                    }`}
                  >
                    {item.description}
                  </p>
                </button>
              );
            })}
          </div>

          {activeStrategyInfo && (
            <p className="lg:hidden text-xs text-slate-500 mt-2.5 leading-relaxed">
              {activeStrategyInfo.description}
            </p>
          )}
        </div>

        {/* Mobile quick quantity + filters toggle */}
        <div className="pt-4 border-t border-slate-100 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <label className="flex items-center gap-2.5 flex-1">
              <span className="text-xs font-medium text-slate-600 whitespace-nowrap">
                Jogos:
              </span>
              <select
                value={gameCount}
                onChange={(e) => onGameCountChange(Number(e.target.value))}
                className={`h-11 lg:h-10 flex-1 px-3 rounded-lg border border-slate-200 bg-white text-sm font-mono tabular-nums text-slate-900 focus:outline-none ${theme.focusBorder}`}
              >
                {[1, 3, 5, 8, 10, 15, 20].map((qty) => (
                  <option key={qty} value={qty}>
                    {qty} {qty === 1 ? 'jogo' : 'jogos'}
                  </option>
                ))}
              </select>
            </label>

            <button
              type="button"
              onClick={() => setShowMobileFilters((prev) => !prev)}
              className="lg:hidden h-11 px-3.5 rounded-lg border border-slate-200 bg-slate-50 text-xs font-medium text-slate-700 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Filtros</span>
              {showMobileFilters ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>
          </div>

          {/* Combinatorial Filters: collapsible on mobile, always open on desktop */}
          <div className={`${showMobileFilters ? 'block' : 'hidden'} lg:block pt-2 space-y-3`}>
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-900">
                Filtros Combinatórios
              </h3>
              <button
                type="button"
                onClick={onResetFilters}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Restaurar padrão</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="text-xs font-medium text-slate-600">Soma mín.</span>
                <input
                  type="number"
                  value={filters.sumMin}
                  onChange={(e) =>
                    onFiltersChange({
                      ...filters,
                      sumMin: Number(e.target.value) || 0,
                    })
                  }
                  className={`mt-1 w-full h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm font-mono tabular-nums text-slate-900 focus:outline-none ${theme.focusBorder}`}
                />
              </label>

              <label className="block">
                <span className="text-xs font-medium text-slate-600">Soma máx.</span>
                <input
                  type="number"
                  value={filters.sumMax}
                  onChange={(e) =>
                    onFiltersChange({
                      ...filters,
                      sumMax: Number(e.target.value) || 0,
                    })
                  }
                  className={`mt-1 w-full h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm font-mono tabular-nums text-slate-900 focus:outline-none ${theme.focusBorder}`}
                />
              </label>

              <label className="block">
                <span className="text-xs font-medium text-slate-600">Pares (mín.)</span>
                <input
                  type="number"
                  min={0}
                  max={config.pickCount}
                  value={filters.evenMin}
                  onChange={(e) =>
                    onFiltersChange({
                      ...filters,
                      evenMin: Math.max(0, Math.min(config.pickCount, Number(e.target.value) || 0)),
                    })
                  }
                  className={`mt-1 w-full h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm font-mono tabular-nums text-slate-900 focus:outline-none ${theme.focusBorder}`}
                />
              </label>

              <label className="block">
                <span className="text-xs font-medium text-slate-600">Pares (máx.)</span>
                <input
                  type="number"
                  min={0}
                  max={config.pickCount}
                  value={filters.evenMax}
                  onChange={(e) =>
                    onFiltersChange({
                      ...filters,
                      evenMax: Math.max(0, Math.min(config.pickCount, Number(e.target.value) || 0)),
                    })
                  }
                  className={`mt-1 w-full h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm font-mono tabular-nums text-slate-900 focus:outline-none ${theme.focusBorder}`}
                />
              </label>

              <label className="block">
                <span className="text-xs font-medium text-slate-600">Rep. último (mín.)</span>
                <input
                  type="number"
                  min={0}
                  max={config.pickCount}
                  disabled={!hasDraws}
                  value={filters.repeatMin}
                  onChange={(e) =>
                    onFiltersChange({
                      ...filters,
                      repeatMin: Math.max(0, Math.min(config.pickCount, Number(e.target.value) || 0)),
                    })
                  }
                  className={`mt-1 w-full h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm font-mono tabular-nums text-slate-900 disabled:bg-slate-50 disabled:text-slate-400 focus:outline-none ${theme.focusBorder}`}
                />
              </label>

              <label className="block">
                <span className="text-xs font-medium text-slate-600">Rep. último (máx.)</span>
                <input
                  type="number"
                  min={0}
                  max={config.pickCount}
                  disabled={!hasDraws}
                  value={filters.repeatMax}
                  onChange={(e) =>
                    onFiltersChange({
                      ...filters,
                      repeatMax: Math.max(0, Math.min(config.pickCount, Number(e.target.value) || 0)),
                    })
                  }
                  className={`mt-1 w-full h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm font-mono tabular-nums text-slate-900 disabled:bg-slate-50 disabled:text-slate-400 focus:outline-none ${theme.focusBorder}`}
                />
              </label>
            </div>

            <label className="block">
              <span className="text-xs font-medium text-slate-600">
                Máximo de consecutivos seguidos
              </span>
              <input
                type="number"
                min={1}
                max={config.pickCount}
                value={filters.maxConsecutive}
                onChange={(e) =>
                  onFiltersChange({
                    ...filters,
                    maxConsecutive: Math.max(1, Math.min(config.pickCount, Number(e.target.value) || 1)),
                  })
                }
                className={`mt-1 w-full h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm font-mono tabular-nums text-slate-900 focus:outline-none ${theme.focusBorder}`}
              />
            </label>

            <label className="pt-1 flex items-start gap-2.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={filters.avoidHistoricalExact}
                onChange={(e) =>
                  onFiltersChange({
                    ...filters,
                    avoidHistoricalExact: e.target.checked,
                  })
                }
                className="mt-0.5 w-4 h-4 rounded border-slate-300 text-slate-900 focus:ring-slate-900"
              />
              <span className="text-xs text-slate-600 leading-relaxed">
                Bloquear combinações exatas já sorteadas no histórico importado.
              </span>
            </label>
          </div>

          <button
            type="button"
            onClick={onGenerate}
            className={`w-full h-11 px-5 rounded-lg ${theme.primaryBtn} text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap`}
          >
            <Sparkles className="w-4 h-4" />
            <span>
              Gerar {gameCount} {gameCount === 1 ? 'Combinação' : 'Combinações'}
            </span>
          </button>
        </div>
      </aside>

      {/* Right Volante + Generated Games Column */}
      <div className="lg:col-span-7 space-y-4 sm:space-y-6">
        <section className={`bg-white border ${theme.cardBorder} rounded-xl p-4 sm:p-6`}>
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Combinações Geradas · {config.name}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                {generatedGames.length > 0
                  ? `${generatedGames.length} jogos prontos · ${savedSignatures.size} protegidos`
                  : `${savedSignatures.size} jogos protegidos contra repetição`}
              </p>
            </div>

            {generatedGames.length > 0 && unsavedCount > 0 && (
              <button
                type="button"
                onClick={onSaveAllGames}
                className={`min-h-[40px] px-4 py-2 rounded-lg ${theme.primaryBtn} text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0`}
              >
                <Bookmark className="w-3.5 h-3.5" />
                <span>Salvar Todos ({unsavedCount})</span>
              </button>
            )}
          </div>

          {generationNotice && (
            <div className="mt-4 p-3.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900">
              {generationNotice}
            </div>
          )}

          {rejectedDuplicates > 0 && (
            <div className="mt-3 text-xs text-slate-500 tabular-nums">
              Anti-repetição: {rejectedDuplicates}{' '}
              {rejectedDuplicates === 1
                ? 'combinação já salva foi descartada'
                : 'combinações já salvas foram descartadas'}.
            </div>
          )}

          {generatedGames.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm font-medium text-slate-700">
                Nenhum palpite gerado ainda.
              </p>
              <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto leading-relaxed">
                Toque em <strong>Gerar Combinações</strong> para criar jogos inéditos dentro dos filtros.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 mt-2">
              {generatedGames.map((game, index) => {
                const isSaved = savedSignatures.has(game.signature);
                const isCopied = copiedId === game.id;

                return (
                  <div key={game.id} className="py-4 flex flex-col gap-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 tabular-nums">
                        <span className="font-semibold text-slate-800">
                          Jogo {String(index + 1).padStart(2, '0')}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>Soma {game.sum}</span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {game.evenCount}P / {game.oddCount}Í
                        </span>
                        <span className="hidden sm:inline" aria-hidden="true">
                          ·
                        </span>
                        <span className="hidden sm:inline">
                          Máx. consec. {game.maxConsecutive}
                        </span>
                        {hasDraws && (
                          <>
                            <span className="hidden sm:inline" aria-hidden="true">
                              ·
                            </span>
                            <span className="hidden sm:inline">
                              Rep. último {game.repeatedFromLast}
                            </span>
                          </>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleCopy(game)}
                          className="min-h-[36px] px-2.5 py-1.5 rounded-md border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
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
                          className={`min-h-[36px] px-3 py-1.5 rounded-md text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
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
                          animationIndex={index * 3 + ballIdx}
                        />
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <InteractiveVolante
          modality={modality}
          stats={stats}
          hasDraws={hasDraws}
          latestDrawNumbers={latestNumbers}
          fixedNumbers={filters.fixedNumbers}
          excludedNumbers={filters.excludedNumbers}
          onToggleFixed={handleToggleFixed}
          onToggleExcluded={handleToggleExcluded}
          onClearSelections={() =>
            onFiltersChange({
              ...filters,
              fixedNumbers: [],
              excludedNumbers: [],
            })
          }
        />
      </div>
    </div>
  );
}
