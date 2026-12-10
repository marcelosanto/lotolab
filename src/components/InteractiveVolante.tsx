import { useId, useState } from 'react';
import { ModalityId, NumberStat } from '../types/lottery';
import { MODALITIES, padTwoDigits } from '../utils/lotteryConfig';

type VolanteMode = 'fixar' | 'excluir';

interface InteractiveVolanteProps {
  modality: ModalityId;
  stats: NumberStat[];
  hasDraws: boolean;
  latestDrawNumbers: number[];
  fixedNumbers: number[];
  excludedNumbers: number[];
  onToggleFixed: (n: number) => void;
  onToggleExcluded: (n: number) => void;
  onClearSelections: () => void;
}

export function InteractiveVolante({
  modality,
  stats,
  hasDraws,
  latestDrawNumbers,
  fixedNumbers,
  excludedNumbers,
  onToggleFixed,
  onToggleExcluded,
  onClearSelections,
}: InteractiveVolanteProps) {
  const config = MODALITIES[modality];
  const theme = config.theme;
  const instructionsId = useId();
  const [mode, setMode] = useState<VolanteMode>('fixar');
  const [hoveredNumber, setHoveredNumber] = useState<number | null>(null);

  const latestSet = new Set(latestDrawNumbers);
  const fixedSet = new Set(fixedNumbers);
  const excludedSet = new Set(excludedNumbers);

  const activeStat =
    hoveredNumber !== null
      ? stats.find((s) => s.number === hoveredNumber) ?? null
      : null;

  const gridColsClass =
    config.gridCols === 5
      ? 'grid-cols-5'
      : 'grid-cols-5 sm:grid-cols-10';

  const handleCellClick = (n: number) => {
    if (mode === 'fixar') {
      onToggleFixed(n);
    } else {
      onToggleExcluded(n);
    }
  };

  return (
    <section aria-label="Volante" className={`bg-white border ${theme.cardBorder} rounded-xl p-4 sm:p-6`}>
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 lg:pb-4 lg:border-b border-slate-100">
        <div className="hidden lg:block">
          <h2 className="text-base font-semibold text-slate-900">
            Volante · {config.name}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
            {fixedNumbers.length} fixas · {excludedNumbers.length} excluídas
          </p>
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-2">
          <div role="group" aria-label="Como marcar as dezenas" className="grid flex-1 grid-cols-2 lg:flex lg:flex-none items-center p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              aria-pressed={mode === 'fixar'}
              onClick={() => setMode('fixar')}
              className={`min-h-11 lg:min-h-9 px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                mode === 'fixar'
                  ? theme.primaryBtn
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Incluir em todos
            </button>
            <button
              type="button"
              aria-pressed={mode === 'excluir'}
              onClick={() => setMode('excluir')}
              className={`min-h-11 lg:min-h-9 px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                mode === 'excluir'
                  ? theme.primaryBtn
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Excluir de todos
            </button>
          </div>

        </div>
      </div>

      <p id={instructionsId} aria-live="polite" className="mt-3 text-sm leading-snug text-slate-600">
        {mode === 'fixar'
          ? 'Toque nas dezenas que devem entrar em todos os jogos gerados.'
          : 'Toque nas dezenas que devem ficar fora de todos os jogos gerados.'}
        {' '}Toque de novo para desmarcar.
      </p>

      <div role="group" aria-label="Dezenas" aria-describedby={instructionsId} className={`grid w-full ${gridColsClass} gap-1.5 sm:gap-2 mt-4 sm:mt-5`}>
        {stats.map((stat) => {
          const isFixed = fixedSet.has(stat.number);
          const isExcluded = excludedSet.has(stat.number);
          const isLatest = latestSet.has(stat.number);

          let cellStyle =
            'bg-slate-50 text-slate-800 border-slate-200 hover:border-slate-400 hover:bg-white';
          if (isFixed) {
            cellStyle = `${config.ballBg} border-transparent font-bold`;
          } else if (isExcluded) {
            cellStyle =
              'bg-rose-50 text-rose-700 border-rose-200 line-through opacity-75';
          } else if (hasDraws && stat.hybridScore >= 0.68) {
            cellStyle = theme.volanteHot;
          }

          return (
            <button
              key={stat.number}
              type="button"
              onClick={() => handleCellClick(stat.number)}
              onMouseEnter={() => setHoveredNumber(stat.number)}
              onMouseLeave={() => setHoveredNumber(null)}
              onFocus={() => setHoveredNumber(stat.number)}
              aria-label={`Dezena ${padTwoDigits(stat.number)}${isFixed ? ' incluída em todos os jogos' : isExcluded ? ' excluída de todos os jogos' : ''}`}
              className={`relative h-11 rounded-lg border font-mono tabular-nums text-sm font-semibold transition-all duration-150 flex items-center justify-center cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 ${cellStyle}`}
            >
              <span>{padTwoDigits(stat.number)}</span>
              {isLatest && (
                <span
                  aria-hidden="true"
                  className={`absolute bottom-1 w-3 h-0.5 rounded-full ${
                    isFixed ? 'bg-white/85' : 'bg-amber-500'
                  }`}
                />
              )}
            </button>
          );
        })}
      </div>

      {(fixedNumbers.length > 0 || excludedNumbers.length > 0) && (
        <div className="mt-3 space-y-1 text-xs text-slate-700 tabular-nums">
          {fixedNumbers.length > 0 && <p><strong>Em todos os jogos</strong> · {fixedNumbers.map(padTwoDigits).join(', ')}</p>}
          {excludedNumbers.length > 0 && <p><strong>Fora dos jogos</strong> · {excludedNumbers.map(padTwoDigits).join(', ')}</p>}
          <button type="button" onClick={onClearSelections}
            className="min-h-11 text-sm font-medium text-slate-600 underline underline-offset-4">
            Limpar marcações
          </button>
        </div>
      )}

      <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
        <div className="flex flex-wrap items-center gap-3 sm:gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className={`w-2.5 h-2.5 rounded-xs inline-block ${config.accentBg}`} />
            <span>Em todos</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs inline-block bg-rose-100 border border-rose-300" />
            <span>Excluída</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-1 rounded-full inline-block bg-amber-500" />
            <span>Último</span>
          </span>
          {hasDraws && (
            <span className="inline-flex items-center gap-1.5">
              <span className={`w-2.5 h-2.5 rounded-xs inline-block border ${theme.softSurface}`} />
              <span>Forte</span>
            </span>
          )}
        </div>

        <div className="hidden sm:block font-mono tabular-nums text-slate-700 min-h-[18px]">
          {activeStat ? (
            hasDraws ? (
              <span>
                Dezena {padTwoDigits(activeStat.number)} · Total:{' '}
                <strong>{activeStat.totalFreq}</strong> · Últ. 30:{' '}
                <strong>{activeStat.recentFreq}</strong> · Atraso:{' '}
                <strong>{activeStat.currentDelay}</strong> · Peso:{' '}
                <strong>{Math.round(activeStat.hybridScore * 100)}%</strong>
              </span>
            ) : (
              <span>
                Dezena {padTwoDigits(activeStat.number)} · Sem planilha
              </span>
            )
          ) : (
            <span className="text-slate-400">
              Passe o cursor para inspecionar métricas
            </span>
          )}
        </div>
      </div>
    </section>
  );
}
