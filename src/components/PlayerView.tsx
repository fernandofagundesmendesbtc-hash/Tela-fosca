import { ChangeEvent, useEffect, useRef, useState } from 'react';
import {
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Upload,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { MATTE_SWATCHES } from '../data/presets';
import { MatteSettings } from '../types';
import { isLightColor } from '../utils/canvasEngine';

interface PlayerViewProps {
  settings: MatteSettings;
  onUpdateSettings: (patch: Partial<MatteSettings>) => void;
  externalVideoFile: File | null;
  onConsumeExternalVideo: () => void;
  fallbackImageSrc: string;
}

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function PlayerView({
  settings,
  onUpdateSettings,
  externalVideoFile,
  onConsumeExternalVideo,
  fallbackImageSrc,
}: PlayerViewProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [videoName, setVideoName] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [compareBlack, setCompareBlack] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Clean up object URLs on unmount or change
  useEffect(() => {
    return () => {
      if (videoUrl) URL.revokeObjectURL(videoUrl);
    };
  }, [videoUrl]);

  // Accept video dropped from Studio view
  useEffect(() => {
    if (!externalVideoFile) return;
    loadVideoFile(externalVideoFile);
    onConsumeExternalVideo();
  }, [externalVideoFile]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const loadVideoFile = (file: File) => {
    setErrorMsg(null);
    if (!file.type.startsWith('video/')) {
      setErrorMsg('Selecione um arquivo de vídeo válido (MP4, WebM ou MOV).');
      return;
    }
    if (videoUrl) URL.revokeObjectURL(videoUrl);
    const nextUrl = URL.createObjectURL(file);
    setVideoUrl(nextUrl);
    setVideoName(file.name);
    setPlaying(false);
    setCurrentTime(0);
    setDuration(0);
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) loadVideoFile(file);
    e.target.value = '';
  };

  const togglePlay = async () => {
    const v = videoRef.current;
    if (!v || !videoUrl) return;
    if (v.paused) {
      try {
        await v.play();
        setPlaying(true);
      } catch {
        setErrorMsg('Não foi possível iniciar a reprodução automática neste navegador.');
      }
    } else {
      v.pause();
      setPlaying(false);
    }
  };

  const toggleMute = () => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = !v.muted;
    setMuted(v.muted);
  };

  const handleSeek = (val: number) => {
    const v = videoRef.current;
    if (!v) return;
    v.currentTime = val;
    setCurrentTime(val);
  };

  const toggleFullscreen = async () => {
    const el = stageRef.current;
    if (!el) return;
    try {
      if (!document.fullscreenElement) {
        if (el.requestFullscreen) {
          await el.requestFullscreen();
        }
      } else {
        await document.exitFullscreen();
      }
    } catch {
      setErrorMsg('O navegador bloqueou a tela cheia automática. Tente girar o celular.');
    }
  };

  const activeBg = compareBlack ? '#000000' : settings.color;
  const lightBg = !compareBlack && isLightColor(settings.color);
  const grainOpacity = compareBlack ? 0 : Math.min(0.28, (settings.grain / 35) * 0.24);
  const vigAlpha = compareBlack ? 0 : (settings.vignette / 60) * 0.48;

  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#efece6] [text-wrap:balance]">
            Player Fosco em tela cheia
          </h1>
          <p className="mt-2 text-sm text-[#9b9da3] max-w-2xl leading-relaxed">
            Assista a qualquer vídeo salvo no Moto G20 diretamente no navegador com bordas foscas no lugar do preto puro. Nenhum vídeo sai do seu aparelho.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <input
            ref={fileInputRef}
            type="file"
            accept="video/*"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 min-h-[44px] rounded-xl bg-[#24262a] hover:bg-[#2d3036] text-sm font-medium text-[#efece6] transition-colors whitespace-nowrap"
          >
            <Upload className="w-4 h-4 text-[#d89c63]" />
            {videoName ? 'Trocar vídeo' : 'Escolher vídeo'}
          </button>
          <button
            type="button"
            onClick={toggleFullscreen}
            className="inline-flex items-center gap-2 px-4 min-h-[44px] rounded-xl bg-[#d89c63] hover:bg-[#e3ac76] text-sm font-semibold text-[#141517] transition-colors whitespace-nowrap"
          >
            {isFullscreen ? (
              <>
                <Minimize2 className="w-4 h-4" />
                Sair
              </>
            ) : (
              <>
                <Maximize2 className="w-4 h-4" />
                Tela cheia
              </>
            )}
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="px-4 py-3 rounded-xl bg-[#2e2328] text-[#efece6] text-xs ring-1 ring-[#d89c63]/30">
          {errorMsg}
        </div>
      )}

      {/* Fullscreen-capable matte theater viewport */}
      <div
        ref={stageRef}
        className={`relative overflow-hidden flex items-center justify-center transition-colors duration-200 select-none ${
          isFullscreen
            ? 'w-screen h-screen rounded-none'
            : 'w-full rounded-2xl aspect-[20/9] max-h-[58vh] min-h-[240px] ring-1 ring-white/10'
        }`}
        style={{ backgroundColor: activeBg }}
      >
        {/* Radial vignette over matte bars */}
        {vigAlpha > 0 && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-0"
            style={{
              background: `radial-gradient(ellipse at center, rgba(0,0,0,0) 35%, rgba(0,0,0,${vigAlpha.toFixed(3)}) 100%)`,
            }}
          />
        )}

        {/* Organic matte grain texture overlay */}
        {grainOpacity > 0 && (
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 w-full h-full z-0"
            style={{ opacity: grainOpacity }}
          >
            <filter id="matte-player-noise">
              <feTurbulence
                type="fractalNoise"
                baseFrequency="0.82"
                numOctaves="2"
                stitchTiles="stitch"
              />
              <feColorMatrix type="saturate" values="0" />
            </filter>
            <rect width="100%" height="100%" filter="url(#matte-player-noise)" />
          </svg>
        )}

        {/* Content surface (real video or sample still preview) */}
        {videoUrl ? (
          <video
            ref={videoRef}
            src={videoUrl}
            playsInline
            onClick={togglePlay}
            onLoadedMetadata={(e) => {
              const v = e.currentTarget;
              setDuration(v.duration || 0);
            }}
            onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
            onEnded={() => setPlaying(false)}
            onError={() =>
              setErrorMsg('Este formato de vídeo não é suportado pelo navegador. Tente MP4 (H.264).')
            }
            className={`relative z-10 max-h-full max-w-full cursor-pointer transition-transform duration-200 ${
              settings.edgeStyle === 'rounded' && !compareBlack ? 'rounded-xl' : ''
            } ${
              settings.edgeStyle === 'hairline' && !compareBlack
                ? lightBg
                  ? 'ring-1 ring-[#141517]/20'
                  : 'ring-1 ring-white/12'
                : ''
            }`}
            style={{
              transform: `scale(${settings.zoom / 100})`,
              aspectRatio: 'auto',
            }}
          />
        ) : (
          <div
            className={`relative z-10 h-full aspect-[16/9] max-w-full overflow-hidden flex items-center justify-center transition-transform duration-200 ${
              settings.edgeStyle === 'rounded' && !compareBlack ? 'rounded-xl' : ''
            } ${
              settings.edgeStyle === 'hairline' && !compareBlack
                ? lightBg
                  ? 'ring-1 ring-[#141517]/20'
                  : 'ring-1 ring-white/12'
                : ''
            }`}
            style={{ transform: `scale(${settings.zoom / 100})` }}
          >
            <img
              src={fallbackImageSrc}
              alt="Exemplo de vídeo 16:9 no player fosco"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent flex flex-col items-center justify-end pb-6 px-4 text-center">
              <p className="text-sm font-medium text-[#efece6]">
                Prévia de vídeo 16:9 em tela 20:9
              </p>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="mt-3 px-4 py-2 min-h-[40px] rounded-xl bg-[#d89c63] hover:bg-[#e3ac76] text-[#141517] text-xs font-semibold transition-colors"
              >
                Carregar vídeo da galeria
              </button>
            </div>
          </div>
        )}

        {/* Fullscreen floating exit control */}
        {isFullscreen && (
          <button
            type="button"
            onClick={toggleFullscreen}
            className="absolute top-4 right-4 z-30 inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl bg-[#141517]/75 backdrop-blur-sm text-[#efece6] text-xs font-medium ring-1 ring-white/15"
          >
            <Minimize2 className="w-3.5 h-3.5" />
            Sair da tela cheia
          </button>
        )}

        {/* Video transport bar */}
        {videoUrl && (
          <div className="absolute bottom-3 left-3 right-3 sm:left-5 sm:right-5 z-20 flex items-center gap-3 px-3.5 py-2 rounded-xl bg-[#141517]/80 backdrop-blur-md ring-1 ring-white/10">
            <button
              type="button"
              onClick={togglePlay}
              aria-label={playing ? 'Pausar' : 'Reproduzir'}
              className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg hover:bg-white/10 text-[#efece6] transition-colors shrink-0"
            >
              {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            </button>

            <span className="font-mono text-[11px] tabular-nums text-[#efece6] shrink-0">
              {formatTime(currentTime)}
            </span>

            <input
              type="range"
              min={0}
              max={duration || 100}
              step={0.1}
              value={currentTime}
              onChange={(e) => handleSeek(Number(e.target.value))}
              aria-label="Posição do vídeo"
              className="matte-slider flex-1"
            />

            <span className="font-mono text-[11px] tabular-nums text-[#9b9da3] shrink-0">
              {formatTime(duration)}
            </span>

            <button
              type="button"
              onClick={toggleMute}
              aria-label={muted ? 'Ativar som' : 'Silenciar'}
              className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg hover:bg-white/10 text-[#efece6] transition-colors shrink-0"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
          </div>
        )}
      </div>

      {/* Quick matte controls bar under the player */}
      <div className="rounded-2xl bg-[#1c1e21] p-5 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-6">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-[#efece6]">Cor das barras do player</span>
            <button
              type="button"
              onClick={() => setCompareBlack((b) => !b)}
              className="text-xs font-medium text-[#d89c63] hover:text-[#e3ac76] min-h-[32px] px-1"
            >
              {compareBlack ? 'Voltar para cor fosca' : 'Comparar com preto puro'}
            </button>
          </div>
          <div className="grid grid-cols-6 sm:grid-cols-12 gap-2">
            {MATTE_SWATCHES.map((sw) => {
              const selected =
                !compareBlack && sw.hex.toLowerCase() === settings.color.toLowerCase();
              return (
                <button
                  key={sw.id}
                  type="button"
                  title={sw.name}
                  aria-label={sw.name}
                  onClick={() => {
                    setCompareBlack(false);
                    onUpdateSettings({ color: sw.hex });
                  }}
                  className={`aspect-square rounded-lg min-h-[38px] transition-transform ${
                    selected
                      ? 'ring-2 ring-[#d89c63] ring-offset-2 ring-offset-[#1c1e21] scale-105'
                      : 'ring-1 ring-white/10 hover:scale-105'
                  }`}
                  style={{ backgroundColor: sw.hex }}
                />
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-3">
          <div className="flex items-center justify-between text-xs mb-1">
            <span className="text-[#efece6] font-medium">Textura fosca</span>
            <span className="font-mono tabular-nums text-[#9b9da3]">{settings.grain}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={35}
            value={settings.grain}
            onChange={(e) => {
              setCompareBlack(false);
              onUpdateSettings({ grain: Number(e.target.value) });
            }}
            className="matte-slider"
          />
        </div>

        <div className="lg:col-span-3">
          <div className="flex items-center justify-between text-xs mb-1">
            <span className="text-[#efece6] font-medium">Zoom do vídeo</span>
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

      {videoName && (
        <p className="text-xs text-[#9b9da3] font-mono">
          Reproduzindo arquivo local: {videoName}
        </p>
      )}
    </section>
  );
}
