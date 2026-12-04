export type LevelTheme = {
  background: string;
  surface: string;
  accent: string;
  accentSoft: string;
  frame: string;
  motif: 'primitive' | 'settlement' | 'industrial' | 'digital' | 'space' | 'mars';
  label: 'EARTH ERA' | 'CIVILIZATION ERA' | 'INDUSTRIAL ERA' | 'ADVANCED ERA' | 'SPACE ERA' | 'MARS ERA';
};

const fallbackTheme: LevelTheme = {
  background: '#F4EFE7',
  surface: '#FFFDFC',
  accent: '#9A5B38',
  accentSoft: '#F1E4D8',
  frame: '#C79A74',
  motif: 'primitive',
  label: 'EARTH ERA',
};

export const levelThemes: Record<number, LevelTheme> = {
  14: { ...fallbackTheme, background: '#EEE7D7', frame: '#80664F', motif: 'primitive', label: 'EARTH ERA' },
  13: { ...fallbackTheme, background: '#EEE8D8', accent: '#7A6548', frame: '#A98C62', motif: 'settlement', label: 'EARTH ERA' },
  12: { ...fallbackTheme, background: '#EBE5D2', accent: '#697452', accentSoft: '#E4E8D8', frame: '#8C9A70', motif: 'settlement', label: 'CIVILIZATION ERA' },
  11: { ...fallbackTheme, background: '#E7E9D8', accent: '#52705C', accentSoft: '#DAE7DD', frame: '#769181', motif: 'settlement', label: 'CIVILIZATION ERA' },
  10: { ...fallbackTheme, background: '#E3E5E0', accent: '#4E6672', accentSoft: '#D8E4E8', frame: '#718C98', motif: 'industrial', label: 'INDUSTRIAL ERA' },
  9: { ...fallbackTheme, background: '#DDE4E4', accent: '#536A73', accentSoft: '#D7E5E6', frame: '#66818A', motif: 'industrial', label: 'INDUSTRIAL ERA' },
  8: { ...fallbackTheme, background: '#D8DFE5', accent: '#4A627A', accentSoft: '#D6E1EA', frame: '#718B9F', motif: 'industrial', label: 'INDUSTRIAL ERA' },
  7: { ...fallbackTheme, background: '#D9DFEA', accent: '#586A95', accentSoft: '#DDE3F1', frame: '#7E8CB2', motif: 'digital', label: 'ADVANCED ERA' },
  6: { ...fallbackTheme, background: '#D7DCEF', accent: '#675A9A', accentSoft: '#E2DEF2', frame: '#9183B8', motif: 'digital', label: 'ADVANCED ERA' },
  5: { ...fallbackTheme, background: '#DDD8EC', accent: '#71549A', accentSoft: '#E7DEF3', frame: '#9A78B5', motif: 'digital', label: 'ADVANCED ERA' },
  4: { ...fallbackTheme, background: '#E1D8ED', accent: '#7A4D95', accentSoft: '#EBDCF3', frame: '#A16BB8', motif: 'space', label: 'SPACE ERA' },
  3: { ...fallbackTheme, background: '#DED5E8', accent: '#694DA4', accentSoft: '#E5DEF5', frame: '#8D73BA', motif: 'space', label: 'SPACE ERA' },
  2: { ...fallbackTheme, background: '#D9D2EA', accent: '#5A55A3', accentSoft: '#E2DFF5', frame: '#7D78B8', motif: 'space', label: 'SPACE ERA' },
  1: { ...fallbackTheme, background: '#D9D9E8', surface: '#FBFAFF', accent: '#8B4C61', accentSoft: '#F0DEE5', frame: '#C06C7D', motif: 'mars', label: 'MARS ERA' },
};

export function getLevelTheme(level: number | null | undefined): LevelTheme {
  if (typeof level !== 'number' || !Number.isInteger(level)) return fallbackTheme;
  return levelThemes[level] ?? fallbackTheme;
}
