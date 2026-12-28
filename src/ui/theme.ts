/** Jewel style: cut gems on dark purple. */
export const colors = {
  backgroundTop: '#3A1D7A',
  backgroundBottom: '#150B3A',
  board: '#170C3D',
  cell: '#24155A',
  panel: '#2A1762',
  control: '#4A2C93',
  text: '#FFFFFF',
  textSoft: '#C6B4F5',
  textDark: '#1A0840',
  starOff: '#5C4699',
  gold: '#FFD25E',
  ice: '#D3DFEC',
  iceMark: '#8FA9BD',
  stone: '#6F6496',
  switchOn: '#4CC0C4',
} as const;

/** Block colours. A piece or a board cell keeps its place in this list. */
export const gems = [
  '#E5386D',
  '#2F86F0',
  '#22B573',
  '#F39A1F',
  '#9A4BEA',
  '#19B5C9',
  '#F25FB4',
  '#F2CB2E',
] as const;

/** Light and shade on the cut faces of a gem. The same for every colour. */
export const facets = {
  top: 'rgba(255,255,255,0.5)',
  left: 'rgba(255,255,255,0.2)',
  right: 'rgba(26,8,64,0.18)',
  bottom: 'rgba(26,8,64,0.35)',
  shine: 'rgba(255,255,255,0.25)',
} as const;

export const fonts = {
  regular: 'Outfit_400Regular',
  medium: 'Outfit_500Medium',
  semibold: 'Outfit_600SemiBold',
} as const;

export const radius = 12;
