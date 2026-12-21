import { ChangeEvent, useEffect, useRef, useState } from 'react';
import {
  BookmarkPlus,
  Download,
  Pipette,
  RotateCw,
  Upload,
  Video,
} from 'lucide-react';
import { MATTE_SWATCHES, SAMPLE_SCENES } from '../data/presets';
import {
  BarMetrics,
  EdgeStyle,
  ExportFormat,
  FillMode,
  MatteSettings,
  SampleId,
} from '../types';
import { MotoG20Preview } from './MotoG20Preview';

interface StudioViewProps {
  image: HTMLImageElement | null;
  uploadedImageName: string | null;
  activeSampleId: SampleId;
  contentRatio: number;
  settings: MatteSettings;
  metrics: BarMetrics | null;
  exportFormat: ExportFormat;
  onChangeExportFormat: (fmt: ExportFormat) => void;
  onUpdateSettings: (patch: Partial<MatteSettings>) => void;
  onSelectSample: (sampleId: SampleId) => void;
  onFileSelected: (file: File) => void;
  onExtractColor: () => void;
  onSaveRecipe: (name: string) => void;
  onExportImage: () => void;
  onCanvasReady: (canvas: HTMLCanvasElement | null) => void;
  onMetricsChange: (metrics: BarMetrics) => void;
  onOpenPlayerWithVideo: (file: File) => void;
}

export function StudioView({
  image,
  uploadedImageName,
  activeSampleId,
  contentRatio,
  settings,
  metrics,
  exportFormat,
  onChangeExportFormat,
  onUpdateSettings,
  onSelectSample,
  onFileSelected,
  onExtractColor,
  onSaveRecipe,
  onExportImage,
  onCanvasReady,
  onMetricsChange,
  onOpenPlayerWithVideo,
}: StudioViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const videoInputRef = useRef<HTMLInputElement | null>(null);
  const [hexDraft, setHexDraft] = useState(settings.color);
  const [recipeName, setRecipeName] = useState('');
  const [showSaveInput, setShowSaveInput] = useState(false);

  useEffect(() => {
    setHexDraft(settings.color);
  }, [settings.color]);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.type.startsWith('video/')) {
        onOpenPlayerWithVideo(file);
      } else {
        onFileSelected(file);
      }
    }
    e.target.value = '';
  };

  const handleVideoChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) onOpenPlayerWithVideo(file);
    e.target.value = '';
  };

  const handleHexInput = (val: string) => {
    setHexDraft(val);
    const cleaned = val.trim();
    if (/^#?[0-9a-fA-F]{6}$/.test(cleaned)) {
      const normalized = cleaned.startsWith('#') ? cleaned.toUpperCase() : `#${cleaned.toUpperCase()}`;
      onUpdateSettings({ color: normalized, compareBlack: false });
    }
  };

  const commitSaveRecipe = () => {
    const trimmed = recipeName.trim();
    if (!trimmed) return;
    onSaveRecipe(trimmed);
    setRecipeName('');
    setShowSaveInput(false);
  };

  const activeSwatch = MATTE_SWATCHES.find(
    (s) => s.hex.toLowerCase() === settings.color.toLowerCase()
  );

  const fillModes: { id: FillMode; label: string }[] = [
    { id: 'solid', label: 'Cor sólida' },
    { id: 'gradient', label: 'Fosco suave' },
    { id: 'blur', label: 'Desfoque' },
  ];

  const edgeStyles: { id: EdgeStyle; label: string }[] = [
    { id: 'none', label: 'Reta' },
    { id: 'hairline', label: 'Borda fina' },
    { id: 'rounded', label: 'Cantos suaves' },
  ];

  const barSummaryText = (() => {
    if (!metrics || !metrics.hasBars) return 'Preenchendo toda a tela 20:9 sem barras.';
    if (metrics.barLeft > 0 || metrics.barRight > 0) {
      return `Barras laterais substituídas: ${metrics.barLeft}px à esquerda e ${metrics.barRight}px à direita.`;
    }
    return `Barras horizontais substituídas: ${metrics.barTop}px acima e ${metrics.barBottom}px abaixo.`;
  })();

  return (
    <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
      {/* Left: Moto G20 Live Canvas Stage */}
      <div className="lg:col-span-7 xl:col-span-8 flex flex-col">
        <div className="mb-6">
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#efece6] [text-wrap:balance]">
            Troque as barras pretas do Moto G20 por uma cor fosca
          </h1>
          <p className="mt-2 text-sm sm:text-[15px] text-[#9b9da3] max-w-2xl leading-relaxed">
            A tela 20:9 (720 × 1600) cria faixas pretas fortes em vídeos 16:9 e fotos 4:3. Escolha um tom fosco calibrado, teste o acabamento e baixe a mídia pronta ou abra seu vídeo no player em tela cheia.
          </p>
        </div>

        {/* Canvas Preview Stage */}
        <div className="rounded-2xl bg-[#181a1d] px-4 py-8 sm:px-8 sm:py-10 flex flex-col items-center justify-center min-h-[340px] sm:min-h-[430px]">
          <MotoG20Preview
            image={image}
            contentRatio={contentRatio}
            settings={settings}
            onCanvasReady={onCanvasReady}
            onDropFile={(file) => {
              if (file.type.startsWith('video/')) onOpenPlayerWithVideo(file);
              else onFileSelected(file);
            }}
            onMetricsChange={onMetricsChange}
            onToggleCompare={() => onUpdateSettings({ compareBlack: !settings.compareBlack })}
          />
        </div>

        {/* Media source & quick actions row directly below stage */}
        <div className="mt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/[0.07] pb-5">
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,video/*"
              onChange={handleFileChange}
              className="hidden"
            />
            <input
              ref={videoInputRef}
              type="file"
              accept="video/*"
              onChange={handleVideoChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-[#24262a] hover:bg-[#2d3036] text-[#efece6] text-sm font-medium transition-colors whitespace-nowrap shrink-0"
            >
              <Upload className="w-4 h-4 text-[#d89c63]" />
              Carregar foto
            </button>
            <button
              type="button"
              onClick={() => videoInputRef.current?.click()}
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-[#24262a] hover:bg-[#2d3036] text-[#efece6] text-sm font-medium transition-colors whitespace-nowrap shrink-0"
            >
              <Video className="w-4 h-4 text-[#d89c63]" />
              Abrir vídeo no player
            </button>
          </div>

          <p className="text-xs text-[#9b9da3] sm:text-right">
            {uploadedImageName ? (
              <span>Arquivo local: {uploadedImageName}</span>
            ) : (
              <span>{barSummaryText}</span>
            )}
          </p>
        </div>

        {/* Sample aspect-ratio switcher */}
        <div className="mt-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-[#9b9da3]">
              Simular proporção no Moto G20
            </span>
            <button
              type="button"
              onClick={() =>
                onUpdateSettings({
                  orientation: settings.orientation === 'landscape' ? 'portrait' : 'landscape',
                })
              }
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#d89c63] hover:text-[#e3ac76] transition-colors min-h-[36px] px-2 whitespace-nowrap shrink-0"
            >
              <RotateCw className="w-3.5 h-3.5" />
              {settings.orientation === 'landscape' ? 'Trocar para retrato' : 'Trocar para paisagem'}
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {SAMPLE_SCENES.map((scene) => {
              const active = !uploadedImageName && activeSampleId === scene.id;
              return (
                <button
                  key={scene.id}
                  type="button"
                  onClick={() => onSelectSample(scene.id)}
                  className={`flex flex-col items-start px-3.5 py-2.5 rounded-xl text-left transition-colors min-h-[54px] ${
                    active
                      ? 'bg-[#2a2d32] ring-1 ring-[#d89c63]/70 text-[#efece6]'
                      : 'bg-[#1c1e21] hover:bg-[#24262a] text-[#9b9da3]'
                  }`}
                >
                  <span className="font-mono text-xs font-medium tabular-nums text-[#efece6]">
                    {scene.ratioLabel}
                  </span>
                  <span className="text-xs truncate w-full mt-0.5">{scene.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Right: Matte Color & Finish Control Rail */}
      <aside className="lg:col-span-5 xl:col-span-4 rounded-2xl bg-[#1c1e21] p-5 sm:p-6 flex flex-col gap-6">
        {/* Matte Color Palette */}
        <div>
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 className="text-sm font-semibold text-[#efece6]">Cor fosca</h2>
            <span className="text-xs text-[#9b9da3] truncate">
              {activeSwatch ? activeSwatch.name : 'Cor personalizada'}
            </span>
          </div>

          <div className="grid grid-cols-6 gap-2.5">
            {MATTE_SWATCHES.map((swatch) => {
              const selected =
                !settings.compareBlack &&
                swatch.hex.toLowerCase() === settings.color.toLowerCase();
              return (
                <button
                  key={swatch.id}
                  type="button"
                  onClick={() => {
                    onUpdateSettings({ color: swatch.hex, compareBlack: false });
                    setHexDraft(swatch.hex);
                  }}
                  title={`${swatch.name} — ${swatch.note}`}
                  aria-label={`${swatch.name} ${swatch.hex}`}
                  className={`relative aspect-square w-full min-h-[42px] rounded-xl transition-transform duration-150 focus-visible:outline-2 focus-visible:outline-[#d89c63] focus-visible:outline-offset-2 ${
                    selected
                      ? 'ring-2 ring-[#d89c63] ring-offset-2 ring-offset-[#1c1e21] scale-[1.04]'
                      : 'ring-1 ring-white/10 hover:scale-[1.04]'
                  }`}
                  style={{ backgroundColor: swatch.hex }}
                />
              );
            })}
          </div>

          {/* Custom color picker + hex + extract from image */}
          <div className="mt-4 flex items-center gap-2">
            <label
              className="relative w-11 h-11 rounded-xl shrink-0 cursor-pointer ring-1 ring-white/15 overflow-hidden"
              style={{ backgroundColor: settings.color }}
              title="Escolher qualquer cor fosca"
            >
              <input
                type="color"
                value={settings.color}
                onChange={(e) => {
                  const next = e.target.value.toUpperCase();
                  setHexDraft(next);
                  onUpdateSettings({ color: next, compareBlack: false });
                }}
                className="opacity-0 w-full h-full cursor-pointer"
                aria-label="Seletor livre de cor"
              />
            </label>

            <input
              type="text"
              value={hexDraft}
              onChange={(e) => handleHexInput(e.target.value)}
              onBlur={() => setHexDraft(settings.color)}
              maxLength={7}
              aria-label="Código hexadecimal da cor"
              className="flex-1 min-w-0 h-11 px-3 rounded-xl bg-[#141517] text-[#efece6] font-mono text-xs tabular-nums uppercase ring-1 ring-white/10 focus:outline-none focus:ring-[#d89c63]"
            />

            <button
              type="button"
              onClick={() => {
                onExtractColor();
              }}
              className="inline-flex items-center gap-1.5 h-11 px-3 rounded-xl bg-[#24262a] hover:bg-[#2f3238] text-[#efece6] text-xs font-medium transition-colors whitespace-nowrap shrink-0"
              title="Calcular um tom fosco harmônico a partir das bordas da imagem"
            >
              <Pipette className="w-3.5 h-3.5 text-[#d89c63]" />
              Da imagem
            </button>
          </div>
        </div>

        <hr className="border-white/[0.07]" />

        {/* Fill Mode */}
        <div>
          <label className="block text-sm font-semibold text-[#efece6] mb-3">
            Acabamento da barra
          </label>
          <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#141517]">
            {fillModes.map((mode) => (
              <button
                key={mode.id}
                type="button"
                onClick={() => onUpdateSettings({ fillMode: mode.id, compareBlack: false })}
                className={`py-2 px-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap min-h-[38px] ${
                  settings.fillMode === mode.id
                    ? 'bg-[#2a2d32] text-[#efece6]'
                    : 'text-[#9b9da3] hover:text-[#efece6]'
                }`}
              >
                {mode.label}
              </button>
            ))}
          </div>

          <div className="mt-5 flex flex-col gap-4">
            {/* Matte grain slider */}
            <div>
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="text-[#efece6] font-medium">Textura fosca (granulação)</span>
                <span className="font-mono tabular-nums text-[#9b9da3]">{settings.grain}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={35}
                value={settings.grain}
                onChange={(e) => onUpdateSettings({ grain: Number(e.target.value), compareBlack: false })}
                className="matte-slider"
              />
            </div>

            {/* Vignette slider */}
            <div>
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="text-[#efece6] font-medium">Escurecimento nas bordas</span>
                <span className="font-mono tabular-nums text-[#9b9da3]">{settings.vignette}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={60}
                value={settings.vignette}
                onChange={(e) => onUpdateSettings({ vignette: Number(e.target.value), compareBlack: false })}
                className="matte-slider"
              />
            </div>

            {settings.fillMode === 'blur' && (
              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="text-[#efece6] font-medium">Cobertura fosca no desfoque</span>
                  <span className="font-mono tabular-nums text-[#9b9da3]">{settings.blurDim}%</span>
                </div>
                <input
                  type="range"
                  min={20}
                  max={85}
                  value={settings.blurDim}
                  onChange={(e) => onUpdateSettings({ blurDim: Number(e.target.value), compareBlack: false })}
                  className="matte-slider"
                />
              </div>
            )}

            {/* Zoom slider */}
            <div>
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="text-[#efece6] font-medium">Zoom para reduzir barras</span>
                <span className="font-mono tabular-nums text-[#9b9da3]">{settings.zoom}%</span>
              </div>
              <input
                type="range"
                min={100}
                max={128}
                value={settings.zoom}
                onChange={(e) => onUpdateSettings({ zoom: Number(e.target.value) })}
                className="matte-slider"
              />
            </div>
          </div>
        </div>

        <hr className="border-white/[0.07]" />

        {/* Divider edge + preview guides */}
        <div className="flex flex-col gap-4">
          <div>
            <span className="block text-xs font-medium text-[#9b9da3] mb-2">
              Transição entre imagem e barra
            </span>
            <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#141517]">
              {edgeStyles.map((style) => (
                <button
                  key={style.id}
                  type="button"
                  onClick={() => onUpdateSettings({ edgeStyle: style.id })}
                  className={`py-2 px-1 text-xs font-medium rounded-lg transition-colors whitespace-nowrap min-h-[38px] ${
                    settings.edgeStyle === style.id
                      ? 'bg-[#2a2d32] text-[#efece6]'
                      : 'text-[#9b9da3] hover:text-[#efece6]'
                  }`}
                >
                  {style.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#9b9da3]">
            <label className="inline-flex items-center gap-2 cursor-pointer min-h-[36px]">
              <input
                type="checkbox"
                checked={settings.showNotch}
                onChange={(e) => onUpdateSettings({ showNotch: e.target.checked })}
                className="accent-[#d89c63] w-4 h-4 rounded"
              />
              <span>Entalhe G20</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer min-h-[36px]">
              <input
                type="checkbox"
                checked={settings.showCorners}
                onChange={(e) => onUpdateSettings({ showCorners: e.target.checked })}
                className="accent-[#d89c63] w-4 h-4 rounded"
              />
              <span>Cantos</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer min-h-[36px]">
              <input
                type="checkbox"
                checked={settings.showGuides}
                onChange={(e) => onUpdateSettings({ showGuides: e.target.checked })}
                className="accent-[#d89c63] w-4 h-4 rounded"
              />
              <span>Medidas px</span>
            </label>
          </div>
        </div>

        <hr className="border-white/[0.07]" />

        {/* Resolution + Format + Export CTA */}
        <div className="flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-2">
            <select
              aria-label="Resolução de exportação"
              value={settings.resolution}
              onChange={(e) =>
                onUpdateSettings({
                  resolution: e.target.value as 'g20-native' | 'fhd-20-9',
                })
              }
              className="h-11 px-3 rounded-xl bg-[#141517] text-[#efece6] text-xs font-mono tabular-nums ring-1 ring-white/10 focus:outline-none focus:ring-[#d89c63]"
            >
              <option value="g20-native">
                {settings.orientation === 'portrait' ? '720×1600 (G20)' : '1600×720 (G20)'}
              </option>
              <option value="fhd-20-9">
                {settings.orientation === 'portrait' ? '1080×2400 (HD+)' : '2400×1080 (HD+)'}
              </option>
            </select>

            <select
              aria-label="Formato de exportação"
              value={exportFormat}
              onChange={(e) => onChangeExportFormat(e.target.value as ExportFormat)}
              className="h-11 px-3 rounded-xl bg-[#141517] text-[#efece6] text-xs font-mono ring-1 ring-white/10 focus:outline-none focus:ring-[#d89c63]"
            >
              <option value="image/png">PNG (sem perda)</option>
              <option value="image/jpeg">JPG (leve)</option>
              <option value="image/webp">WebP</option>
            </select>
          </div>

          <button
            type="button"
            onClick={onExportImage}
            className="w-full min-h-[48px] px-4 rounded-xl bg-[#d89c63] hover:bg-[#e3ac76] active:scale-[0.99] text-[#141517] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all"
          >
            <Download className="w-4 h-4" />
            Baixar imagem com borda fosca
          </button>

          {showSaveInput ? (
            <div className="flex items-center gap-2">
              <input
                type="text"
                placeholder="Ex.: Noite YouTube"
                value={recipeName}
                onChange={(e) => setRecipeName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && commitSaveRecipe()}
                className="flex-1 min-w-0 h-10 px-3 rounded-xl bg-[#141517] text-[#efece6] text-xs ring-1 ring-white/15 focus:outline-none focus:ring-[#d89c63]"
                autoFocus
              />
              <button
                type="button"
                onClick={commitSaveRecipe}
                className="h-10 px-3.5 rounded-xl bg-[#2a2d32] hover:bg-[#343840] text-xs font-medium text-[#efece6] whitespace-nowrap"
              >
                Salvar
              </button>
              <button
                type="button"
                onClick={() => setShowSaveInput(false)}
                className="h-10 px-2.5 text-xs text-[#9b9da3] hover:text-[#efece6]"
              >
                Cancelar
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setShowSaveInput(true)}
              className="w-full min-h-[42px] px-4 rounded-xl bg-[#24262a] hover:bg-[#2d3036] text-[#efece6] text-xs font-medium inline-flex items-center justify-center gap-2 transition-colors"
            >
              <BookmarkPlus className="w-4 h-4 text-[#d89c63]" />
              Salvar essa cor como receita
            </button>
          )}
        </div>
      </aside>
    </section>
  );
}
