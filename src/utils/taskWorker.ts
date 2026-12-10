import type { WorkerRequest } from './taskClient';

self.onmessage = async ({ data }: MessageEvent<WorkerRequest>) => {
  try {
    switch (data.task) {
      case 'spreadsheet': {
        const { parseLotteryArrayBuffer } = await import('./excelParser');
        const { buffer, fileName } = data.input;
        self.postMessage({ ok: true, result: parseLotteryArrayBuffer(buffer, fileName) });
        break;
      }
      case 'fechamento': {
        const { runFechamentoSetCover } = await import('./fechamentoEngine');
        self.postMessage({ ok: true, result: runFechamentoSetCover(data.input) });
        break;
      }
      case 'backtest': {
        const { runBacktest } = await import('./backtestEngine');
        self.postMessage({ ok: true, result: runBacktest(data.input.modality, data.input.draws) });
        break;
      }
    }
  } catch (error) {
    self.postMessage({ ok: false, message: error instanceof Error ? error.message : String(error) });
  }
};
