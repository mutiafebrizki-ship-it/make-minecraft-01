// The hollow's own materials. Nothing here is borrowed: Loam is packed
// root-soil, Rime is cold bedrock, Emberglass is the gravity mineral, Bloom is
// the glowing moss, and a Sunshard is what the beacon wants back.

export const B = {
  EMPTY: 0,
  LOAM: 1,
  RIME: 2,
  EMBER: 3,
  BLOOM: 4,
  SHARD: 5,
};

export const BLOCKS = {
  [B.LOAM]: {
    name: 'Loam',
    hardness: 0.20,
    solid: true,
    placeable: true,
    base: '#5a4463',
    light: '#75577e',
    dark: '#43304d',
    yields: B.LOAM,
  },
  [B.RIME]: {
    name: 'Rime',
    hardness: 0.34,
    solid: true,
    placeable: true,
    base: '#3b4568',
    light: '#4f5b84',
    dark: '#2b3350',
    yields: B.RIME,
  },
  [B.EMBER]: {
    name: 'Emberglass',
    hardness: 0.46,
    solid: true,
    placeable: false,
    base: '#c2701f',
    light: '#ffc46b',
    dark: '#7d4512',
    glow: '#ffb347',
    yields: null,
  },
  [B.BLOOM]: {
    name: 'Bloom',
    hardness: 0.16,
    solid: true,
    placeable: true,
    base: '#2b6469',
    light: '#57e0cd',
    dark: '#1d484d',
    glow: '#4fe3d0',
    yields: B.BLOOM,
  },
  [B.SHARD]: {
    name: 'Sunshard',
    hardness: 0.28,
    solid: false,
    placeable: false,
    base: '#ffd166',
    light: '#fff3c4',
    dark: '#b8862a',
    glow: '#ffd166',
    yields: null,
  },
};

export function isSolidId(id) {
  const def = BLOCKS[id];
  return !!(def && def.solid);
}

export function isMineable(id) {
  return id !== B.EMPTY;
}
