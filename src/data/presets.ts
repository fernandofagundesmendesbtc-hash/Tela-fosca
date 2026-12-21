import { MatteSettings, MatteSwatch, SampleScene, SavedRecipe } from '../types';

export const MOTO_G20_SPECS = {
  model: 'Motorola Moto G20',
  diagonal: '6,5" IPS LCD',
  nativeShort: 720,
  nativeLong: 1600,
  fhdShort: 1080,
  fhdLong: 2400,
  aspectLabel: '20:9',
  notchRatioWidth: 0.165,
  notchRatioHeight: 0.036,
  cornerRadiusRatio: 0.088, // relative to short edge
};

export const MATTE_SWATCHES: MatteSwatch[] = [
  { id: 'grafite', name: 'Grafite fosco', hex: '#26282B', group: 'escuros', note: 'Equilíbrio ideal para filmes' },
  { id: 'carvao', name: 'Carvão quente', hex: '#2C2825', group: 'escuros', note: 'Conforto para assistir à noite' },
  { id: 'ardosia', name: 'Ardósia fria', hex: '#212931', group: 'escuros', note: 'Combina com cenas noturnas' },
  { id: 'musgo', name: 'Musgo sombra', hex: '#242B26', group: 'escuros', note: 'Verde escuro discreto' },
  { id: 'ameixa', name: 'Ameixa seca', hex: '#2E2328', group: 'escuros', note: 'Tom fosco suave e quente' },
  { id: 'chumbo', name: 'Chumbo suave', hex: '#34373D', group: 'escuros', note: 'Menor contraste com a imagem' },
  { id: 'concreto', name: 'Concreto claro', hex: '#52565C', group: 'neutros', note: 'Neutro para uso diurno' },
  { id: 'argila', name: 'Argila fosca', hex: '#5E5149', group: 'neutros', note: 'Aconchegante para fotos' },
  { id: 'nevoa', name: 'Azul névoa', hex: '#3E4D5B', group: 'neutros', note: 'Suaviza vídeos 16:9 claros' },
  { id: 'lavanda', name: 'Lavanda seca', hex: '#5D5663', group: 'neutros', note: 'Fundo sutil para retratos' },
  { id: 'areia', name: 'Areia fosca', hex: '#BEB6A8', group: 'neutros', note: 'Estilo papel editorial' },
  { id: 'papel', name: 'Papel cru', hex: '#D8D3CA', group: 'neutros', note: 'Ótimo para fotos claras' },
];

export const SAMPLE_SCENES: SampleScene[] = [
  {
    id: 'cinema-16-9',
    label: 'Estrada costeira',
    ratioLabel: '16:9',
    ratioValue: 16 / 9,
    src: '/src/assets/images/sample_cinema_scene_1797836377496.jpg',
    suggestedHex: '#252B31',
    description: 'Simula YouTube e séries em 16:9 com barras laterais na tela 20:9.',
  },
  {
    id: 'courtyard-4-3',
    label: 'Pátio de concreto',
    ratioLabel: '4:3',
    ratioValue: 4 / 3,
    src: '/src/assets/images/sample_classic_frame_1797836377420.jpg',
    suggestedHex: '#5A534B',
    description: 'Simula jogos clássicos e vídeos antigos com barras largas.',
  },
  {
    id: 'square-1-1',
    label: 'Enquadramento 1:1',
    ratioLabel: '1:1',
    ratioValue: 1,
    src: '/src/assets/images/sample_classic_frame_1797836377420.jpg',
    suggestedHex: '#C7BFB2',
    description: 'Simula fotos quadradas em retrato ou paisagem no G20.',
  },
  {
    id: 'ultrawide-21-9',
    label: 'Cinema 21:9',
    ratioLabel: '21:9',
    ratioValue: 21 / 9,
    src: '/src/assets/images/sample_cinema_scene_1797836377496.jpg',
    suggestedHex: '#26282B',
    description: 'Simula filmes ultrawide com filetes finos no topo e embaixo.',
  },
];

export const DEFAULT_MATTE_SETTINGS: MatteSettings = {
  color: '#252B31',
  fillMode: 'solid',
  grain: 12,
  vignette: 22,
  blurStrength: 22,
  blurDim: 55,
  edgeStyle: 'hairline',
  zoom: 100,
  orientation: 'landscape',
  resolution: 'g20-native',
  showNotch: true,
  showCorners: true,
  showGuides: true,
  compareBlack: false,
};

export const DEFAULT_RECIPES: SavedRecipe[] = [
  {
    id: 'recipe-noite-cinema',
    name: 'Cinema Noturno',
    color: '#26282B',
    fillMode: 'solid',
    grain: 14,
    vignette: 28,
    edgeStyle: 'hairline',
    blurDim: 55,
    createdAt: 1740000000000,
  },
  {
    id: 'recipe-carvao-quente',
    name: 'Carvão Suave',
    color: '#2C2825',
    fillMode: 'gradient',
    grain: 16,
    vignette: 24,
    edgeStyle: 'rounded',
    blurDim: 55,
    createdAt: 1740000001000,
  },
  {
    id: 'recipe-papel-dia',
    name: 'Papel Editorial',
    color: '#CFC8BC',
    fillMode: 'solid',
    grain: 18,
    vignette: 10,
    edgeStyle: 'hairline',
    blurDim: 45,
    createdAt: 1740000002000,
  },
];

export const TEMPLATE_RATIOS: { id: '16:9' | '4:3' | '1:1' | '21:9'; label: string; value: number; detail: string }[] = [
  { id: '16:9', label: '16:9 Vídeo', value: 16 / 9, detail: 'YouTube, TV e jogos atuais' },
  { id: '4:3', label: '4:3 Clássico', value: 4 / 3, detail: 'Emuladores e vídeos antigos' },
  { id: '1:1', label: '1:1 Quadrado', value: 1, detail: 'Posts e recortes centrais' },
  { id: '21:9', label: '21:9 Cinema', value: 21 / 9, detail: 'Filmes em tela larga' },
];
