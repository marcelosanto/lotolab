import { useState } from 'react';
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
    <section className={`bg-white border ${theme.cardBorder} rounded-xl p-4 sm:p-6`}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Volante · {config.name}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
            {fixedNumbers.length} fixas · {excludedNumbers.length} excluídas
          </p>
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-2">
          <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => setMode('fixar')}
              className={`min-h-[36px] px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'fixar'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Fixar
            </button>
            <button
              type="button"
              onClick={() => setMode('excluir')}
              className={`min-h-[36px] px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'excluir'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Excluir
            </button>
          </div>

          {(fixedNumbers.length > 0 || excludedNumbers.length > 0) && (
            <button
              type="button"
              onClick={onClearSelections}
              className="min-h-[36px] px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Limpar
            </button>
          )}
        </div>
      </div>

      <div className={`grid ${gridColsClass} gap-1.5 sm:gap-2 mt-4 sm:mt-5`}>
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
              aria-label={`Dezena ${padTwoDigits(stat.number)}${isFixed ? ' fixada' : isExcluded ? ' excluída' : ''}`}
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

      <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
        <div className="flex flex-wrap items-center gap-3 sm:gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className={`w-2.5 h-2.5 rounded-xs inline-block ${config.accentBg}`} />
            <span>Fixa</span>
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
