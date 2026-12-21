import { useEffect, useRef, useState } from 'react';
import { Check, Download, Trash2 } from 'lucide-react';
import { MATTE_SWATCHES, TEMPLATE_RATIOS } from '../data/presets';
import { MatteSettings, Orientation, ResolutionPreset, SavedRecipe, TemplateRatio } from '../types';
import { downloadCanvas, getCanvasDimensions, renderWallpaperCanvas } from '../utils/canvasEngine';

interface WallpaperViewProps {
  settings: MatteSettings;
  recipes: SavedRecipe[];
  onUpdateSettings: (patch: Partial<MatteSettings>) => void;
  onApplyRecipe: (recipe: SavedRecipe) => void;
  onDeleteRecipe: (id: string) => void;
}

export function WallpaperView({
  settings,
  recipes,
  onUpdateSettings,
  onApplyRecipe,
  onDeleteRecipe,
}: WallpaperViewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [mode, setMode] = useState<'solid' | 'frame'>('frame');
  const [orientation, setOrientation] = useState<Orientation>('landscape');
  const [resolution, setResolution] = useState<ResolutionPreset>('g20-native');
  const [ratioId, setRatioId] = useState<TemplateRatio>('16:9');
  const [appliedId, setAppliedId] = useState<string | null>(null);

  const selectedRatio = TEMPLATE_RATIOS.find((r) => r.id === ratioId) ?? TEMPLATE_RATIOS[0];
  const dims = getCanvasDimensions(orientation, resolution);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    renderWallpaperCanvas(
      canvas,
      orientation,
      resolution,
      settings,
      mode === 'frame' ? selectedRatio.value : null
    );
  }, [mode, orientation, resolution, selectedRatio.value, settings]);

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const hexClean = settings.color.replace('#', '').toLowerCase();
    const suffix = mode === 'frame' ? `moldura-${ratioId.replace(':', 'x')}` : 'fundo-fosco';
    const filename = `motog20-${dims.width}x${dims.height}-${suffix}-${hexClean}.png`;
    downloadCanvas(canvas, filename, 'image/png');
  };

  const handleApply = (recipe: SavedRecipe) => {
    onApplyRecipe(recipe);
    setAppliedId(recipe.id);
    window.setTimeout(() => setAppliedId((cur) => (cur === recipe.id ? null : cur)), 1600);
  };

  return (
    <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
      {/* Left: Live Wallpaper / Transparent Frame Generator */}
      <div className="lg:col-span-7 flex flex-col gap-6">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#efece6] [text-wrap:balance]">
            Fundo 20:9 e moldura PNG transparente
          </h1>
          <p className="mt-2 text-sm text-[#9b9da3] leading-relaxed max-w-2xl">
            Gere um papel de parede fosco puro para o Moto G20 ou uma moldura PNG com o centro transparente para colocar sobre vídeos no CapCut, InShot ou VN.
          </p>
        </div>

        <div className="rounded-2xl bg-[#181a1d] p-6 sm:p-8 flex flex-col items-center justify-center min-h-[280px]">
          <div
            className={`relative overflow-hidden rounded-[22px] ring-1 ring-white/15 shadow-[0_20px_50px_rgba(0,0,0,0.45)] ${
              orientation === 'portrait' ? 'w-full max-w-[230px]' : 'w-full max-w-[540px]'
            }`}
            style={{
              aspectRatio: `${dims.width} / ${dims.height}`,
              backgroundImage:
                mode === 'frame'
                  ? 'linear-gradient(45deg, #2a2c30 25%, transparent 25%), linear-gradient(-45deg, #2a2c30 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #2a2c30 75%), linear-gradient(-45deg, transparent 75%, #2a2c30 75%)'
                  : undefined,
              backgroundSize: mode === 'frame' ? '20px 20px' : undefined,
              backgroundPosition: mode === 'frame' ? '0 0, 0 10px, 10px -10px, -10px 0px' : undefined,
              backgroundColor: mode === 'frame' ? '#1c1e21' : settings.color,
            }}
          >
            <canvas ref={canvasRef} className="block w-full h-full" />
          </div>

          <p className="mt-4 font-mono text-xs tabular-nums text-[#9b9da3]">
            {dims.width} × {dims.height} · {mode === 'frame' ? `Centro transparente ${selectedRatio.id}` : 'Cor fosca inteira'} · PNG
          </p>
        </div>

        {/* Configuration panel */}
        <div className="rounded-2xl bg-[#1c1e21] p-5 sm:p-6 flex flex-col gap-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <span className="block text-xs font-medium text-[#9b9da3] mb-2">Tipo de arquivo</span>
              <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#141517]">
                <button
                  type="button"
                  onClick={() => setMode('frame')}
                  className={`py-2 px-2 text-xs font-medium rounded-lg transition-colors min-h-[40px] ${
                    mode === 'frame' ? 'bg-[#2a2d32] text-[#efece6]' : 'text-[#9b9da3] hover:text-[#efece6]'
                  }`}
                >
                  Moldura PNG
                </button>
                <button
                  type="button"
                  onClick={() => setMode('solid')}
                  className={`py-2 px-2 text-xs font-medium rounded-lg transition-colors min-h-[40px] ${
                    mode === 'solid' ? 'bg-[#2a2d32] text-[#efece6]' : 'text-[#9b9da3] hover:text-[#efece6]'
                  }`}
                >
                  Fundo inteiro
                </button>
              </div>
            </div>

            <div>
              <span className="block text-xs font-medium text-[#9b9da3] mb-2">Orientação</span>
              <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#141517]">
                <button
                  type="button"
                  onClick={() => setOrientation('landscape')}
                  className={`py-2 px-2 text-xs font-medium rounded-lg transition-colors min-h-[40px] ${
                    orientation === 'landscape'
                      ? 'bg-[#2a2d32] text-[#efece6]'
                      : 'text-[#9b9da3] hover:text-[#efece6]'
                  }`}
                >
                  Paisagem
                </button>
                <button
                  type="button"
                  onClick={() => setOrientation('portrait')}
                  className={`py-2 px-2 text-xs font-medium rounded-lg transition-colors min-h-[40px] ${
                    orientation === 'portrait'
                      ? 'bg-[#2a2d32] text-[#efece6]'
                      : 'text-[#9b9da3] hover:text-[#efece6]'
                  }`}
                >
                  Retrato
                </button>
              </div>
            </div>
          </div>

          {mode === 'frame' && (
            <div>
              <span className="block text-xs font-medium text-[#9b9da3] mb-2">
                Proporção do recorte transparente
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {TEMPLATE_RATIOS.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setRatioId(r.id)}
                    className={`px-3 py-2.5 rounded-xl text-left transition-colors min-h-[50px] ${
                      ratioId === r.id
                        ? 'bg-[#2a2d32] ring-1 ring-[#d89c63]/70 text-[#efece6]'
                        : 'bg-[#141517] hover:bg-[#24262a] text-[#9b9da3]'
                    }`}
                  >
                    <span className="block font-mono text-xs tabular-nums text-[#efece6]">{r.id}</span>
                    <span className="block text-[11px] truncate">{r.detail}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <span className="block text-xs font-medium text-[#9b9da3] mb-2">Cor fosca</span>
            <div className="grid grid-cols-6 sm:grid-cols-12 gap-2">
              {MATTE_SWATCHES.map((sw) => {
                const selected = sw.hex.toLowerCase() === settings.color.toLowerCase();
                return (
                  <button
                    key={sw.id}
                    type="button"
                    title={sw.name}
                    aria-label={sw.name}
                    onClick={() => onUpdateSettings({ color: sw.hex })}
                    className={`aspect-square rounded-lg min-h-[36px] ${
                      selected
                        ? 'ring-2 ring-[#d89c63] ring-offset-2 ring-offset-[#1c1e21]'
                        : 'ring-1 ring-white/10'
                    }`}
                    style={{ backgroundColor: sw.hex }}
                  />
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <select
              aria-label="Resolução"
              value={resolution}
              onChange={(e) => setResolution(e.target.value as ResolutionPreset)}
              className="h-12 px-3 rounded-xl bg-[#141517] text-[#efece6] text-xs font-mono tabular-nums ring-1 ring-white/10 focus:outline-none focus:ring-[#d89c63]"
            >
              <option value="g20-native">
                {orientation === 'portrait' ? '720×1600 (Nativo G20)' : '1600×720 (Nativo G20)'}
              </option>
              <option value="fhd-20-9">
                {orientation === 'portrait' ? '1080×2400 (Alta definição)' : '2400×1080 (Alta definição)'}
              </option>
            </select>

            <button
              type="button"
              onClick={handleDownload}
              className="min-h-[48px] px-4 rounded-xl bg-[#d89c63] hover:bg-[#e3ac76] text-[#141517] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <Download className="w-4 h-4" />
              {mode === 'frame' ? 'Baixar moldura PNG' : 'Baixar papel de parede'}
            </button>
          </div>
        </div>
      </div>

      {/* Right: Saved Matte Recipes (persisted in localStorage) */}
      <aside className="lg:col-span-5 rounded-2xl bg-[#1c1e21] p-5 sm:p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold text-[#efece6]">Receitas salvas</h2>
          <span className="font-mono text-xs tabular-nums text-[#9b9da3]">
            {recipes.length} {recipes.length === 1 ? 'item' : 'itens'}
          </span>
        </div>

        {recipes.length === 0 ? (
          <p className="text-xs text-[#9b9da3] leading-relaxed py-6">
            Nenhuma receita salva ainda. No Estúdio, ajuste sua cor fosca preferida e toque em “Salvar essa cor como receita”.
          </p>
        ) : (
          <div className="flex flex-col divide-y divide-white/[0.06]">
            {recipes.map((recipe) => {
              const isApplied = appliedId === recipe.id;
              return (
                <div
                  key={recipe.id}
                  className="py-3.5 first:pt-1 last:pb-1 flex items-center gap-3.5"
                >
                  <div
                    className="w-11 h-11 rounded-xl shrink-0 ring-1 ring-white/15"
                    style={{ backgroundColor: recipe.color }}
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-[#efece6] truncate">{recipe.name}</p>
                    <p className="text-xs text-[#9b9da3] font-mono tabular-nums truncate">
                      {recipe.color.toUpperCase()} · Grão {recipe.grain}% ·{' '}
                      {recipe.fillMode === 'solid'
                        ? 'Sólida'
                        : recipe.fillMode === 'gradient'
                        ? 'Suave'
                        : 'Desfoque'}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleApply(recipe)}
                      className="min-h-[38px] px-3 rounded-lg bg-[#24262a] hover:bg-[#303338] text-xs font-medium text-[#efece6] inline-flex items-center gap-1 transition-colors"
                    >
                      {isApplied ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[#d89c63]" />
                          Aplicada
                        </>
                      ) : (
                        'Aplicar'
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteRecipe(recipe.id)}
                      aria-label={`Remover ${recipe.name}`}
                      className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-lg text-[#9b9da3] hover:text-[#efece6] hover:bg-[#2a2d32] transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </aside>
    </section>
  );
}
