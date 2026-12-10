import { ModalityId, SavedGame } from '../types/lottery';
import { formatCanonicalSignature, MODALITIES } from './lotteryConfig';

export function loadSavedGames(modality: ModalityId): SavedGame[] {
  const key = MODALITIES[modality].storageKey;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is SavedGame =>
        Boolean(item) &&
        Array.isArray(item.numbers) &&
        typeof item.signature === 'string' &&
        item.modality === modality
    );
  } catch {
    return [];
  }
}

export function persistSavedGames(modality: ModalityId, games: SavedGame[]): void {
  const key = MODALITIES[modality].storageKey;
  try {
    localStorage.setItem(key, JSON.stringify(games));
  } catch {
    // Ignore storage quota errors silently while keeping in-memory state consistent
  }
}

export function mergeGamesDeduped(
  existing: SavedGame[],
  incoming: SavedGame[]
): {
  merged: SavedGame[];
  addedCount: number;
  skippedCount: number;
} {
  const existingSignatures = new Set(existing.map((g) => g.signature));
  const toAdd: SavedGame[] = [];
  let skippedCount = 0;

  for (const item of incoming) {
    const normalizedSig = formatCanonicalSignature(item.numbers);
    if (existingSignatures.has(normalizedSig)) {
      skippedCount += 1;
      continue;
    }
    existingSignatures.add(normalizedSig);
    toAdd.push({
      ...item,
      signature: normalizedSig,
    });
  }

  return {
    merged: [...toAdd, ...existing],
    addedCount: toAdd.length,
    skippedCount,
  };
}

export interface BackupPayload {
  version: number;
  exportedAt: string;
  gamesByModality: Record<ModalityId, SavedGame[]>;
}

export function exportAllSavedBackup(): BackupPayload {
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    gamesByModality: {
      lotofacil: loadSavedGames('lotofacil'),
      megasena: loadSavedGames('megasena'),
      quina: loadSavedGames('quina'),
    },
  };
}

export function downloadJsonFile(data: unknown, filename: string): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function downloadGamesTxt(modality: ModalityId, games: SavedGame[]): void {
  const config = MODALITIES[modality];
  const lines = [
    `${config.name} - Jogos Salvos (${games.length})`,
    `Exportado em: ${new Date().toLocaleString('pt-BR')}`,
    '------------------------------------------------------------',
    ...games.map(
      (g, idx) =>
        `${String(idx + 1).padStart(2, '0')}. ${g.signature} | Soma: ${g.sum} | P/I: ${g.evenCount}/${g.oddCount}`
    ),
  ];

  const blob = new Blob([lines.join('\n')], {
    type: 'text/plain;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `jogos_${modality}_${new Date().toISOString().slice(0, 10)}.txt`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
