import * as XLSX from 'xlsx';
import { DrawRecord, ModalityId, ParsedWorkbookResult } from '../types/lottery';
import { formatCanonicalSignature, MODALITIES } from './lotteryConfig';

function normalizeCellText(value: unknown): string {
  if (value === null || value === undefined) return '';
  return String(value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
}

function parseInteger(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) {
    const rounded = Math.trunc(value);
    return rounded === value ? rounded : null;
  }
  if (typeof value === 'string') {
    const cleaned = value.trim();
    if (!/^\d+$/.test(cleaned)) return null;
    const parsed = Number.parseInt(cleaned, 10);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function formatDateCell(value: unknown): string | undefined {
  if (value === null || value === undefined || value === '') return undefined;
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    const dd = String(value.getDate()).padStart(2, '0');
    const mm = String(value.getMonth() + 1).padStart(2, '0');
    const yyyy = value.getFullYear();
    return `${dd}/${mm}/${yyyy}`;
  }
  if (typeof value === 'number' && value > 20000 && value < 80000) {
    const parsed = XLSX.SSF.parse_date_code(value);
    if (parsed) {
      const dd = String(parsed.d).padStart(2, '0');
      const mm = String(parsed.m).padStart(2, '0');
      return `${dd}/${mm}/${parsed.y}`;
    }
  }
  const str = String(value).trim();
  return str.length > 0 ? str : undefined;
}

function detectModality(ballCount: number, maxNumberFound: number): {
  modality: ModalityId;
  reason: string;
} {
  if (ballCount >= 14 || (maxNumberFound <= 25 && ballCount >= 11)) {
    return {
      modality: 'lotofacil',
      reason: `Detectado automaticamente como Lotofácil (${ballCount} bolas por concurso, maior dezena ${maxNumberFound}).`,
    };
  }
  if (ballCount === 6 && maxNumberFound <= 60) {
    return {
      modality: 'megasena',
      reason: `Detectado automaticamente como Mega-Sena (${ballCount} bolas por concurso, maior dezena ${maxNumberFound}).`,
    };
  }
  if (ballCount === 5 && maxNumberFound <= 80) {
    return {
      modality: 'quina',
      reason: `Detectado automaticamente como Quina (${ballCount} bolas por concurso, maior dezena ${maxNumberFound}).`,
    };
  }
  if (maxNumberFound <= 25) {
    return {
      modality: 'lotofacil',
      reason: `Detectado como Lotofácil pelo intervalo de dezenas (até ${maxNumberFound}).`,
    };
  }
  if (maxNumberFound <= 60) {
    return {
      modality: 'megasena',
      reason: `Detectado como Mega-Sena pelo intervalo de dezenas (até ${maxNumberFound}).`,
    };
  }
  return {
    modality: 'quina',
    reason: `Detectado como Quina pelo intervalo de dezenas (até ${maxNumberFound}).`,
  };
}

export function parseLotteryArrayBuffer(
  buffer: ArrayBuffer,
  fileName: string
): ParsedWorkbookResult {
  const workbook = XLSX.read(buffer, { type: 'array', cellDates: true });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    throw new Error('A planilha não contém nenhuma aba legível.');
  }

  const sheet = workbook.Sheets[firstSheetName];
  const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
    header: 1,
    defval: '',
    raw: true,
  });

  if (rows.length === 0) {
    throw new Error('A planilha está vazia.');
  }

  let headerRowIndex = -1;
  let concursoColIndex = -1;

  for (let r = 0; r < Math.min(rows.length, 40); r += 1) {
    const row = rows[r];
    if (!Array.isArray(row)) continue;
    for (let c = 0; c < row.length; c += 1) {
      const normalized = normalizeCellText(row[c]);
      if (normalized === 'concurso' || normalized.startsWith('concurso')) {
        headerRowIndex = r;
        concursoColIndex = c;
        break;
      }
    }
    if (headerRowIndex !== -1) break;
  }

  if (headerRowIndex === -1 || concursoColIndex === -1) {
    throw new Error(
      'Cabeçalho "Concurso" não encontrado nas primeiras 40 linhas. Verifique se a planilha está no formato asloterias (.xlsx ou .csv).'
    );
  }

  const headerRow = rows[headerRowIndex] as unknown[];
  let dataColIndex = -1;
  const labeledBallCols: number[] = [];

  for (let c = 0; c < headerRow.length; c += 1) {
    if (c === concursoColIndex) continue;
    const text = normalizeCellText(headerRow[c]);
    if (dataColIndex === -1 && (text === 'data' || text.includes('data') || text.includes('sorteio'))) {
      dataColIndex = c;
      continue;
    }
    if (
      /^bola\s*\d+$/.test(text) ||
      /^b\s*\d+$/.test(text) ||
      /^dezena\s*\d+$/.test(text) ||
      /^d\s*\d+$/.test(text) ||
      /^n\s*\d+$/.test(text)
    ) {
      labeledBallCols.push(c);
    }
  }

  let ballCols = labeledBallCols;

  if (ballCols.length < 5) {
    const candidateCols: number[] = [];
    const sampleRows = rows.slice(headerRowIndex + 1, headerRowIndex + 15);
    for (let c = concursoColIndex + 1; c < headerRow.length; c += 1) {
      if (c === dataColIndex) continue;
      let validCount = 0;
      let checked = 0;
      for (const row of sampleRows) {
        if (!Array.isArray(row)) continue;
        const val = parseInteger(row[c]);
        if (row[c] !== '' && row[c] !== null && row[c] !== undefined) {
          checked += 1;
          if (val !== null && val >= 1 && val <= 80) {
            validCount += 1;
          }
        }
      }
      if (checked > 0 && validCount / checked >= 0.8) {
        candidateCols.push(c);
      }
    }
    if (candidateCols.length >= 5) {
      ballCols = candidateCols;
    }
  }

  if (ballCols.length < 5) {
    throw new Error(
      'Não foi possível identificar as colunas das dezenas sorteadas (bola 1 ... bola N) após a linha "Concurso".'
    );
  }

  const rawDraws: Array<{ concurso: number; data?: string; numbers: number[] }> = [];
  const warnings: string[] = [];
  let maxNumberFound = 0;

  for (let r = headerRowIndex + 1; r < rows.length; r += 1) {
    const row = rows[r];
    if (!Array.isArray(row)) continue;

    const concurso = parseInteger(row[concursoColIndex]);
    if (concurso === null || concurso <= 0) continue;

    const numbers: number[] = [];
    for (const c of ballCols) {
      const val = parseInteger(row[c]);
      if (val !== null && val >= 1 && val <= 100) {
        numbers.push(val);
        if (val > maxNumberFound) maxNumberFound = val;
      }
    }

    if (numbers.length === 0) continue;

    const uniqueSorted = Array.from(new Set(numbers)).sort((a, b) => a - b);
    rawDraws.push({
      concurso,
      data: dataColIndex !== -1 ? formatDateCell(row[dataColIndex]) : undefined,
      numbers: uniqueSorted,
    });
  }

  if (rawDraws.length === 0) {
    throw new Error('Nenhum concurso válido encontrado abaixo da linha de cabeçalho.');
  }

  const avgBallCount = Math.round(
    rawDraws.reduce((acc, d) => acc + d.numbers.length, 0) / rawDraws.length
  );
  const { modality, reason } = detectModality(avgBallCount, maxNumberFound);
  const modalityConfig = MODALITIES[modality];

  const validDraws: DrawRecord[] = [];
  const seenConcursos = new Set<number>();

  for (const item of rawDraws) {
    if (seenConcursos.has(item.concurso)) continue;
    const filtered = item.numbers.filter((n) => n >= 1 && n <= modalityConfig.maxNumber);
    if (filtered.length !== modalityConfig.pickCount) {
      warnings.push(
        `Concurso ${item.concurso} ignorado (${filtered.length} dezenas válidas; esperado ${modalityConfig.pickCount}).`
      );
      continue;
    }
    seenConcursos.add(item.concurso);
    validDraws.push({
      concurso: item.concurso,
      data: item.data,
      numbers: filtered,
      signature: formatCanonicalSignature(filtered),
    });
  }

  if (validDraws.length === 0) {
    throw new Error(
      `Foram lidas ${rawDraws.length} linhas, mas nenhuma possui ${modalityConfig.pickCount} dezenas válidas para ${modalityConfig.name}.`
    );
  }

  validDraws.sort((a, b) => a.concurso - b.concurso);

  return {
    modality,
    draws: validDraws,
    fileName,
    detectedReason: reason,
    warnings: warnings.slice(0, 10),
  };
}

export async function parseLotterySpreadsheet(file: File): Promise<ParsedWorkbookResult> {
  const buffer = await file.arrayBuffer();
  return parseLotteryArrayBuffer(buffer, file.name);
}

export async function loadFolderSpreadsheet(modality: ModalityId): Promise<ParsedWorkbookResult> {
  const config = MODALITIES[modality];
  const response = await fetch(config.excelPath);
  if (!response.ok) {
    throw new Error(`Não foi possível abrir a planilha ${config.excelPath} da pasta planilhas.`);
  }
  const buffer = await response.arrayBuffer();
  return parseLotteryArrayBuffer(buffer, `${modality}.xlsx`);
}
