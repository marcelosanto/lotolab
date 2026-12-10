import { useEffect, useRef, useState } from 'react';
import type { DrawRecord, ModalityId } from '../types/lottery';
import type { BacktestResult } from '../utils/backtestEngine';
import { getPrizeTierInfo, getStrategyLabel, MODALITIES } from '../utils/lotteryConfig';
import { runTask } from '../utils/taskClient';

export function BacktestPanel({ modality, draws }: { modality: ModalityId; draws: DrawRecord[] }) {
  const [result, setResult] = useState<BacktestResult | null>(null);
  const [error, setError] = useState('');
  const [running, setRunning] = useState(false);
  const request = useRef<AbortController | null>(null);
  const { theme } = MODALITIES[modality];

  useEffect(() => {
    setResult(null);
    setError('');
    setRunning(false);
    return () => request.current?.abort();
  }, [modality, draws]);

  async function simulate() {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setRunning(true);
    setError('');
    setResult(null);
    try {
      const output = await runTask('backtest', { modality, draws }, { signal: controller.signal });
      if (!controller.signal.aborted) setResult(output);
    } catch (error) {
      if (!controller.signal.aborted) {
        setError(error instanceof Error ? error.message : 'Falha ao comparar as estratégias.');
      }
    } finally {
      if (!controller.signal.aborted) setRunning(false);
    }
  }

  const totalGames = result ? result.contestCount * result.gamesPerContest : 0;

  return (
    <section className={`rounded-xl border bg-white p-4 sm:p-6 space-y-3 ${theme.cardBorder}`}>
      <h2 className="text-base font-semibold">Comparação histórica de estratégias</h2>
      <p className="text-sm text-slate-600">
        Compara 20 jogos por estratégia em cada um dos últimos 60 concursos disponíveis para teste.
        Cada simulação usa somente os concursos anteriores ao sorteio conferido, com pelo menos 30 de histórico.
      </p>
      <button type="button" onClick={simulate} disabled={running || draws.length < 31}
        className={`min-h-11 rounded-lg px-4 text-sm font-semibold disabled:opacity-50 ${theme.primaryBtn}`}>
        {running ? 'Simulando…' : 'Comparar estratégias'}
      </button>
      {running && <p role="status" className="text-sm text-slate-600">Comparando com o sorteio uniforme…</p>}
      {draws.length < 31 && <p className="text-sm text-slate-600">Importe pelo menos 31 concursos distintos.</p>}
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      {result && (
        <div className="space-y-2">
          <p role="status" className="text-sm text-slate-600">
            Concursos {result.firstContest} a {result.lastContest} · {result.contestCount} sorteios ·{' '}
            {totalGames.toLocaleString('pt-BR')} jogos por estratégia
          </p>
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="border-b border-slate-200 text-slate-600">
              <tr>
                <th className="py-2 pr-2" scope="col">Estratégia</th>
                <th className="py-2 px-1 text-right" scope="col">Média de acertos</th>
                <th className="py-2 pl-2 text-right" scope="col">Jogos na faixa de prêmio</th>
              </tr>
            </thead>
            <tbody>
              {result.strategies.map(({ strategy, hitCounts }) => {
                const hits = hitCounts.reduce((sum, count, index) => sum + index * count, 0);
                const prizes = hitCounts.reduce((sum, count, index) =>
                  sum + (getPrizeTierInfo(modality, index)?.isPrize ? count : 0), 0);
                return (
                  <tr key={strategy} className="border-b border-slate-100">
                    <th scope="row" className="py-2 pr-2 font-medium">
                      {strategy === 'aleatorio' ? 'Sorteio uniforme' : getStrategyLabel(strategy)}
                    </th>
                    <td className="px-1 text-right tabular-nums">
                      {(hits / totalGames).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                    <td className="pl-2 text-right tabular-nums">{prizes.toLocaleString('pt-BR')}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="text-xs text-slate-500">Simulação reproduzível, com os filtros combinatórios desativados. Os resultados descrevem o desempenho no histórico importado.</p>
        </div>
      )}
    </section>
  );
}
