/**
 * Typesets a plain text article into fixed size pages and draws them on canvas.
 */

interface Line {
  units: Array<string>;
  width: number;
  // the last line of a paragraph keeps its natural width
  justify: boolean;
}

interface PositionedLine extends Line {
  // vertical center of the line
  y: number;
}

interface TitleBlock {
  lines: Array<PositionedLine>;
  fontSize: number;
  top: number;
  width: number;
  height: number;
}

interface MetaBlock {
  text: string;
  y: number;
}

export interface ArticlePage {
  title?: TitleBlock;
  meta?: MetaBlock;
  lines: Array<PositionedLine>;
}

export interface Article {
  title: string;
  content: string;
}

type Measure = (text: string) => number;

export const PAGE_WIDTH = 1080;

const COLOR = {
  background: '#fdfbfc',
  accent: '#fde9e8',
  titleBar: '#a81818',
  title: '#240400',
  meta: '#654d45',
  body: '#1f1f1f'
};

const FONT_FAMILY =
  '"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans CJK SC", "Noto Sans SC", sans-serif';

const PADDING_X = 73;
const PADDING_BOTTOM = 73;
const CONTENT_WIDTH = PAGE_WIDTH - PADDING_X * 2;
const TOP_BAR_HEIGHT = 45;
const NEXT_PAGE_TOP = 118;
// the first page starts lower, in proportion to the page height
const FIRST_PAGE_TOP_RATIO = 0.165;

const TITLE = {
  maxFontSize: 124,
  minFontSize: 88,
  lineHeight: 1.36,
  barWidth: 7,
  paddingX: 26,
  // the box hangs slightly out of the text column
  offsetX: 8,
  marginBottom: 74
};

const META = {
  fontSize: 36,
  height: 50,
  barWidth: 7,
  textOffset: 24,
  marginBottom: 46
};

const BODY = {
  fontSize: 42,
  lineHeight: 73,
  paragraphGap: 30
};

const READING_SPEED = 350; // characters per minute

// Combining marks, variation selectors, keycap, emoji modifiers and tags
const EXTEND =
  '(?:[\\u0300-\\u036f]|[\\ufe0e\\ufe0f]|\\u20e3|[\\u{1f3fb}-\\u{1f3ff}]|[\\u{e0020}-\\u{e007f}])';
const GRAPHEME = `(?:[\\u{1f1e6}-\\u{1f1ff}]{2}|[^]${EXTEND}*(?:\\u200d[^]${EXTEND}*)*)`;
// Latin, Greek and Cyrillic words (with adjacent ASCII punctuation) stay whole
const WORD = `[\\u0021-\\u024f\\u0370-\\u052f]+${EXTEND}*`;

const graphemeRegex = new RegExp(GRAPHEME, 'gu');
const unitRegex = new RegExp(`${WORD}|${GRAPHEME}`, 'gu');

// Characters not allowed at the start / end of a line
const NO_LINE_START =
  '，。、；：？！”’）》〉」』】〕〗｝］…—～·％‰℃,.!?;:)]}%·、ー々';
const NO_LINE_END = '“‘（《〈「『【〔〖｛［([{￥$#';

function split(text: string, regex: RegExp): Array<string> {
  return text.match(regex) || [];
}

function isSpace(unit: string): boolean {
  return /^\s$/.test(unit);
}

function canBreakBetween(prev: string, next: string): boolean {
  return (
    !NO_LINE_START.includes(next[0]) &&
    !NO_LINE_END.includes(prev[prev.length - 1])
  );
}

function sum(units: Array<string>, measure: Measure): number {
  return units.reduce((total, unit) => total + measure(unit), 0);
}

function createLine(
  units: Array<string>,
  measure: Measure,
  justify: boolean
): Line {
  const content = units.slice();
  while (content.length && isSpace(content[content.length - 1])) {
    content.pop();
  }
  return { units: content, width: sum(content, measure), justify };
}

function breakLines(
  text: string,
  maxWidth: number,
  measure: Measure
): Array<Line> {
  // a word wider than a whole line has to be broken
  const units = split(text, unitRegex).reduce<Array<string>>(
    (result, unit) =>
      result.concat(
        measure(unit) > maxWidth ? split(unit, graphemeRegex) : unit
      ),
    []
  );

  const lines: Array<Line> = [];
  let current: Array<string> = [];
  let width = 0;

  units.forEach(unit => {
    if (isSpace(unit) && !current.length) {
      return;
    }

    const unitWidth = measure(unit);
    // spaces may hang over the edge, they are trimmed from the line end
    if (current.length && !isSpace(unit) && width + unitWidth > maxWidth) {
      let index = current.length;
      let next = unit;
      while (index > 0 && !canBreakBetween(current[index - 1], next)) {
        index--;
        next = current[index];
      }
      // no legal position in this line, break right here
      if (index === 0) {
        index = current.length;
      }
      lines.push(createLine(current.slice(0, index), measure, true));
      current = current.slice(index);
      width = sum(current, measure);
    }
    current.push(unit);
    width += unitWidth;
  });

  if (current.length) {
    lines.push(createLine(current, measure, false));
  }
  return lines;
}

function font(size: number, weight: number): string {
  return `${weight} ${size}px ${FONT_FAMILY}`;
}

function createMeasure(ctx: CanvasRenderingContext2D, value: string): Measure {
  const cache = new Map<string, number>();
  return text => {
    let width = cache.get(text);
    if (width === undefined) {
      ctx.font = value;
      width = ctx.measureText(text).width;
      cache.set(text, width);
    }
    return width;
  };
}

const titleFont = (size: number) => font(size, 600);
const metaFont = font(META.fontSize, 500);
const bodyFont = font(BODY.fontSize, 400);

function layoutTitle(
  ctx: CanvasRenderingContext2D,
  title: string,
  top: number
): TitleBlock {
  const extraWidth = (TITLE.barWidth + TITLE.paddingX) * 2;
  const maxWidth = CONTENT_WIDTH + TITLE.offsetX * 2 - extraWidth;

  // shrink a long title to fit one line, wrap it when it gets too small
  const fullWidth = createMeasure(ctx, titleFont(TITLE.maxFontSize))(title);
  const fontSize = Math.max(
    TITLE.minFontSize,
    Math.min(
      TITLE.maxFontSize,
      Math.floor((TITLE.maxFontSize * maxWidth) / fullWidth)
    )
  );
  const lineHeight = Math.round(fontSize * TITLE.lineHeight);
  const lines = breakLines(
    title,
    maxWidth,
    createMeasure(ctx, titleFont(fontSize))
  ).map((line, index) => ({
    ...line,
    justify: false,
    y: top + lineHeight * (index + 0.5)
  }));

  return {
    lines,
    fontSize,
    top,
    width: Math.max(...lines.map(line => line.width)) + extraWidth,
    height: lineHeight * lines.length
  };
}

export function countCharacters(content: string): number {
  return split(content, unitRegex).filter(unit => !isSpace(unit)).length;
}

export function layoutArticle(
  ctx: CanvasRenderingContext2D,
  article: Article,
  pageHeight: number
): Array<ArticlePage> {
  const title = article.title.trim();
  const paragraphs = article.content
    .split(/\r\n|\r|\n/)
    .map(paragraph => paragraph.trim())
    .filter(paragraph => paragraph);

  if (!title && !paragraphs.length) {
    return [];
  }

  let page: ArticlePage = { lines: [] };
  const pages = [page];
  let y = Math.round(pageHeight * FIRST_PAGE_TOP_RATIO);

  if (title) {
    page.title = layoutTitle(ctx, title, y);
    y += page.title.height + TITLE.marginBottom - META.height / 2;
  }

  if (paragraphs.length) {
    const count = countCharacters(article.content);
    const minutes = Math.ceil(count / READING_SPEED);
    page.meta = {
      text: `全文${count}字 | 阅读需${minutes}分钟`,
      y: y + META.height / 2
    };
    y += META.height + META.marginBottom;
  }

  const measure = createMeasure(ctx, bodyFont);
  paragraphs.forEach(paragraph => {
    breakLines(paragraph, CONTENT_WIDTH, measure).forEach(line => {
      if (y + BODY.lineHeight > pageHeight - PADDING_BOTTOM) {
        page = { lines: [] };
        pages.push(page);
        y = NEXT_PAGE_TOP;
      }
      page.lines.push({ ...line, y: y + BODY.lineHeight / 2 });
      y += BODY.lineHeight;
    });
    y += BODY.paragraphGap;
  });

  return pages;
}

function drawLine(
  ctx: CanvasRenderingContext2D,
  line: PositionedLine,
  left: number,
  fontSize: number
): void {
  let gap = 0;
  if (line.justify && line.units.length > 1) {
    gap = (CONTENT_WIDTH - line.width) / (line.units.length - 1);
    // a line with only a few units would be torn apart
    if (gap > fontSize / 2) {
      gap = 0;
    }
  }

  let x = left;
  line.units.forEach(unit => {
    ctx.fillText(unit, x, line.y);
    x += ctx.measureText(unit).width + gap;
  });
}

export function drawPage(
  ctx: CanvasRenderingContext2D,
  page: ArticlePage,
  pageHeight: number
): void {
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';

  ctx.fillStyle = COLOR.background;
  ctx.fillRect(0, 0, PAGE_WIDTH, pageHeight);
  ctx.fillStyle = COLOR.accent;
  ctx.fillRect(0, 0, PAGE_WIDTH, TOP_BAR_HEIGHT);

  const { title, meta } = page;
  if (title) {
    const left = PADDING_X - TITLE.offsetX;
    ctx.fillStyle = COLOR.accent;
    ctx.fillRect(left, title.top, title.width, title.height);
    ctx.fillStyle = COLOR.titleBar;
    ctx.fillRect(left, title.top, TITLE.barWidth, title.height);
    ctx.fillRect(
      left + title.width - TITLE.barWidth,
      title.top,
      TITLE.barWidth,
      title.height
    );

    ctx.fillStyle = COLOR.title;
    ctx.font = titleFont(title.fontSize);
    title.lines.forEach(line =>
      drawLine(
        ctx,
        line,
        left + TITLE.barWidth + TITLE.paddingX,
        title.fontSize
      )
    );
  }

  if (meta) {
    ctx.fillStyle = COLOR.meta;
    ctx.fillRect(
      PADDING_X,
      meta.y - META.height / 2,
      META.barWidth,
      META.height
    );
    ctx.font = metaFont;
    ctx.fillText(meta.text, PADDING_X + META.textOffset, meta.y);
  }

  ctx.fillStyle = COLOR.body;
  ctx.font = bodyFont;
  page.lines.forEach(line => drawLine(ctx, line, PADDING_X, BODY.fontSize));
}

function toBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(blob => {
      if (blob) {
        resolve(blob);
      } else {
        reject(new Error('Failed to export canvas'));
      }
    }, 'image/png');
  });
}

export async function renderArticle(
  article: Article,
  pageHeight: number
): Promise<Array<Blob>> {
  // one canvas is reused, mobile browsers limit the total canvas memory
  const canvas = document.createElement('canvas');
  canvas.width = PAGE_WIDTH;
  canvas.height = pageHeight;
  const ctx = canvas.getContext('2d') as CanvasRenderingContext2D;

  const blobs: Array<Blob> = [];
  for (const page of layoutArticle(ctx, article, pageHeight)) {
    drawPage(ctx, page, pageHeight);
    blobs.push(await toBlob(canvas));
  }
  return blobs;
}
