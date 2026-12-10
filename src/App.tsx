import { Download, FileSpreadsheet, FolderOpen, UploadCloud, X } from 'lucide-react';
import { ChangeEvent, DragEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FechamentoView } from './components/FechamentoView';
import { GeneratorWorkspace } from './components/GeneratorWorkspace';
import { SavedGamesView } from './components/SavedGamesView';
import { StatisticsView } from './components/StatisticsView';
import {
  DrawRecord,
  FilterConfig,
  GeneratedGame,
  ModalityId,
  SavedGame,
  StrategyId,
} from './types/lottery';
import {
  loadFolderSpreadsheet,
  parseLotterySpreadsheet,
} from './utils/spreadsheetClient';
import { generateGames } from './utils/generatorEngine';
import { createDefaultFilterConfig, MODALITIES } from './utils/lotteryConfig';
import { calculateStatistics } from './utils/statisticsEngine';
import {
  BackupPayload,
  downloadGamesTxt,
  downloadJsonFile,
  exportAllSavedBackup,
  loadSavedGames,
  mergeGamesDeduped,
  persistSavedGames,
} from './utils/storage';

type ActiveTab = 'gerador' | 'estatisticas' | 'salvos';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('gerador');
  const [modality, setModality] = useState<ModalityId>('lotofacil');

  // Imported draws stored per modality in memory for the current session
  const [drawsByModality, setDrawsByModality] = useState<Record<ModalityId, DrawRecord[]>>({
    lotofacil: [],
    megasena: [],
    quina: [],
  });
  const [sourceInfoByModality, setSourceInfoByModality] = useState<
    Record<ModalityId, { fileName: string; detail: string; fromFolder?: boolean } | null>
  >({
    lotofacil: null,
    megasena: null,
    quina: null,
  });

  // Saved games persisted in localStorage per modality
  const [savedByModality, setSavedByModality] = useState<Record<ModalityId, SavedGame[]>>(() => ({
    lotofacil: loadSavedGames('lotofacil'),
    megasena: loadSavedGames('megasena'),
    quina: loadSavedGames('quina'),
  }));

  // Generator controls per modality
  const [showFechamento, setShowFechamento] = useState(false);
  const [strategy, setStrategy] = useState<StrategyId>('hibrido');
  const [gameCount, setGameCount] = useState<number>(10);
  const [filtersByModality, setFiltersByModality] = useState<Record<ModalityId, FilterConfig>>(() => ({
    lotofacil: createDefaultFilterConfig('lotofacil'),
    megasena: createDefaultFilterConfig('megasena'),
    quina: createDefaultFilterConfig('quina'),
  }));
  const [generatedByModality, setGeneratedByModality] = useState<
    Record<ModalityId, GeneratedGame[]>
  >({
    lotofacil: [],
    megasena: [],
    quina: [],
  });

  const [generationNotice, setGenerationNotice] = useState<string | null>(null);
  const [rejectedDuplicates, setRejectedDuplicates] = useState<number>(0);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadWarnings, setUploadWarnings] = useState<string[]>([]);
  const [isParsingFile, setIsParsingFile] = useState<boolean>(false);
  const [isDraggingOver, setIsDraggingOver] = useState<boolean>(false);
  const [showMobileExcelMenu, setShowMobileExcelMenu] = useState<boolean>(false);
  const [backupNotice, setBackupNotice] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const currentDraws = drawsByModality[modality];
  const currentSaved = savedByModality[modality];
  const currentFilters = filtersByModality[modality];
  const currentGenerated = generatedByModality[modality];
  const currentSource = sourceInfoByModality[modality];
  const modalityConfig = MODALITIES[modality];
  const theme = modalityConfig.theme;

  const savedSignatures = useMemo(
    () => new Set(currentSaved.map((g) => g.signature)),
    [currentSaved]
  );

  const { stats, summary } = useMemo(
    () => calculateStatistics(modality, currentDraws),
    [modality, currentDraws]
  );

  useEffect(() => {
    persistSavedGames('lotofacil', savedByModality.lotofacil);
  }, [savedByModality.lotofacil]);

  useEffect(() => {
    persistSavedGames('megasena', savedByModality.megasena);
  }, [savedByModality.megasena]);

  useEffect(() => {
    persistSavedGames('quina', savedByModality.quina);
  }, [savedByModality.quina]);

  const spreadsheetRequest = useRef<AbortController | null>(null);

  useEffect(() => () => spreadsheetRequest.current?.abort(), []);

  const startSpreadsheetRequest = useCallback(() => {
    spreadsheetRequest.current?.abort();
    const controller = new AbortController();
    spreadsheetRequest.current = controller;
    setUploadError(null);
    setUploadWarnings([]);
    setIsParsingFile(true);
    return controller.signal;
  }, []);

  const handleLoadFolderSpreadsheet = useCallback(async (targetModality: ModalityId) => {
    const signal = startSpreadsheetRequest();
    try {
      const result = await loadFolderSpreadsheet(targetModality, signal);
      if (signal.aborted) return;
      if (result.modality !== targetModality) {
        throw new Error('A modalidade detectada na planilha não corresponde à modalidade selecionada.');
      }
      setDrawsByModality((prev) => ({
        ...prev,
        [targetModality]: result.draws,
      }));
      setSourceInfoByModality((prev) => ({
        ...prev,
        [targetModality]: {
          fileName: `planilhas/${result.fileName}`,
          detail: result.detectedReason,
          fromFolder: true,
        },
      }));
      setUploadWarnings(result.warnings);
    } catch (err) {
      if (signal.aborted) return;
      setUploadError(
        err instanceof Error
          ? err.message
          : 'Não foi possível carregar a planilha da pasta planilhas.'
      );
    } finally {
      if (!signal.aborted) setIsParsingFile(false);
    }
  }, [startSpreadsheetRequest]);

  useEffect(() => {
    if (drawsByModality[modality].length === 0 && sourceInfoByModality[modality] === null) {
      void handleLoadFolderSpreadsheet(modality);
    }
  }, [modality, drawsByModality, sourceInfoByModality, handleLoadFolderSpreadsheet]);

  const handleFileImport = useCallback(async (file: File) => {
    const signal = startSpreadsheetRequest();
    try {
      const result = await parseLotterySpreadsheet(file, signal);
      if (signal.aborted) return;
      setDrawsByModality((prev) => ({
        ...prev,
        [result.modality]: result.draws,
      }));
      setSourceInfoByModality((prev) => ({
        ...prev,
        [result.modality]: {
          fileName: result.fileName,
          detail: result.detectedReason,
          fromFolder: false,
        },
      }));
      setUploadWarnings(result.warnings);
      setModality(result.modality);
      setGenerationNotice(null);
    } catch (err) {
      if (signal.aborted) return;
      setUploadError(
        err instanceof Error
          ? err.message
          : 'Não foi possível ler a planilha selecionada.'
      );
    } finally {
      if (!signal.aborted) setIsParsingFile(false);
    }
  }, [startSpreadsheetRequest]);

  const handleFileInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void handleFileImport(file);
    }
    e.target.value = '';
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDraggingOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void handleFileImport(file);
    }
  };

  const handleGenerate = () => {
    setGenerationNotice(null);
    const outcome = generateGames({
      modality,
      count: gameCount,
      strategy,
      filters: currentFilters,
      stats,
      draws: currentDraws,
      savedSignatures,
    });

    setGeneratedByModality((prev) => ({
      ...prev,
      [modality]: outcome.games,
    }));
    setRejectedDuplicates(outcome.rejectedDuplicates);
    if (outcome.warning) {
      setGenerationNotice(outcome.warning);
    }
  };

  const handleSaveGame = (game: GeneratedGame) => {
    if (savedSignatures.has(game.signature)) return;
    const savedItem: SavedGame = {
      ...game,
      savedAt: new Date().toISOString(),
    };
    setSavedByModality((prev) => ({
      ...prev,
      [modality]: [savedItem, ...prev[modality]],
    }));
  };

  const handleSaveAllGames = (gamesToSave: GeneratedGame[] = currentGenerated) => {
    const now = new Date().toISOString();
    const incoming: SavedGame[] = gamesToSave.map((g) => ({
      ...g,
      savedAt: now,
    }));
    const { merged } = mergeGamesDeduped(currentSaved, incoming);
    setSavedByModality((prev) => ({
      ...prev,
      [modality]: merged,
    }));
  };

  const handleDeleteSavedGame = (id: string) => {
    setSavedByModality((prev) => ({
      ...prev,
      [modality]: prev[modality].filter((g) => g.id !== id),
    }));
  };

  const handleClearModalitySaved = () => {
    setSavedByModality((prev) => ({
      ...prev,
      [modality]: [],
    }));
  };

  const handleExportBackupJson = () => {
    const payload = exportAllSavedBackup();
    downloadJsonFile(
      payload,
      `lotolab_backup_${new Date().toISOString().slice(0, 10)}.json`
    );
    setBackupNotice('Backup completo exportado em JSON com sucesso.');
  };

  const handleImportBackupJson = async (file: File) => {
    setBackupNotice(null);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Partial<BackupPayload>;
      if (!parsed || typeof parsed !== 'object' || !parsed.gamesByModality) {
        throw new Error('Formato de backup inválido.');
      }

      let addedTotal = 0;
      let skippedTotal = 0;

      setSavedByModality((prev) => {
        const next = { ...prev };
        (['lotofacil', 'megasena', 'quina'] as ModalityId[]).forEach((mod) => {
          const incoming = parsed.gamesByModality?.[mod];
          if (Array.isArray(incoming)) {
            const valid = incoming.filter(
              (g): g is SavedGame =>
                Boolean(g) &&
                Array.isArray(g.numbers) &&
                g.numbers.length === MODALITIES[mod].pickCount
            );
            const result = mergeGamesDeduped(prev[mod], valid);
            next[mod] = result.merged;
            addedTotal += result.addedCount;
            skippedTotal += result.skippedCount;
          }
        });
        return next;
      });

      setBackupNotice(
        `Backup importado: ${addedTotal} novos jogos adicionados (${skippedTotal} duplicados ignorados).`
      );
    } catch {
      setBackupNotice('Não foi possível importar o backup JSON. Verifique o arquivo selecionado.');
    }
  };

  const handleSwitchModality = (nextModality: ModalityId) => {
    setModality(nextModality);
    setGenerationNotice(null);
    setRejectedDuplicates(0);
    setBackupNotice(null);
  };

  const navItems: Array<{ id: ActiveTab; label: string; mobileLabel: string }> = [
    { id: 'gerador', label: 'Gerador', mobileLabel: 'Gerar' },
    { id: 'estatisticas', label: 'Estatísticas', mobileLabel: 'Dados' },
    {
      id: 'salvos',
      label: `Jogos Salvos (${currentSaved.length})`,
      mobileLabel: `Salvos (${currentSaved.length})`,
    },
  ];

  const mobileGeneratorHeader = activeTab === 'gerador'
    ? {
        lotofacil: 'max-lg:bg-purple-800',
        megasena: 'max-lg:bg-emerald-800',
        quina: 'max-lg:bg-blue-800',
      }[modality]
    : '';

  return (
    <div className={`min-h-screen flex flex-col text-slate-900 transition-colors duration-200 ${theme.pageBg}`}>
      <input
        ref={fileInputRef}
        type="file"
        accept=".xlsx,.xls,.csv"
        onChange={handleFileInputChange}
        className="hidden"
      />

      {/* Top Bar Contract: Brand Wordmark — Nav Links — 1 Primary Action */}
      {/* Non-sticky on mobile to keep viewport clean; sticky on md+ */}
      <header className={`bg-white ${mobileGeneratorHeader} border-b ${theme.headerBorder} md:sticky md:top-0 z-30 transition-colors duration-200`}>
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-4 sm:gap-8">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('gerador');
              setShowFechamento(false);
            }}
            className={`text-lg font-extrabold tracking-tight font-display whitespace-nowrap shrink-0 ${theme.brandText} ${mobileGeneratorHeader ? 'max-lg:text-white' : ''}`}
          >
            LotoLab
          </a>

          <nav
            aria-label="Navegação principal"
            className={`hidden ${mobileGeneratorHeader ? 'lg:flex' : 'md:flex'} items-center gap-6 text-sm font-medium text-slate-600`}
          >
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? `${theme.navActive} font-semibold`
                      : 'border-transparent hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {activeTab === 'gerador' && (
            <select
              aria-label="Modalidade da loteria"
              value={modality}
              onChange={(event) => handleSwitchModality(event.target.value as ModalityId)}
              className={`lg:hidden min-h-11 rounded-lg border px-3 text-sm font-semibold ${theme.softSurface}`}
            >
              {Object.values(MODALITIES).map((option) => (
                <option key={option.id} value={option.id}>{option.name}</option>
              ))}
            </select>
          )}
          <div className={`items-center shrink-0 ${activeTab === 'gerador' ? 'hidden lg:flex' : 'flex'}`}>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isParsingFile}
              className={`min-h-[38px] px-3.5 sm:px-4 py-2 rounded-lg ${theme.primaryBtn} text-xs font-semibold inline-flex items-center gap-1.5 sm:gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60`}
            >
              <UploadCloud className="w-4 h-4" />
              <span>{isParsingFile ? 'Lendo...' : 'Importar Excel'}</span>
            </button>
          </div>
        </div>

        {/* Clean single-line mobile tab switcher */}
        <nav
          aria-label="Navegação mobile"
          className={`border-t px-2 grid grid-cols-3 text-xs font-medium ${mobileGeneratorHeader ? 'lg:hidden border-white/20 bg-black/15 text-white' : 'md:hidden border-slate-100 text-slate-600'}`}
        >
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`min-h-[44px] py-2 border-b-2 text-center whitespace-nowrap cursor-pointer ${
                  mobileGeneratorHeader
                    ? active ? 'border-white font-semibold' : 'border-transparent text-white/85'
                    : active ? `${theme.navActive} font-semibold` : 'border-transparent text-slate-600'
                }`}
              >
                {item.mobileLabel}
              </button>
            );
          })}
        </nav>
      </header>

      <main className={`flex-1 max-w-[1360px] w-full mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6 ${activeTab === 'gerador' ? `flex flex-col gap-4 sm:gap-6 ${showFechamento ? '' : 'max-lg:pb-36'}` : 'space-y-4 sm:space-y-6'}`}>
        {/* Compact Modality Theme Switcher & Spreadsheet Source */}
        <section
          onDragOver={(e) => {
            e.preventDefault();
            setIsDraggingOver(true);
          }}
          onDragLeave={() => setIsDraggingOver(false)}
          onDrop={handleDrop}
          className={`bg-white border rounded-xl p-3.5 sm:p-5 transition-colors ${activeTab === 'gerador' ? 'max-lg:order-last' : ''} ${
            isDraggingOver
              ? 'border-slate-900 bg-slate-50'
              : theme.cardBorder
          }`}
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-4">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
              <div className={`items-center p-1 bg-slate-100 rounded-lg ${activeTab === 'gerador' ? 'hidden lg:inline-flex' : 'grid grid-cols-3 sm:inline-flex'}`}>
                {(['lotofacil', 'megasena', 'quina'] as ModalityId[]).map((id) => {
                  const mod = MODALITIES[id];
                  const active = modality === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => handleSwitchModality(id)}
                      className={`min-h-[38px] px-3 sm:px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? mod.theme.primaryBtn
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {mod.name}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between gap-2 text-xs text-slate-600 tabular-nums">
                <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 min-w-0">
                  {currentDraws.length > 0 && currentSource ? (
                    <>
                      <span className={`font-semibold truncate max-w-[140px] sm:max-w-none ${theme.brandText}`}>
                        {currentSource.fileName}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{currentDraws.length} conc.</span>
                      {summary.latestDraw && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>Último #{summary.latestDraw.concurso}</span>
                        </>
                      )}
                    </>
                  ) : (
                    <span>
                      {modalityConfig.name} · Arraste .xlsx ou .csv
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setShowMobileExcelMenu((prev) => !prev)}
                  className="lg:hidden px-2.5 py-1 rounded-md border border-slate-200 text-[11px] font-medium text-slate-700 whitespace-nowrap shrink-0"
                >
                  Planilhas
                </button>
              </div>
            </div>

            {/* Desktop spreadsheet folder actions */}
            <div className="hidden lg:flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => void handleLoadFolderSpreadsheet(modality)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
              >
                <FolderOpen className="w-3.5 h-3.5" />
                <span>Planilha da Pasta ({modality}.xlsx)</span>
              </button>

              <a
                href={modalityConfig.excelPath}
                download={`${modality}.xlsx`}
                className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Baixar {modality}.xlsx</span>
              </a>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-medium text-slate-800 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>Outro Excel</span>
              </button>
            </div>
          </div>

          {/* Mobile collapsible spreadsheet drawer */}
          {showMobileExcelMenu && (
            <div className="lg:hidden mt-3 pt-3 border-t border-slate-100 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  void handleLoadFolderSpreadsheet(modality);
                  setShowMobileExcelMenu(false);
                }}
                className="min-h-[42px] px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 inline-flex items-center justify-center gap-1.5"
              >
                <FolderOpen className="w-3.5 h-3.5" />
                <span>Recarregar Pasta</span>
              </button>
              <a
                href={modalityConfig.excelPath}
                download={`${modality}.xlsx`}
                className="min-h-[42px] px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 inline-flex items-center justify-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Baixar {modality}.xlsx</span>
              </a>
              {activeTab === 'gerador' && (
                <button type="button" disabled={isParsingFile} onClick={() => fileInputRef.current?.click()}
                  className="col-span-2 min-h-11 rounded-lg border border-slate-200 text-xs font-medium disabled:opacity-60">
                  {isParsingFile ? 'Lendo planilha…' : 'Importar planilha'}
                </button>
              )}
            </div>
          )}

          {uploadError && (
            <div className="mt-3 p-3 rounded-lg bg-rose-50 border border-rose-200 flex items-start justify-between gap-3 text-xs text-rose-800">
              <span>{uploadError}</span>
              <button
                type="button"
                onClick={() => setUploadError(null)}
                aria-label="Fechar aviso"
                className="text-rose-700 hover:text-rose-900 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {uploadWarnings.length > 0 && (
            <div className="mt-3 p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900">
              Algumas linhas foram ignoradas durante a leitura ({uploadWarnings[0]}).
            </div>
          )}
        </section>

        {/* Active View */}
        {activeTab === 'gerador' && !showFechamento && (
          <GeneratorWorkspace
            key={modality}
            modality={modality}
            draws={currentDraws}
            stats={stats}
            summary={summary}
            strategy={strategy}
            onStrategyChange={setStrategy}
            onOpenFechamento={() => {
              setShowFechamento(true);
              window.scrollTo({ top: 0 });
            }}
            filters={currentFilters}
            onFiltersChange={(next) =>
              setFiltersByModality((prev) => ({ ...prev, [modality]: next }))
            }
            onResetFilters={() =>
              setFiltersByModality((prev) => ({
                ...prev,
                [modality]: createDefaultFilterConfig(modality),
              }))
            }
            gameCount={gameCount}
            onGameCountChange={setGameCount}
            generatedGames={currentGenerated}
            savedSignatures={savedSignatures}
            generationNotice={generationNotice}
            rejectedDuplicates={rejectedDuplicates}
            onGenerate={handleGenerate}
            onSaveGame={handleSaveGame}
            onSaveAllGames={() => handleSaveAllGames(currentGenerated)}
          />
        )}

        {activeTab === 'gerador' && showFechamento && (
          <div className="space-y-4">
            <section className={`rounded-xl border bg-white p-4 ${theme.cardBorder}`}>
              <button type="button" onClick={() => setShowFechamento(false)}
                className={`min-h-11 text-sm font-semibold ${theme.brandText}`}>
                <span aria-hidden="true">← </span>Voltar às estratégias
              </button>
              <h1 className="text-xl font-semibold">Fechamento matemático</h1>
              <p className="mt-1 text-sm text-slate-600">
                Selecione um grupo de dezenas e calcule jogos para cobrir os subconjuntos desse grupo.
              </p>
            </section>
            <FechamentoView
              key={modality}
              modality={modality}
              draws={currentDraws}
              stats={stats}
              filters={currentFilters}
              savedSignatures={savedSignatures}
              onSaveGame={handleSaveGame}
              onSaveAllGames={handleSaveAllGames}
            />
          </div>
        )}

        {activeTab === 'estatisticas' && (
          <StatisticsView
            key={modality}
            draws={currentDraws}
            modality={modality}
            stats={stats}
            summary={summary}
            onTriggerUpload={() => fileInputRef.current?.click()}
            onLoadFolderSpreadsheet={() => void handleLoadFolderSpreadsheet(modality)}
          />
        )}

        {activeTab === 'salvos' && (
          <SavedGamesView
            modality={modality}
            savedGames={currentSaved}
            draws={currentDraws}
            onDeleteGame={handleDeleteSavedGame}
            onClearModality={handleClearModalitySaved}
            onExportBackupJson={handleExportBackupJson}
            onImportBackupJson={(file) => void handleImportBackupJson(file)}
            onExportTxt={() => downloadGamesTxt(modality, currentSaved)}
            onLoadFolderSpreadsheet={() => void handleLoadFolderSpreadsheet(modality)}
            onTriggerUpload={() => fileInputRef.current?.click()}
            backupNotice={backupNotice}
          />
        )}
      </main>

      <footer className={`border-t ${theme.headerBorder} bg-white mt-8 sm:mt-12`}>
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span>
            LotoLab · <strong className={theme.brandText}>{modalityConfig.name}</strong>
          </span>
          <span>
            Jogos salvos localmente no navegador
          </span>
        </div>
      </footer>
    </div>
  );
}
