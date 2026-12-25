export interface ArticleTheme {
  background: string;
  // top bar and title box
  accent: string;
  titleBar: string;
  title: string;
  meta: string;
  body: string;
}

export const articleThemes = {
  pink: {
    background: '#fdfbfc',
    accent: '#fde9e8',
    titleBar: '#a81818',
    title: '#240400',
    meta: '#654d45',
    body: '#1f1f1f'
  },
  beige: {
    background: '#faf5e9',
    accent: '#f1e4c6',
    titleBar: '#b07a1e',
    title: '#2b1c00',
    meta: '#6b5836',
    body: '#1f1f1f'
  },
  green: {
    background: '#f1f7ef',
    accent: '#d9ead3',
    titleBar: '#3d7a3a',
    title: '#0c2209',
    meta: '#4b5f47',
    body: '#1f1f1f'
  },
  blue: {
    background: '#f1f6fb',
    accent: '#d6e5f5',
    titleBar: '#1f5f9e',
    title: '#04182b',
    meta: '#455a6e',
    body: '#1f1f1f'
  },
  purple: {
    background: '#f7f3fb',
    accent: '#e6dbf3',
    titleBar: '#6d3fa0',
    title: '#1c0930',
    meta: '#5a4c6b',
    body: '#1f1f1f'
  },
  dark: {
    background: '#1f1f23',
    accent: '#34343c',
    titleBar: '#e0605b',
    title: '#f7f4f3',
    meta: '#b9b0ad',
    body: '#e6e6e6'
  }
} satisfies Record<string, ArticleTheme>;

export type ArticleThemeName = keyof typeof articleThemes;

const DARK_TEXT = '#111111';
const LIGHT_TEXT = '#ffffff';

function toRGB(color: string): Array<number> {
  return [1, 3, 5].map(start => parseInt(color.substr(start, 2), 16));
}

function mix(from: string, to: string, ratio: number): string {
  const target = toRGB(to);
  return toRGB(from).reduce((result, value, index) => {
    const mixed = Math.round(value + (target[index] - value) * ratio);
    return result + mixed.toString(16).padStart(2, '0');
  }, '#');
}

// https://www.w3.org/TR/WCAG21/#dfn-relative-luminance
function luminance(color: string): number {
  const [r, g, b] = toRGB(color).map(value => {
    const channel = value / 255;
    return channel <= 0.03928 ? channel / 12.92 : Math.pow((channel + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (high + 0.05) / (low + 0.05);
}

/** Derives readable colors from any `#rrggbb` background. */
export function createTheme(background: string): ArticleTheme {
  // white reads better than black on vivid colors like red, so it is used as
  // long as it reaches the WCAG minimum for large text
  const isLight = contrast(background, LIGHT_TEXT) < 3;
  const text = isLight ? DARK_TEXT : LIGHT_TEXT;
  // the title is drawn on the accent, move it away from the text color when
  // the background has little contrast to spare
  const hasSpareContrast = contrast(background, text) > 8;

  return {
    background,
    accent: hasSpareContrast ? mix(background, text, 0.08) : mix(background, isLight ? LIGHT_TEXT : DARK_TEXT, 0.15),
    titleBar: mix(background, text, 0.65),
    title: text,
    meta: mix(background, text, hasSpareContrast ? 0.75 : 1),
    body: text
  };
}
