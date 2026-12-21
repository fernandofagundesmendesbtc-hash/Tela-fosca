export type AppTab = 'studio' | 'player' | 'wallpaper' | 'apk' | 'guide';

export interface ApkOverlayConfig {
  color: string;
  barWidthPx: number; // px on 1600x720 Moto G20 screen (0 to 360)
  opacityPercent: number; // 20 to 100
  grainPercent: number; // 0 to 35
  landscapeOnly: boolean;
  coverNotch: boolean;
  autoStartTile: boolean;
  packageName: string;
}

export type Orientation = 'landscape' | 'portrait';

export type ResolutionPreset = 'g20-native' | 'fhd-20-9';

export type FillMode = 'solid' | 'gradient' | 'blur';

export type EdgeStyle = 'none' | 'hairline' | 'rounded';

export type ExportFormat = 'image/png' | 'image/jpeg' | 'image/webp';

export type SampleId = 'cinema-16-9' | 'courtyard-4-3' | 'square-1-1' | 'ultrawide-21-9';

export type TemplateRatio = '16:9' | '4:3' | '1:1' | '21:9';

export interface MatteSwatch {
  id: string;
  name: string;
  hex: string;
  group: 'escuros' | 'neutros';
  note: string;
}

export interface SampleScene {
  id: SampleId;
  label: string;
  ratioLabel: string;
  ratioValue: number;
  src: string;
  suggestedHex: string;
  description: string;
}

export interface MatteSettings {
  color: string;
  fillMode: FillMode;
  grain: number; // 0 to 35
  vignette: number; // 0 to 60
  blurStrength: number; // 8 to 40
  blurDim: number; // 20 to 85
  edgeStyle: EdgeStyle;
  zoom: number; // 100 to 130 (%)
  orientation: Orientation;
  resolution: ResolutionPreset;
  showNotch: boolean;
  showCorners: boolean;
  showGuides: boolean;
  compareBlack: boolean;
}

export interface SavedRecipe {
  id: string;
  name: string;
  color: string;
  fillMode: FillMode;
  grain: number;
  vignette: number;
  edgeStyle: EdgeStyle;
  blurDim: number;
  createdAt: number;
}

export interface BarMetrics {
  canvasW: number;
  canvasH: number;
  drawX: number;
  drawY: number;
  drawW: number;
  drawH: number;
  barLeft: number;
  barRight: number;
  barTop: number;
  barBottom: number;
  hasBars: boolean;
}
