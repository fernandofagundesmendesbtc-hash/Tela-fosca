import { DragEvent, useEffect, useRef, useState } from 'react';
import { BarMetrics, MatteSettings } from '../types';
import { computeBarMetrics, getCanvasDimensions, isLightColor, renderFramedComposition } from '../utils/canvasEngine';

interface MotoG20PreviewProps {
  image: HTMLImageElement | null;
  contentRatio: number;
  settings: MatteSettings;
  onCanvasReady: (canvas: HTMLCanvasElement | null) => void;
  onDropFile: (file: File) => void;
  onMetricsChange: (metrics: BarMetrics) => void;
  onToggleCompare: () => void;
}

export function MotoG20Preview({
  image,
  contentRatio,
  settings,
  onCanvasReady,
  onDropFile,
  onMetricsChange,
  onToggleCompare,
}: MotoG20PreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [dragging, setDragging] = useState(false);

  const dims = getCanvasDimensions(settings.orientation, settings.resolution);
  const metrics = computeBarMetrics(dims.width, dims.height, contentRatio, settings.zoom);

  useEffect(() => {
    onCanvasReady(canvasRef.current);
    return () => onCanvasReady(null);
  }, [onCanvasReady]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const computed = renderFramedComposition(canvas, image, settings, contentRatio, {
      showDeviceGuides: true,
    });
    onMetricsChange(computed);
  }, [image, contentRatio, settings, onMetricsChange]);

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (!dragging) setDragging(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) onDropFile(file);
  };

  const isPortrait = settings.orientation === 'portrait';
  const activeHex = settings.compareBlack ? '#000000' : settings.color;
  const guideTextClass =
    !settings.compareBlack && isLightColor(settings.color)
      ? 'text-[#1c1e21]/90 bg-[#efece6]/70'
      : 'text-[#efece6]/95 bg-[#141517]/65';

  return (
    <div
      className="relative flex flex-col items-center justify-center w-full"
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {/* Moto G20 proportional bezel container */}
      <div
        className={`relative bg-[#0c0d0f] p-[8px] sm:p-[10px] shadow-[0_24px_60px_rgba(0,0,0,0.55)] ring-1 transition-all duration-200 ${
          dragging ? 'ring-[#d89c63] scale-[1.01]' : 'ring-white/10'
        } ${
          isPortrait
            ? 'w-full max-w-[300px] sm:max-w-[330px] lg:max-w-[345px] rounded-[34px]'
            : 'w-full max-w-[780px] rounded-[28px] sm:rounded-[34px]'
        }`}
      >
        <div
          className={`relative overflow-hidden bg-black w-full ${
            settings.showCorners
              ? isPortrait
                ? 'rounded-[26px]'
                : 'rounded-[20px] sm:rounded-[26px]'
              : 'rounded-[4px]'
          }`}
          style={{
            aspectRatio: `${dims.width} / ${dims.height}`,
          }}
        >
          <canvas
            ref={canvasRef}
            className="block w-full h-full object-contain"
            aria-label="Pré-visualização da tela 20:9 do Moto G20 com borda fosca"
          />

          {/* Waterdrop notch overlay (Moto G20 selfie camera cutout) — preview only */}
          {settings.showNotch && (
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute bg-[#0c0d0f] z-20 ${
                isPortrait
                  ? 'top-0 left-1/2 -translate-x-1/2 w-[54px] h-[18px] rounded-b-[14px]'
                  : 'left-0 top-1/2 -translate-y-1/2 h-[54px] w-[18px] rounded-r-[14px]'
              }`}
            >
              <span
                className={`block absolute rounded-full bg-[#1d2026] ring-1 ring-white/10 ${
                  isPortrait
                    ? 'w-[7px] h-[7px] top-[5px] left-1/2 -translate-x-1/2'
                    : 'w-[7px] h-[7px] left-[5px] top-1/2 -translate-y-1/2'
                }`}
              />
            </div>
          )}

          {/* Pixel measurement guides inside the bar regions */}
          {settings.showGuides && metrics.hasBars && (
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-10">
              {metrics.barLeft >= 24 && (
                <div
                  className="absolute top-0 bottom-0 left-0 flex items-center justify-center"
                  style={{ width: `${(metrics.barLeft / dims.width) * 100}%` }}
                >
                  <span
                    className={`font-mono text-[10px] sm:text-[11px] tabular-nums px-1.5 py-0.5 rounded whitespace-nowrap ${guideTextClass}`}
                  >
                    {metrics.barLeft}px
                  </span>
                </div>
              )}
              {metrics.barRight >= 24 && (
                <div
                  className="absolute top-0 bottom-0 right-0 flex items-center justify-center"
                  style={{ width: `${(metrics.barRight / dims.width) * 100}%` }}
                >
                  <span
                    className={`font-mono text-[10px] sm:text-[11px] tabular-nums px-1.5 py-0.5 rounded whitespace-nowrap ${guideTextClass}`}
                  >
                    {metrics.barRight}px
                  </span>
                </div>
              )}
              {metrics.barTop >= 24 && (
                <div
                  className="absolute left-0 right-0 top-0 flex items-center justify-center"
                  style={{ height: `${(metrics.barTop / dims.height) * 100}%` }}
                >
                  <span
                    className={`font-mono text-[10px] sm:text-[11px] tabular-nums px-2 py-0.5 rounded whitespace-nowrap ${guideTextClass}`}
                  >
                    Barra superior · {metrics.barTop}px
                  </span>
                </div>
              )}
              {metrics.barBottom >= 24 && (
                <div
                  className="absolute left-0 right-0 bottom-0 flex items-center justify-center"
                  style={{ height: `${(metrics.barBottom / dims.height) * 100}%` }}
                >
                  <span
                    className={`font-mono text-[10px] sm:text-[11px] tabular-nums px-2 py-0.5 rounded whitespace-nowrap ${guideTextClass}`}
                  >
                    Barra inferior · {metrics.barBottom}px
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Drag-over feedback */}
          {dragging && (
            <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#141517]/80 backdrop-blur-sm text-sm font-medium text-[#efece6]">
              Solte a imagem ou vídeo para aplicar cor fosca
            </div>
          )}
        </div>
      </div>

      {/* Quiet metadata + before/after compare toggle directly below screen */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 w-full max-w-[780px] text-xs text-[#9b9da3]">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono tabular-nums">
          <span>Moto G20</span>
          <span aria-hidden="true">·</span>
          <span>
            {dims.width} × {dims.height}
          </span>
          <span aria-hidden="true">·</span>
          <span>20:9</span>
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1.5 text-[#efece6]">
            <span
              aria-hidden="true"
              className="inline-block w-2.5 h-2.5 rounded-[3px] ring-1 ring-white/25"
              style={{ backgroundColor: activeHex }}
            />
            {settings.compareBlack ? '#000000 (antes)' : activeHex.toUpperCase()}
          </span>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-lg bg-[#1c1e21]">
          <button
            type="button"
            onClick={() => settings.compareBlack || onToggleCompare()}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 min-h-[34px] ${
              settings.compareBlack
                ? 'bg-[#303338] text-[#efece6]'
                : 'text-[#9b9da3] hover:text-[#efece6]'
            }`}
          >
            Antes (Preto)
          </button>
          <button
            type="button"
            onClick={() => !settings.compareBlack || onToggleCompare()}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 min-h-[34px] ${
              !settings.compareBlack
                ? 'bg-[#d89c63] text-[#141517]'
                : 'text-[#9b9da3] hover:text-[#efece6]'
            }`}
          >
            Depois (Fosco)
          </button>
        </div>
      </div>
    </div>
  );
}
