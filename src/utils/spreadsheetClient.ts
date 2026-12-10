import type { ModalityId } from '../types/lottery';
import { MODALITIES } from './lotteryConfig';
import { runTask } from './taskClient';

export async function parseLotterySpreadsheet(file: File, signal?: AbortSignal) {
  const buffer = await file.arrayBuffer();
  return runTask('spreadsheet', { buffer, fileName: file.name }, { transfer: [buffer], signal });
}

export async function loadFolderSpreadsheet(modality: ModalityId, signal?: AbortSignal) {
  const { excelPath } = MODALITIES[modality];
  const response = await fetch(excelPath, { signal });
  if (!response.ok) {
    throw new Error(`Não foi possível abrir a planilha ${excelPath} da pasta planilhas.`);
  }
  const buffer = await response.arrayBuffer();
  return runTask('spreadsheet', { buffer, fileName: `${modality}.xlsx` }, { transfer: [buffer], signal });
}
