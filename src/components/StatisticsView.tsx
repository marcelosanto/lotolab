import { ArrowUpDown, Download, FileSpreadsheet, FolderOpen } from 'lucide-react';
import { useMemo, useState } from 'react';
import { HistoricalSummary, ModalityId, NumberStat } from '../types/lottery';
import { MODALITIES, padTwoDigits } from '../utils/lotteryConfig';
import { LotteryBall } from './LotteryBall';

type SortField = 'number' | 'totalFreq' | 'recentFreq' | 'currentDelay' | 'hybridScore';
type QuickFilter = 'todas' | 'quentes' | 'atrasadas';

interface StatisticsViewProps {
  modality: ModalityId;
  stats: NumberStat[];
  summary: HistoricalSummary;
  onTriggerUpload: () => void;
  onLoadFolderSpreadsheet: () => void;
}

export function StatisticsView({
  modality,
  stats,
  summary,
  onTriggerUpload,
  onLoadFolderSpreadsheet,
}: StatisticsViewProps) {
  const config = MODALITIES[modality];
  const theme = config.theme;
  const [sortField, setSortField] = useState<SortField>('hybridScore');
  const [sortAsc, setSortAsc] = useState(false);
  const [quickFilter, setQuickFilter] = useState<QuickFilter>('todas');

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortAsc((prev) => !prev);
    } else {
      setSortField(field);
      setSortAsc(field === 'number');
    }
  };

  const displayedStats = useMemo(() => {
    const sorted = [...stats].sort((a, b) => {
      const diff = a[sortField] - b[sortField];
      return sortAsc ? diff : -diff;
    });

    if (quickFilter === 'quentes') {
      return [...stats]
        .sort((a, b) => b.totalFreq + b.recentFreq * 2 - (a.totalFreq + a.recentFreq * 2))
        .slice(0, Math.min(15, stats.length));
    }
    if (quickFilter === 'atrasadas') {
      return [...stats]
        .sort((a, b) => b.currentDelay - a.currentDelay)
        .slice(0, Math.min(15, stats.length));
    }
    return sorted;
  }, [stats, sortField, sortAsc, quickFilter]);

  if (summary.totalDraws === 0) {
    return (
      <section className={`bg-white border ${theme.cardBorder} rounded-xl p-6 sm:p-10 text-center`}>
        <div className="max-w-lg mx-auto space-y-4">
          <div className={`w-12 h-12 rounded-xl border ${theme.softSurface} flex items-center justify-center mx-auto`}>
            <FileSpreadsheet className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-semibold text-slate-900">
            Nenhuma planilha carregada para {config.name}
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Carregue o arquivo Excel da pasta{' '}
            <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">
              planilhas/{modality}.xlsx
            </code>{' '}
            ou importe sua própria planilha oficial.
          </p>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onLoadFolderSpreadsheet}
              className={`min-h-[44px] px-4 py-2.5 rounded-lg ${theme.primaryBtn} text-sm font-medium inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap`}
            >
              <FolderOpen className="w-4 h-4" />
              <span>Abrir planilhas/{modality}.xlsx</span>
            </button>
            <button
              type="button"
              onClick={onTriggerUpload}
              className="min-h-[44px] px-4 py-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-sm font-medium inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Importar Arquivo</span>
            </button>
            <a
              href={config.excelPath}
              download={`${modality}.xlsx`}
              className="min-h-[44px] px-4 py-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              <span>Baixar {modality}.xlsx</span>
            </a>
          </div>
        </div>
      </section>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* KPI Summary Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className={`bg-white border ${theme.cardBorder} rounded-xl p-4 sm:p-5`}>
          <div className="text-xs font-medium text-slate-500">Concursos</div>
          <div className={`mt-1 text-xl sm:text-2xl font-bold font-mono tabular-nums ${theme.brandText}`}>
            {summary.totalDraws}
          </div>
          <div className="mt-0.5 text-[11px] sm:text-xs text-slate-500 tabular-nums">
            Recente: {summary.recentWindow}
          </div>
        </div>

        <div className={`bg-white border ${theme.cardBorder} rounded-xl p-4 sm:p-5`}>
          <div className="text-xs font-medium text-slate-500">Soma média</div>
          <div className={`mt-1 text-xl sm:text-2xl font-bold font-mono tabular-nums ${theme.brandText}`}>
            {summary.avgSum}
          </div>
          <div className="mt-0.5 text-[11px] sm:text-xs text-slate-500 tabular-nums">
            {summary.minSum} a {summary.maxSum}
          </div>
        </div>

        <div className={`bg-white border ${theme.cardBorder} rounded-xl p-4 sm:p-5`}>
          <div className="text-xs font-medium text-slate-500">Média de pares</div>
          <div className={`mt-1 text-xl sm:text-2xl font-bold font-mono tabular-nums ${theme.brandText}`}>
            {summary.avgEven}
          </div>
          <div className="mt-0.5 text-[11px] sm:text-xs text-slate-500 tabular-nums">
            De {config.pickCount} dezenas
          </div>
        </div>

        <div className={`bg-white border ${theme.cardBorder} rounded-xl p-4 sm:p-5`}>
          <div className="text-xs font-medium text-slate-500">Repetições seguidas</div>
          <div className={`mt-1 text-xl sm:text-2xl font-bold font-mono tabular-nums ${theme.brandText}`}>
            {summary.avgRepeatLast}
          </div>
          <div className="mt-0.5 text-[11px] sm:text-xs text-slate-500 tabular-nums">
            Consec. médio: {summary.avgConsecutive}
          </div>
        </div>
      </section>

      {/* Latest Draw Bar */}
      {summary.latestDraw && (
        <section className={`bg-white border ${theme.cardBorder} rounded-xl p-4 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4`}>
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Último Concurso · #{summary.latestDraw.concurso}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              {summary.latestDraw.data ? `Sorteio em ${summary.latestDraw.data}` : 'Base do último sorteio'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {summary.latestDraw.numbers.map((n) => (
              <LotteryBall key={n} number={n} modality={modality} size="sm" />
            ))}
          </div>
        </section>
      )}

      {/* Frequency & Delay Table */}
      <section className={`bg-white border ${theme.cardBorder} rounded-xl overflow-hidden`}>
        <div className="p-4 sm:p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Estatísticas · {config.name}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              40% total + 35% últimos {summary.recentWindow} + 25% atraso
            </p>
          </div>

          <div className="grid grid-cols-3 sm:inline-flex items-center p-1 bg-slate-100 rounded-lg">
            {(
              [
                { id: 'todas', label: 'Todas' },
                { id: 'quentes', label: 'Quentes' },
                { id: 'atrasadas', label: 'Atrasadas' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setQuickFilter(tab.id)}
                className={`min-h-[36px] px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  quickFilter === tab.id
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4 sm:px-6">
                  <button
                    type="button"
                    onClick={() => handleSort('number')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer"
                  >
                    <span>Dezena</span>
                    <ArrowUpDown className="w-3.5 h-3.5" />
                  </button>
                </th>
                <th className="py-3 px-3 sm:px-4 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('totalFreq')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer ml-auto"
                  >
                    <span>Total</span>
                    <ArrowUpDown className="w-3.5 h-3.5" />
                  </button>
                </th>
                <th className="hidden sm:table-cell py-3 px-4 text-right">Incidência</th>
                <th className="py-3 px-3 sm:px-4 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('recentFreq')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer ml-auto"
                  >
                    <span>Últ. {summary.recentWindow}</span>
                    <ArrowUpDown className="w-3.5 h-3.5" />
                  </button>
                </th>
                <th className="py-3 px-3 sm:px-4 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('currentDelay')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer ml-auto"
                  >
                    <span>Atraso</span>
                    <ArrowUpDown className="w-3.5 h-3.5" />
                  </button>
                </th>
                <th className="py-3 px-4 sm:px-6 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('hybridScore')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer ml-auto"
                  >
                    <span>Híbrido</span>
                    <ArrowUpDown className="w-3.5 h-3.5" />
                  </button>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {displayedStats.map((row) => {
                const pct =
                  summary.totalDraws > 0
                    ? ((row.totalFreq / summary.totalDraws) * 100).toFixed(1)
                    : '0.0';
                const hybridPct = Math.round(row.hybridScore * 100);
                const isLatest = summary.latestDraw?.numbers.includes(row.number) ?? false;

                return (
                  <tr key={row.number} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-2.5 px-4 sm:px-6">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`inline-flex items-center justify-center w-8 h-8 rounded-full font-mono tabular-nums text-xs font-bold ${
                            isLatest
                              ? `${config.ballBg}`
                              : 'bg-slate-100 text-slate-900'
                          }`}
                        >
                          {padTwoDigits(row.number)}
                        </span>
                        {isLatest && (
                          <span className={`hidden sm:inline text-xs font-medium ${config.accentText}`}>
                            Último
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 sm:px-4 text-right font-mono tabular-nums font-medium text-slate-900">
                      {row.totalFreq}
                    </td>
                    <td className="hidden sm:table-cell py-2.5 px-4 text-right font-mono tabular-nums text-slate-600">
                      {pct}%
                    </td>
                    <td className="py-2.5 px-3 sm:px-4 text-right font-mono tabular-nums text-slate-900">
                      {row.recentFreq}
                    </td>
                    <td className="py-2.5 px-3 sm:px-4 text-right font-mono tabular-nums">
                      <span
                        className={
                          row.currentDelay >= 10
                            ? 'text-amber-700 font-semibold'
                            : 'text-slate-700'
                        }
                      >
                        {row.currentDelay}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 sm:px-6 text-right">
                      <div className="inline-flex items-center gap-3 justify-end">
                        <div className="w-20 h-1.5 bg-slate-100 rounded-full overflow-hidden hidden md:block">
                          <div
                            className={`h-full rounded-full ${theme.accentBar}`}
                            style={{ width: `${Math.max(4, hybridPct)}%` }}
                          />
                        </div>
                        <span className="font-mono tabular-nums font-semibold text-slate-900 w-10 text-right">
                          {hybridPct}%
                        </span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
