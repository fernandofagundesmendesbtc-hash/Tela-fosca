import { useMemo, useState } from 'react';
import { Check, Copy, Download, FileCode2, Smartphone } from 'lucide-react';
import { MATTE_SWATCHES, SAMPLE_SCENES } from '../data/presets';
import { ApkOverlayConfig } from '../types';
import {
  downloadAndroidProjectZip,
  generateAndroidProjectFiles,
} from '../utils/androidProjectGenerator';

interface ApkBuilderViewProps {
  config: ApkOverlayConfig;
  onUpdateConfig: (patch: Partial<ApkOverlayConfig>) => void;
  onNotify: (message: string) => void;
}

export function ApkBuilderView({
  config,
  onUpdateConfig,
  onNotify,
}: ApkBuilderViewProps) {
  const [downloading, setDownloading] = useState(false);
  const [selectedFileIndex, setSelectedFileIndex] = useState(0);
  const [copied, setCopied] = useState(false);

  const files = useMemo(() => generateAndroidProjectFiles(config), [config]);
  const activeFile = files[selectedFileIndex] ?? files[0];

  const barPercent = Math.min(45, (config.barWidthPx / 1600) * 100);
  const grainOpacity = Math.min(0.28, (config.grainPercent / 35) * 0.24);

  const handleDownloadZip = async () => {
    setDownloading(true);
    try {
      const filename = await downloadAndroidProjectZip(config);
      onNotify(`Projeto baixado: ${filename}`);
    } catch {
      onNotify('Não foi possível gerar o arquivo ZIP.');
    } finally {
      setDownloading(false);
    }
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(activeFile.content);
      setCopied(true);
      onNotify(`Código copiado: ${activeFile.path.split('/').pop()}`);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      onNotify('Selecione e copie o código manualmente.');
    }
  };

  const widthPresets = [
    { px: 160, label: '16:9 · 160px' },
    { px: 320, label: '4:3 · 320px' },
    { px: 80, label: 'Leve · 80px' },
  ];

  return (
    <section className="flex flex-col gap-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#efece6] [text-wrap:balance]">
            Aplicativo Android (APK) com barras foscas reais
          </h1>
          <p className="mt-2 text-sm sm:text-[15px] text-[#9b9da3] max-w-3xl leading-relaxed">
            Como este ambiente roda no navegador, não consigo compilar o arquivo <span className="font-mono text-[#efece6]">.apk</span> pronto direto aqui. Mas preparei o projeto nativo em Kotlin que cobre as barras laterais sobre qualquer app no Moto G20 (sem bloquear toques e com botão rápido na barra de notificações).
          </p>
        </div>

        <button
          type="button"
          onClick={handleDownloadZip}
          disabled={downloading}
          className="inline-flex items-center justify-center gap-2 px-5 min-h-[48px] rounded-xl bg-[#d89c63] hover:bg-[#e3ac76] disabled:opacity-60 text-[#141517] text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
        >
          <Download className="w-4 h-4" />
          {downloading ? 'Gerando ZIP...' : 'Baixar projeto Android (.zip)'}
        </button>
      </div>

      {/* Main split: Live Android Overlay Simulator + APK Config */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 flex flex-col gap-4">
          <div className="rounded-2xl bg-[#181a1d] p-5 sm:p-8 flex flex-col items-center justify-center">
            {/* Moto G20 landscape screen simulating Android TYPE_APPLICATION_OVERLAY */}
            <div className="relative w-full max-w-[680px] bg-[#0c0d0f] p-[9px] rounded-[28px] sm:rounded-[34px] ring-1 ring-white/10 shadow-[0_24px_60px_rgba(0,0,0,0.55)]">
              <div
                className="relative w-full overflow-hidden rounded-[20px] sm:rounded-[26px] bg-black"
                style={{ aspectRatio: '1600 / 720' }}
              >
                {/* Underlying video/game app (16:9 centered over pure black) */}
                <img
                  src={SAMPLE_SCENES[0].src}
                  alt="Simulação de aplicativo em tela cheia no Moto G20"
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 m-auto h-full aspect-[16/9] object-cover"
                />

                {/* Left Android SYSTEM_ALERT_WINDOW matte bar */}
                {config.barWidthPx > 0 && (
                  <div
                    aria-hidden="true"
                    className="absolute top-0 bottom-0 left-0 z-10 pointer-events-none transition-all duration-150 overflow-hidden"
                    style={{
                      width: `${barPercent}%`,
                      backgroundColor: config.color,
                      opacity: config.opacityPercent / 100,
                    }}
                  >
                    {grainOpacity > 0 && (
                      <svg
                        className="w-full h-full"
                        style={{ opacity: grainOpacity }}
                      >
                        <filter id="apk-grain-left">
                          <feTurbulence
                            type="fractalNoise"
                            baseFrequency="0.85"
                            numOctaves="2"
                            stitchTiles="stitch"
                          />
                          <feColorMatrix type="saturate" values="0" />
                        </filter>
                        <rect width="100%" height="100%" filter="url(#apk-grain-left)" />
                      </svg>
                    )}
                    <span className="absolute inset-0 flex items-center justify-center font-mono text-[10px] sm:text-[11px] tabular-nums text-[#efece6]/85">
                      {config.barWidthPx}px
                    </span>
                  </div>
                )}

                {/* Right Android SYSTEM_ALERT_WINDOW matte bar */}
                {config.barWidthPx > 0 && (
                  <div
                    aria-hidden="true"
                    className="absolute top-0 bottom-0 right-0 z-10 pointer-events-none transition-all duration-150 overflow-hidden"
                    style={{
                      width: `${barPercent}%`,
                      backgroundColor: config.color,
                      opacity: config.opacityPercent / 100,
                    }}
                  >
                    {grainOpacity > 0 && (
                      <svg
                        className="w-full h-full"
                        style={{ opacity: grainOpacity }}
                      >
                        <filter id="apk-grain-right">
                          <feTurbulence
                            type="fractalNoise"
                            baseFrequency="0.85"
                            numOctaves="2"
                            stitchTiles="stitch"
                          />
                          <feColorMatrix type="saturate" values="0" />
                        </filter>
                        <rect width="100%" height="100%" filter="url(#apk-grain-right)" />
                      </svg>
                    )}
                    <span className="absolute inset-0 flex items-center justify-center font-mono text-[10px] sm:text-[11px] tabular-nums text-[#efece6]/85">
                      {config.barWidthPx}px
                    </span>
                  </div>
                )}

                {/* Waterdrop notch */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute left-0 top-1/2 -translate-y-1/2 h-[54px] w-[18px] rounded-r-[14px] bg-[#0c0d0f] z-20"
                >
                  <span className="block absolute rounded-full bg-[#1d2026] ring-1 ring-white/10 w-[7px] h-[7px] left-[5px] top-1/2 -translate-y-1/2" />
                </div>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-xs text-[#9b9da3] font-mono tabular-nums">
              <span>Simulação da sobreposição Android</span>
              <span aria-hidden="true">·</span>
              <span>{config.color.toUpperCase()}</span>
              <span aria-hidden="true">·</span>
              <span>{config.barWidthPx}px cada lado</span>
              <span aria-hidden="true">·</span>
              <span>Opacidade {config.opacityPercent}%</span>
            </div>
          </div>

          {/* Two clear ways to turn the ZIP into an installable APK */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-2xl bg-[#1c1e21] p-5">
              <div className="flex items-center gap-2 text-[#d89c63] text-xs font-medium mb-2">
                <Smartphone className="w-4 h-4" />
                <span>Opção 1 · Sem PC nem Android Studio</span>
              </div>
              <h2 className="font-display text-base font-semibold text-[#efece6]">
                Compilar o APK grátis pelo GitHub
              </h2>
              <ol className="mt-3 space-y-2 text-xs text-[#9b9da3] leading-relaxed list-decimal list-inside">
                <li>Baixe o arquivo <span className="text-[#efece6]">.zip</span> aqui e extraia.</li>
                <li>Crie um repositório vazio no GitHub e envie todos os arquivos (incluindo <span className="font-mono text-[#efece6]">.github/workflows</span>).</li>
                <li>Abra a aba <span className="text-[#efece6]">Actions</span> → execute <span className="text-[#efece6]">Compilar APK Tela Fosca</span>.</li>
                <li>Baixe o <span className="font-mono text-[#efece6]">app-debug.apk</span> e instale no Moto G20.</li>
              </ol>
            </div>

            <div className="rounded-2xl bg-[#1c1e21] p-5">
              <div className="flex items-center gap-2 text-[#efece6] text-xs font-medium mb-2">
                <FileCode2 className="w-4 h-4 text-[#d89c63]" />
                <span>Opção 2 · No computador</span>
              </div>
              <h2 className="font-display text-base font-semibold text-[#efece6]">
                Compilar no Android Studio
              </h2>
              <ol className="mt-3 space-y-2 text-xs text-[#9b9da3] leading-relaxed list-decimal list-inside">
                <li>Extraia o <span className="text-[#efece6]">.zip</span> em uma pasta no computador.</li>
                <li>Abra essa pasta no <span className="text-[#efece6]">Android Studio</span> e aguarde o Gradle sincronizar.</li>
                <li>Vá em <span className="text-[#efece6]">Build → Build APK(s)</span>.</li>
                <li>Copie <span className="font-mono text-[#efece6]">app-debug.apk</span> para o Moto G20 e toque para instalar.</li>
              </ol>
            </div>
          </div>
        </div>

        {/* Right: APK Default Settings Panel */}
        <aside className="lg:col-span-5 rounded-2xl bg-[#1c1e21] p-5 sm:p-6 flex flex-col gap-5">
          <div>
            <h2 className="text-sm font-semibold text-[#efece6] mb-1">
              Configuração inicial do APK
            </h2>
            <p className="text-xs text-[#9b9da3]">
              Esses valores já vão gravados dentro do aplicativo Android. Depois de instalado, você ainda pode mudar tudo em tempo real no celular.
            </p>
          </div>

          {/* Colors */}
          <div>
            <div className="flex items-center justify-between text-xs mb-2.5">
              <span className="text-[#efece6] font-medium">Cor fosca padrão</span>
              <span className="font-mono tabular-nums text-[#9b9da3]">{config.color.toUpperCase()}</span>
            </div>
            <div className="grid grid-cols-6 gap-2">
              {MATTE_SWATCHES.map((sw) => {
                const selected = sw.hex.toLowerCase() === config.color.toLowerCase();
                return (
                  <button
                    key={sw.id}
                    type="button"
                    title={sw.name}
                    aria-label={sw.name}
                    onClick={() => onUpdateConfig({ color: sw.hex })}
                    className={`aspect-square rounded-lg min-h-[38px] ${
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

          {/* Width Presets & Slider */}
          <div>
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="text-[#efece6] font-medium">Largura de cada barra lateral</span>
              <span className="font-mono tabular-nums text-[#9b9da3]">{config.barWidthPx} px</span>
            </div>

            <div className="grid grid-cols-3 gap-1.5 mb-2">
              {widthPresets.map((p) => (
                <button
                  key={p.px}
                  type="button"
                  onClick={() => onUpdateConfig({ barWidthPx: p.px })}
                  className={`py-2 px-1.5 rounded-lg text-[11px] font-mono tabular-nums min-h-[36px] transition-colors ${
                    config.barWidthPx === p.px
                      ? 'bg-[#2a2d32] ring-1 ring-[#d89c63]/70 text-[#efece6]'
                      : 'bg-[#141517] text-[#9b9da3] hover:text-[#efece6]'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <input
              type="range"
              min={0}
              max={360}
              value={config.barWidthPx}
              onChange={(e) => onUpdateConfig({ barWidthPx: Number(e.target.value) })}
              className="matte-slider"
            />
          </div>

          {/* Opacity */}
          <div>
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="text-[#efece6] font-medium">Opacidade da barra</span>
              <span className="font-mono tabular-nums text-[#9b9da3]">{config.opacityPercent}%</span>
            </div>
            <input
              type="range"
              min={20}
              max={100}
              value={config.opacityPercent}
              onChange={(e) => onUpdateConfig({ opacityPercent: Number(e.target.value) })}
              className="matte-slider"
            />
          </div>

          {/* Grain */}
          <div>
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="text-[#efece6] font-medium">Textura fosca (granulação)</span>
              <span className="font-mono tabular-nums text-[#9b9da3]">{config.grainPercent}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={35}
              value={config.grainPercent}
              onChange={(e) => onUpdateConfig({ grainPercent: Number(e.target.value) })}
              className="matte-slider"
            />
          </div>

          <hr className="border-white/[0.07]" />

          {/* Android behavior toggles */}
          <div className="flex flex-col gap-3 text-xs text-[#efece6]">
            <label className="flex items-center justify-between gap-3 cursor-pointer min-h-[36px]">
              <span>Mostrar apenas com tela deitada (paisagem)</span>
              <input
                type="checkbox"
                checked={config.landscapeOnly}
                onChange={(e) => onUpdateConfig({ landscapeOnly: e.target.checked })}
                className="accent-[#d89c63] w-4 h-4 shrink-0"
              />
            </label>
            <label className="flex items-center justify-between gap-3 cursor-pointer min-h-[36px]">
              <span>Estender cor ao redor do entalhe em gota</span>
              <input
                type="checkbox"
                checked={config.coverNotch}
                onChange={(e) => onUpdateConfig({ coverNotch: e.target.checked })}
                className="accent-[#d89c63] w-4 h-4 shrink-0"
              />
            </label>
          </div>

          <button
            type="button"
            onClick={handleDownloadZip}
            disabled={downloading}
            className="w-full min-h-[48px] px-4 rounded-xl bg-[#d89c63] hover:bg-[#e3ac76] disabled:opacity-60 text-[#141517] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
          >
            <Download className="w-4 h-4" />
            {downloading ? 'Gerando ZIP...' : 'Baixar projeto Android (.zip)'}
          </button>

          <p className="text-[11px] text-[#9b9da3] leading-relaxed">
            Inclui 18 arquivos prontos: Kotlin, ícone vetorial, serviço de sobreposição, atalho rápido na barra de notificações e workflow automático para gerar o APK no GitHub.
          </p>
        </aside>
      </div>

      {/* Source code inspector */}
      <div className="rounded-2xl bg-[#1c1e21] overflow-hidden ring-1 ring-white/[0.06]">
        <div className="px-4 sm:px-5 py-3 border-b border-white/[0.07] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 overflow-x-auto max-w-full">
            {files.slice(0, 6).map((f, idx) => {
              const shortName = f.path.split('/').pop() ?? f.path;
              const active = idx === selectedFileIndex;
              return (
                <button
                  key={f.path}
                  type="button"
                  onClick={() => setSelectedFileIndex(idx)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-mono whitespace-nowrap shrink-0 min-h-[34px] transition-colors ${
                    active
                      ? 'bg-[#2a2d32] text-[#efece6]'
                      : 'text-[#9b9da3] hover:text-[#efece6]'
                  }`}
                >
                  {shortName}
                </button>
              );
            })}
            <select
              aria-label="Escolher outro arquivo do projeto Android"
              value={selectedFileIndex}
              onChange={(e) => setSelectedFileIndex(Number(e.target.value))}
              className="h-[34px] px-2.5 rounded-lg bg-[#141517] text-[#efece6] text-xs font-mono ring-1 ring-white/10 focus:outline-none focus:ring-[#d89c63]"
            >
              {files.map((f, idx) => (
                <option key={f.path} value={idx}>
                  {f.path.split('/').pop()}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={handleCopyCode}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#24262a] hover:bg-[#303338] text-xs font-medium text-[#efece6] min-h-[34px] whitespace-nowrap shrink-0"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#d89c63]" />
                Copiado
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-[#d89c63]" />
                Copiar arquivo
              </>
            )}
          </button>
        </div>

        <div className="px-4 sm:px-5 py-2 bg-[#17191c] text-xs text-[#9b9da3] flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.05]">
          <span className="font-mono text-[#efece6]/85 truncate">{activeFile.path}</span>
          <span>{activeFile.description}</span>
        </div>

        <pre className="p-4 sm:p-5 overflow-x-auto max-h-[380px] text-[12px] leading-relaxed font-mono text-[#d8d6d0] bg-[#141517]">
          <code>{activeFile.content}</code>
        </pre>
      </div>
    </section>
  );
}
