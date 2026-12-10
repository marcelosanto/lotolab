import type { DrawRecord, ModalityId, ParsedWorkbookResult } from '../types/lottery';
import type { BacktestResult } from './backtestEngine';
import type { FechamentoOptions, FechamentoOutcome } from './fechamentoEngine';

type Tasks = {
  spreadsheet: { input: { buffer: ArrayBuffer; fileName: string }; output: ParsedWorkbookResult };
  fechamento: { input: FechamentoOptions; output: FechamentoOutcome };
  backtest: { input: { modality: ModalityId; draws: DrawRecord[] }; output: BacktestResult };
};

export type WorkerRequest = {
  [K in keyof Tasks]: { task: K; input: Tasks[K]['input'] };
}[keyof Tasks];

export function runTask<K extends keyof Tasks>(
  task: K,
  input: Tasks[K]['input'],
  { transfer = [], signal }: { transfer?: Transferable[]; signal?: AbortSignal } = {},
): Promise<Tasks[K]['output']> {
  return new Promise((resolve, reject) => {
    signal?.throwIfAborted();
    const worker = new Worker(new URL('./taskWorker.ts', import.meta.url), { type: 'module' });
    const cleanup = () => {
      worker.terminate();
      signal?.removeEventListener('abort', abort);
    };
    const abort = () => {
      cleanup();
      reject(signal?.reason);
    };
    signal?.addEventListener('abort', abort, { once: true });
    worker.onmessage = ({ data }) => {
      cleanup();
      if (data.ok) resolve(data.result);
      else reject(new Error(data.message));
    };
    worker.onerror = worker.onmessageerror = () => {
      cleanup();
      reject(new Error('Falha ao executar o processamento em segundo plano.'));
    };
    try {
      worker.postMessage({ task, input }, transfer);
    } catch (error) {
      cleanup();
      reject(error);
    }
  });
}
