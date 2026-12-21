/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { BookOpen, Frame, PlaySquare, SlidersHorizontal, Smartphone } from 'lucide-react';
import { DEFAULT_MATTE_SETTINGS, DEFAULT_RECIPES, SAMPLE_SCENES } from './data/presets';
import { ApkBuilderView } from './components/ApkBuilderView';
import { GuideView } from './components/GuideView';
import { PlayerView } from './components/PlayerView';
import { StudioView } from './components/StudioView';
import { WallpaperView } from './components/WallpaperView';
import {
  ApkOverlayConfig,
  AppTab,
  BarMetrics,
  ExportFormat,
  MatteSettings,
  SampleId,
  SavedRecipe,
} from './types';
import {
  downloadCanvas,
  extractMatteColorFromImage,
  getCanvasDimensions,
  renderFramedComposition,
} from './utils/canvasEngine';

const STORAGE_RECIPES_KEY = 'tela-fosca-recipes-v1';
const STORAGE_SETTINGS_KEY = 'tela-fosca-settings-v1';

function loadInitialRecipes(): SavedRecipe[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_RECIPES_KEY);
    if (!raw) return DEFAULT_RECIPES;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed as SavedRecipe[];
  } catch {
    // Ignore storage read errors
  }
  return DEFAULT_RECIPES;
}

function loadInitialSettings(): MatteSettings {
  try {
    const raw = window.localStorage.getItem(STORAGE_SETTINGS_KEY);
    if (!raw) return DEFAULT_MATTE_SETTINGS;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      return { ...DEFAULT_MATTE_SETTINGS, ...parsed, compareBlack: false };
    }
  } catch {
    // Ignore storage read errors
  }
  return DEFAULT_MATTE_SETTINGS;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('apk');
  const [settings, setSettings] = useState<MatteSettings>(loadInitialSettings);
  const [apkConfig, setApkConfig] = useState<ApkOverlayConfig>(() => {
    const init = loadInitialSettings();
    return {
      color: init.color,
      barWidthPx: 160,
      opacityPercent: 100,
      grainPercent: init.grain,
      landscapeOnly: true,
      coverNotch: true,
      autoStartTile: true,
      packageName: 'com.telafosca.motog20',
    };
  });
  const [recipes, setRecipes] = useState<SavedRecipe[]>(loadInitialRecipes);
  const [activeSampleId, setActiveSampleId] = useState<SampleId>('cinema-16-9');
  const [exportFormat, setExportFormat] = useState<ExportFormat>('image/png');
  const [metrics, setMetrics] = useState<BarMetrics | null>(null);

  const [loadedImage, setLoadedImage] = useState<HTMLImageElement | null>(null);
  const [uploadedImageName, setUploadedImageName] = useState<string | null>(null);
  const [uploadedImageUrl, setUploadedImageUrl] = useState<string | null>(null);
  const [contentRatio, setContentRatio] = useState<number>(16 / 9);
  const [pendingVideoFile, setPendingVideoFile] = useState<File | null>(null);

  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_RECIPES_KEY, JSON.stringify(recipes));
    } catch {
      // Ignore quota errors
    }
  }, [recipes]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // Ignore quota errors
    }
  }, [settings]);

  // Load sample image whenever activeSampleId changes and no custom image is active
  useEffect(() => {
    if (uploadedImageName) return;
    const sample = SAMPLE_SCENES.find((s) => s.id === activeSampleId) ?? SAMPLE_SCENES[0];
    setContentRatio(sample.ratioValue);

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => setLoadedImage(img);
    img.src = sample.src;
  }, [activeSampleId, uploadedImageName]);

  // Revoke object URL on unmount or replace
  useEffect(() => {
    return () => {
      if (uploadedImageUrl) URL.revokeObjectURL(uploadedImageUrl);
    };
  }, [uploadedImageUrl]);

  const handleUpdateSettings = useCallback((patch: Partial<MatteSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
    if (patch.color || patch.grain !== undefined) {
      setApkConfig((prev) => ({
        ...prev,
        ...(patch.color ? { color: patch.color } : {}),
        ...(patch.grain !== undefined ? { grainPercent: patch.grain } : {}),
      }));
    }
  }, []);

  const handleUpdateApkConfig = useCallback((patch: Partial<ApkOverlayConfig>) => {
    setApkConfig((prev) => ({ ...prev, ...patch }));
    if (patch.color || patch.grainPercent !== undefined) {
      setSettings((prev) => ({
        ...prev,
        ...(patch.color ? { color: patch.color } : {}),
        ...(patch.grainPercent !== undefined ? { grain: patch.grainPercent } : {}),
      }));
    }
  }, []);

  const handleSelectSample = useCallback((sampleId: SampleId) => {
    if (uploadedImageUrl) {
      URL.revokeObjectURL(uploadedImageUrl);
      setUploadedImageUrl(null);
    }
    setUploadedImageName(null);
    setActiveSampleId(sampleId);
    const sample = SAMPLE_SCENES.find((s) => s.id === sampleId);
    if (sample) {
      setSettings((prev) => ({ ...prev, color: sample.suggestedHex, compareBlack: false }));
    }
  }, [uploadedImageUrl]);

  const handleFileSelected = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) {
      showToast('Selecione uma imagem válida (JPG, PNG ou WebP).');
      return;
    }
    if (uploadedImageUrl) URL.revokeObjectURL(uploadedImageUrl);
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      setUploadedImageUrl(url);
      setUploadedImageName(file.name);
      setLoadedImage(img);
      const ratio = img.naturalWidth / img.naturalHeight;
      setContentRatio(ratio);
      const suggested = extractMatteColorFromImage(img);
      setSettings((prev) => ({
        ...prev,
        color: suggested,
        orientation: ratio >= 1 ? 'landscape' : 'portrait',
        compareBlack: false,
      }));
      showToast(`Cor fosca sugerida: ${suggested}`);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      showToast('Não foi possível abrir essa imagem.');
    };
    img.src = url;
  }, [uploadedImageUrl, showToast]);

  const handleExtractColor = useCallback(() => {
    if (!loadedImage) return;
    const hex = extractMatteColorFromImage(loadedImage);
    setSettings((prev) => ({ ...prev, color: hex, compareBlack: false }));
    showToast(`Tom fosco extraído da imagem: ${hex}`);
  }, [loadedImage, showToast]);

  const handleExportImage = useCallback(() => {
    const dims = getCanvasDimensions(settings.orientation, settings.resolution);
    const exportCanvas = document.createElement('canvas');
    // Always export with matte color applied (never pure-black comparison or notch guides)
    renderFramedComposition(
      exportCanvas,
      loadedImage,
      { ...settings, compareBlack: false },
      contentRatio,
      {
        overrideWidth: dims.width,
        overrideHeight: dims.height,
        showDeviceGuides: false,
      }
    );
    const hexClean = settings.color.replace('#', '').toLowerCase();
    const baseName = uploadedImageName
      ? uploadedImageName.replace(/\.[^.]+$/, '')
      : activeSampleId;
    downloadCanvas(
      exportCanvas,
      `motog20-${dims.width}x${dims.height}-${baseName}-${hexClean}`,
      exportFormat
    );
    showToast(`Imagem salva em ${dims.width} × ${dims.height}`);
  }, [settings, loadedImage, contentRatio, uploadedImageName, activeSampleId, exportFormat, showToast]);

  const handleSaveRecipe = useCallback((name: string) => {
    const newRecipe: SavedRecipe = {
      id: `recipe-${Date.now()}`,
      name,
      color: settings.color,
      fillMode: settings.fillMode,
      grain: settings.grain,
      vignette: settings.vignette,
      edgeStyle: settings.edgeStyle,
      blurDim: settings.blurDim,
      createdAt: Date.now(),
    };
    setRecipes((prev) => [newRecipe, ...prev]);
    showToast(`Receita “${name}” salva.`);
  }, [settings, showToast]);

  const handleApplyRecipe = useCallback((recipe: SavedRecipe) => {
    setSettings((prev) => ({
      ...prev,
      color: recipe.color,
      fillMode: recipe.fillMode,
      grain: recipe.grain,
      vignette: recipe.vignette,
      edgeStyle: recipe.edgeStyle,
      blurDim: recipe.blurDim,
      compareBlack: false,
    }));
    showToast(`Receita “${recipe.name}” aplicada.`);
  }, [showToast]);

  const handleDeleteRecipe = useCallback((id: string) => {
    setRecipes((prev) => prev.filter((r) => r.id !== id));
    showToast('Receita removida.');
  }, [showToast]);

  const handleOpenPlayerWithVideo = useCallback((file: File) => {
    setPendingVideoFile(file);
    setActiveTab('player');
  }, []);

  const navItems: { id: AppTab; label: string; shortLabel: string; icon: typeof SlidersHorizontal }[] = [
    { id: 'apk', label: 'APK Android', shortLabel: 'APK', icon: Smartphone },
    { id: 'studio', label: 'Estúdio', shortLabel: 'Estúdio', icon: SlidersHorizontal },
    { id: 'player', label: 'Player', shortLabel: 'Player', icon: PlaySquare },
    { id: 'wallpaper', label: 'Fundo 20:9', shortLabel: 'Fundo', icon: Frame },
    { id: 'guide', label: 'Guia G20', shortLabel: 'Guia', icon: BookOpen },
  ];

  const handleCanvasReady = useCallback((canvas: HTMLCanvasElement | null) => {
    previewCanvasRef.current = canvas;
  }, []);

  return (
    <div className="min-h-screen bg-[#141517] text-[#efece6] flex flex-col">
      {/* Top Bar Contract: 3 clean single-row zones */}
      <header className="sticky top-0 z-40 h-14 sm:h-16 bg-[#141517]/90 backdrop-blur-md border-b border-white/[0.07]">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-8">
          {/* Zone 1: Single wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('studio')}
            className="font-display text-lg font-semibold tracking-tight text-[#efece6] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#d89c63] focus-visible:outline-offset-4 rounded"
          >
            Tela Fosca
          </button>

          {/* Zone 2: Desktop single-line nav links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#9b9da3]">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`relative py-1 whitespace-nowrap shrink-0 transition-colors ${
                    active ? 'text-[#efece6]' : 'hover:text-[#efece6]'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 right-0 -bottom-[19px] h-[2px] bg-[#d89c63]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single primary action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => (activeTab === 'apk' ? setActiveTab('studio') : handleExportImage())}
              className="px-4 py-2 min-h-[38px] rounded-xl bg-[#d89c63] hover:bg-[#e3ac76] text-[#141517] text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              {activeTab === 'apk' ? 'Abrir Estúdio' : 'Exportar'}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-24 md:py-10">
        {activeTab === 'apk' && (
          <ApkBuilderView
            config={apkConfig}
            onUpdateConfig={handleUpdateApkConfig}
            onNotify={showToast}
          />
        )}

        {activeTab === 'studio' && (
          <StudioView
            image={loadedImage}
            uploadedImageName={uploadedImageName}
            activeSampleId={activeSampleId}
            contentRatio={contentRatio}
            settings={settings}
            metrics={metrics}
            exportFormat={exportFormat}
            onChangeExportFormat={setExportFormat}
            onUpdateSettings={handleUpdateSettings}
            onSelectSample={handleSelectSample}
            onFileSelected={handleFileSelected}
            onExtractColor={handleExtractColor}
            onSaveRecipe={handleSaveRecipe}
            onExportImage={handleExportImage}
            onCanvasReady={handleCanvasReady}
            onMetricsChange={setMetrics}
            onOpenPlayerWithVideo={handleOpenPlayerWithVideo}
          />
        )}

        {activeTab === 'player' && (
          <PlayerView
            settings={settings}
            onUpdateSettings={handleUpdateSettings}
            externalVideoFile={pendingVideoFile}
            onConsumeExternalVideo={() => setPendingVideoFile(null)}
            fallbackImageSrc={SAMPLE_SCENES[0].src}
          />
        )}

        {activeTab === 'wallpaper' && (
          <WallpaperView
            settings={settings}
            recipes={recipes}
            onUpdateSettings={handleUpdateSettings}
            onApplyRecipe={handleApplyRecipe}
            onDeleteRecipe={handleDeleteRecipe}
          />
        )}

        {activeTab === 'guide' && <GuideView />}
      </main>

      {/* Quiet desktop footer */}
      <footer className="hidden md:block border-t border-white/[0.06] py-6">
        <div className="max-w-7xl mx-auto px-8 flex items-center justify-between text-xs text-[#6f7279]">
          <span>Tela Fosca · Processamento 100% local no navegador</span>
          <span className="font-mono tabular-nums">Moto G20 · 720 × 1600 · 20:9</span>
        </div>
      </footer>

      {/* Mobile Bottom Tab Bar (combined sticky height 56px + 60px = 116px <= 15% of 800px) */}
      <nav
        aria-label="Navegação principal"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-[60px] pb-safe bg-[#141517]/95 backdrop-blur-md border-t border-white/[0.08] grid grid-cols-5 items-center"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center justify-center min-h-[44px] gap-0.5 transition-colors ${
                active ? 'text-[#d89c63]' : 'text-[#9b9da3]'
              }`}
            >
              <Icon className="w-[20px] h-[20px]" />
              <span className="text-[10px] font-medium tracking-tight">{item.shortLabel}</span>
            </button>
          );
        })}
      </nav>

      {/* Inline feedback toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-[#24262a] text-[#efece6] text-xs font-medium ring-1 ring-white/15 shadow-[0_12px_30px_rgba(0,0,0,0.45)] whitespace-nowrap"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
