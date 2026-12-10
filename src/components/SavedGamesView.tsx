import {
  Award,
  Check,
  Copy,
  Download,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  MoreHorizontal,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { ChangeEvent, useMemo, useRef, useState } from 'react';
import { DrawRecord, ModalityId, SavedGame } from '../types/lottery';
import { getPrizeTierInfo, MODALITIES, STRATEGIES } from '../utils/lotteryConfig';
import { LotteryBall } from './LotteryBall';

interface SavedGamesViewProps {
  modality: ModalityId;
  savedGames: SavedGame[];
  draws: DrawRecord[];
  onDeleteGame: (id: string) => void;
  onClearModality: () => void;
  onExportBackupJson: () => void;
  onImportBackupJson: (file: File) => void;
  onExportTxt: () => void;
  onLoadFolderSpreadsheet: () => void;
  onTriggerUpload: () => void;
  backupNotice: string | null;
}

export function SavedGamesView({
  modality,
  savedGames,
  draws,
  onDeleteGame,
  onClearModality,
  onExportBackupJson,
  onImportBackupJson,
  onExportTxt,
  onLoadFolderSpreadsheet,
  onTriggerUpload,
  backupNotice,
}: SavedGamesViewProps) {
  const config = MODALITIES[modality];
  const theme = config.theme;

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedConcurso, setSelectedConcurso] = useState<number | 'latest'>('latest');
  const [checkEnabled, setCheckEnabled] = useState(true);
  const [sortByHits, setSortByHits] = useState(true);
  const [confirmClear, setConfirmClear] = useState(false);
  const [showMobileActions, setShowMobileActions] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const backupInputRef = useRef<HTMLInputElement | null>(null);

  const recentDrawsDesc = useMemo(
    () => [...draws].reverse().slice(0, 50),
    [draws]
  );

  const targetDraw = useMemo(() => {
    if (draws.length === 0) return null;
    if (selectedConcurso === 'latest') {
      return draws[draws.length - 1];
    }
    return draws.find((d) => d.concurso === selectedConcurso) ?? draws[draws.length - 1];
  }, [draws, selectedConcurso]);

  const targetSet = useMemo(
    () => new Set(targetDraw?.numbers ?? []),
    [targetDraw]
  );

  const isChecking = Boolean(targetDraw && checkEnabled);

  const gamesWithHits = useMemo(() => {
    return savedGames.map((game) => {
      const hits = targetDraw
        ? game.numbers.filter((n) => targetSet.has(n)).length
        : 0;
      const prizeInfo = targetDraw ? getPrizeTierInfo(modality, hits) : null;
      return { game, hits, prizeInfo };
    });
  }, [savedGames, targetDraw, targetSet, modality]);

  const checkSummary = useMemo(() => {
    if (!targetDraw || savedGames.length === 0) {
      return { total: savedGames.length, bestHits: 0, prizeCount: 0 };
    }
    let bestHits = 0;
    let prizeCount = 0;
    for (const item of gamesWithHits) {
      if (item.hits > bestHits) bestHits = item.hits;
      if (item.prizeInfo?.isPrize) prizeCount += 1;
    }
    return { total: savedGames.length, bestHits, prizeCount };
  }, [targetDraw, savedGames.length, gamesWithHits]);

  const displayedGames = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = !q
      ? gamesWithHits
      : gamesWithHits.filter(({ game }) => {
          if (game.signature.includes(q)) return true;
          const parts = q.split(/[\s,-]+/).filter(Boolean);
          return parts.every((p) => {
            const padded = p.padStart(2, '0');
            return game.signature.includes(padded);
          });
        });

    if (isChecking && sortByHits) {
      return [...filtered].sort((a, b) => b.hits - a.hits);
    }
    return filtered;
  }, [gamesWithHits, searchQuery, isChecking, sortByHits]);

  const strategyLabel = (id: SavedGame['strategy']) =>
    STRATEGIES.find((s) => s.id === id)?.label ?? id;

  const handleCopy = async (game: SavedGame) => {
    try {
      await navigator.clipboard.writeText(game.signature);
      setCopiedId(game.id);
      window.setTimeout(() => {
        setCopiedId((curr) => (curr === game.id ? null : curr));
      }, 1500);
    } catch {
      // Ignore clipboard error
    }
  };

  const handleBackupFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onImportBackupJson(file);
    }
    e.target.value = '';
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Dedicated Conferidor Panel */}
      <section className={`bg-white border ${theme.cardBorder} rounded-xl p-4 sm:p-6`}>
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Conferidor · {config.name}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Compare seus jogos salvos contra o concurso selecionado.
            </p>
          </div>

          {draws.length > 0 && targetDraw && (
            <div className="flex flex-wrap items-center gap-3">
              <select
                aria-label="Selecionar concurso para conferência"
                value={selectedConcurso === 'latest' ? targetDraw.concurso : selectedConcurso}
                onChange={(e) => setSelectedConcurso(Number(e.target.value))}
                className={`h-10 px-3 rounded-lg border border-slate-200 bg-white text-xs font-mono tabular-nums text-slate-900 focus:outline-none ${theme.focusBorder}`}
              >
                {recentDrawsDesc.map((d, idx) => (
                  <option key={d.concurso} value={d.concurso}>
                    #{d.concurso}
                    {d.data ? ` (${d.data})` : ''}
                    {idx === 0 ? ' — Último' : ''}
                  </option>
                ))}
              </select>

              <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={checkEnabled}
                  onChange={(e) => setCheckEnabled(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-slate-900"
                />
                <span>Destacar</span>
              </label>

              <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={sortByHits}
                  onChange={(e) => setSortByHits(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-slate-900"
                />
                <span>Maior pontuação</span>
              </label>
            </div>
          )}
        </div>

        {targetDraw ? (
          <div className="mt-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-2">
              <div className="text-xs font-medium text-slate-600 tabular-nums">
                Sorteio <strong className="text-slate-900">#{targetDraw.concurso}</strong>
                {targetDraw.data ? ` · ${targetDraw.data}` : ''}
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {targetDraw.numbers.map((n) => (
                  <LotteryBall key={n} number={n} modality={modality} size="sm" />
                ))}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4 shrink-0 border-t lg:border-t-0 lg:border-l border-slate-100 pt-3 lg:pt-0 lg:pl-6">
              <div>
                <div className="text-[11px] font-medium text-slate-500">Conferidos</div>
                <div className="text-lg font-bold font-mono tabular-nums text-slate-900">
                  {checkSummary.total}
                </div>
              </div>
              <div>
                <div className="text-[11px] font-medium text-slate-500">Melhor</div>
                <div className={`text-lg font-bold font-mono tabular-nums ${config.accentText}`}>
                  {checkSummary.bestHits}
                </div>
              </div>
              <div>
                <div className="text-[11px] font-medium text-slate-500">Premiados</div>
                <div className="text-lg font-bold font-mono tabular-nums text-amber-700">
                  {checkSummary.prizeCount}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-4 p-4 rounded-lg bg-slate-50 border border-slate-200">
            <div className="text-xs text-slate-600 leading-relaxed">
              Carregue a planilha{' '}
              <code className="font-mono bg-white px-1.5 py-0.5 rounded border border-slate-200">
                planilhas/{modality}.xlsx
              </code>{' '}
              para conferir acertos.
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onLoadFolderSpreadsheet}
                className={`min-h-[40px] px-3.5 py-2 rounded-lg ${theme.primaryBtn} text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap`}
              >
                <FolderOpen className="w-3.5 h-3.5" />
                <span>Carregar {modality}.xlsx</span>
              </button>
              <button
                type="button"
                onClick={onTriggerUpload}
                className="min-h-[40px] px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>Importar Excel</span>
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Saved Games List & Backup Management */}
      <section className={`bg-white border ${theme.cardBorder} rounded-xl p-4 sm:p-6`}>
        <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Jogos Salvos · {config.name}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              {savedGames.length}{' '}
              {savedGames.length === 1 ? 'jogo salvo' : 'jogos salvos'}
            </p>
          </div>

          {/* Mobile compact actions trigger */}
          <button
            type="button"
            onClick={() => setShowMobileActions((prev) => !prev)}
            className="sm:hidden min-h-[40px] px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 text-xs font-medium text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <MoreHorizontal className="w-4 h-4" />
            <span>Backup</span>
          </button>

          {/* Desktop actions */}
          <div className="hidden sm:flex flex-wrap items-center gap-2">
            <input
              ref={backupInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleBackupFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => backupInputRef.current?.click()}
              className="px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Importar JSON</span>
            </button>

            <button
              type="button"
              onClick={onExportBackupJson}
              className="px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Exportar JSON</span>
            </button>

            {savedGames.length > 0 && (
              <button
                type="button"
                onClick={onExportTxt}
                className="px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Baixar TXT</span>
              </button>
            )}

            {savedGames.length > 0 && !confirmClear && (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="px-3.5 py-2 rounded-lg border border-rose-200 bg-rose-50/70 hover:bg-rose-100 text-xs font-medium text-rose-700 inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Limpar</span>
              </button>
            )}

            {confirmClear && (
              <div className="inline-flex items-center gap-2 bg-rose-50 border border-rose-200 rounded-lg px-3 py-1.5">
                <span className="text-xs font-medium text-rose-800">
                  Apagar tudo?
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onClearModality();
                    setConfirmClear(false);
                  }}
                  className="px-2.5 py-1 rounded bg-rose-700 hover:bg-rose-800 text-white text-xs font-semibold cursor-pointer"
                >
                  Sim
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="px-2 py-1 rounded text-xs font-medium text-slate-700 hover:text-slate-900 cursor-pointer"
                >
                  Cancelar
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Mobile expandable backup menu */}
        {showMobileActions && (
          <div className="sm:hidden grid grid-cols-2 gap-2 pt-3 pb-1 border-b border-slate-100">
            <button
              type="button"
              onClick={() => backupInputRef.current?.click()}
              className="min-h-[44px] px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 inline-flex items-center justify-center gap-1.5"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Importar JSON</span>
            </button>
            <button
              type="button"
              onClick={onExportBackupJson}
              className="min-h-[44px] px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 inline-flex items-center justify-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Exportar JSON</span>
            </button>
            {savedGames.length > 0 && (
              <button
                type="button"
                onClick={onExportTxt}
                className="min-h-[44px] px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 inline-flex items-center justify-center gap-1.5"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Baixar TXT</span>
              </button>
            )}
            {savedGames.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  if (confirmClear) {
                    onClearModality();
                    setConfirmClear(false);
                    setShowMobileActions(false);
                  } else {
                    setConfirmClear(true);
                  }
                }}
                className="min-h-[44px] px-3 py-2 rounded-lg border border-rose-200 bg-rose-50 text-xs font-medium text-rose-700 inline-flex items-center justify-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{confirmClear ? 'Confirmar' : 'Limpar Lista'}</span>
              </button>
            )}
          </div>
        )}

        {backupNotice && (
          <div className={`mt-4 p-3.5 rounded-lg border text-xs ${theme.softSurface}`}>
            {backupNotice}
          </div>
        )}

        {savedGames.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[220px] max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar dezenas (ex: 05 14)..."
                className={`w-full h-11 sm:h-10 pl-9 pr-3 rounded-lg border border-slate-200 text-sm font-mono text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:outline-none ${theme.focusBorder}`}
              />
            </div>

            {isChecking && (
              <div className="hidden sm:flex text-xs text-slate-500 items-center gap-3">
                <span className="inline-flex items-center gap-1.5">
                  <span className={`w-3 h-3 rounded-full inline-block ${config.accentBg} ring-2 ring-amber-400`} />
                  <span>Sorteada</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-full inline-block bg-slate-100 border border-slate-300" />
                  <span>Não sorteada</span>
                </span>
              </div>
            )}
          </div>
        )}

        {savedGames.length === 0 ? (
          <div className="py-12 text-center">
            <p className="text-sm font-medium text-slate-700">
              Nenhum jogo salvo para {config.name}.
            </p>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto leading-relaxed">
              Salve palpites na aba Gerador para impedir repetições e conferir acertos aqui.
            </p>
          </div>
        ) : displayedGames.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-500">
            Nenhum jogo corresponde à busca &ldquo;{searchQuery}&rdquo;.
          </div>
        ) : (
          <div className="divide-y divide-slate-100 mt-3">
            {displayedGames.map(({ game, hits, prizeInfo }) => {
              const isCopied = copiedId === game.id;

              return (
                <div key={game.id} className="py-4 flex flex-col gap-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 tabular-nums">
                      <span className="font-semibold text-slate-800">
                        {strategyLabel(game.strategy)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>Soma {game.sum}</span>

                      {isChecking && targetDraw && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span
                            className={`inline-flex items-center gap-1 font-semibold ${
                              prizeInfo?.isPrize
                                ? 'text-amber-700'
                                : hits > 0
                                  ? config.accentText
                                  : 'text-slate-500'
                            }`}
                          >
                            {prizeInfo?.isPrize && <Award className="w-3.5 h-3.5" />}
                            <span>
                              {hits} {hits === 1 ? 'acerto' : 'acertos'}
                              {prizeInfo ? ` (${prizeInfo.label})` : ''}
                            </span>
                          </span>
                        </>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleCopy(game)}
                        className="min-h-[36px] px-2.5 py-1.5 rounded-md border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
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
                        onClick={() => onDeleteGame(game.id)}
                        aria-label={`Remover jogo ${game.signature}`}
                        className="min-h-[36px] px-2.5 py-1.5 rounded-md border border-slate-200 text-xs font-medium text-rose-700 hover:bg-rose-50 hover:border-rose-200 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Excluir</span>
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {game.numbers.map((num) => {
                      const isHit = isChecking && targetSet.has(num);
                      const isDimmed = isChecking && !isHit;
                      return (
                        <LotteryBall
                          key={num}
                          number={num}
                          modality={modality}
                          matched={isHit}
                          dimmed={isDimmed}
                          size="sm"
                        />
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
