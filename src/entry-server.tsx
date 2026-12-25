import { StrictMode } from 'react';
import { prerender } from 'react-dom/static';
import { StaticRouter } from 'react-router';
import App from '@/App';
import {
  DEFAULT_LANGUAGE,
  getLanguage,
  languages,
  localizePath,
  STORAGE_KEY
} from '@/i18n';
import { getPageMeta, pages } from '@/seo';

const NOT_FOUND_PATH = '/404';

export interface PrerenderedPage {
  /** File name in the output directory. */
  file: string;
  html: string;
}

interface Route {
  path: string;
  file: string;
  view: string;
}

function getRoutes(): Array<Route> {
  const routes = pages.flatMap(({ path, view }) =>
    languages.map(({ code }) => {
      const localized = localizePath(path, code);
      // GitHub Pages serves /calendar from calendar.html
      const file = localized.endsWith('/')
        ? `${localized}index.html`
        : `${localized}.html`;
      return { path: localized, file: file.slice(1), view };
    })
  );
  return [
    ...routes,
    { path: NOT_FOUND_PATH, file: '404.html', view: 'NotFound' }
  ];
}

function escapeHTML(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;');
}

// Sends returning visitors to the language they chose, before anything is
// shown. The default language is the only one without a prefix.
function createRedirectScript(): string {
  const prefixes = Object.fromEntries(
    languages.flatMap(({ code, prefix }) => (prefix ? [[code, prefix]] : []))
  );
  return `<script>try{var p=${JSON.stringify(prefixes)}[localStorage.getItem('${STORAGE_KEY}')];if(p)location.replace(p+location.pathname+location.search+location.hash)}catch(e){}</script>`;
}

function renderHead(path: string): string {
  const { title, description, url, alternates } = getPageMeta(path);
  const tags = [`<title>${escapeHTML(title)}</title>`];

  if (!description || !url) {
    return [...tags, '<meta name="robots" content="noindex" />'].join('\n    ');
  }

  const image = new URL('/img/icons/android-chrome-512x512.png', url).href;
  tags.push(
    `<meta name="description" content="${escapeHTML(description)}" />`,
    `<link rel="canonical" href="${url}" />`,
    ...alternates.map(
      alternate =>
        `<link rel="alternate" hreflang="${alternate.language}" href="${alternate.url}" />`
    ),
    '<meta property="og:type" content="website" />',
    '<meta property="og:site_name" content="Tomomo" />',
    `<meta property="og:title" content="${escapeHTML(title)}" />`,
    `<meta property="og:description" content="${escapeHTML(description)}" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:image" content="${image}" />`,
    '<meta name="twitter:card" content="summary" />'
  );
  if (getLanguage(path) === DEFAULT_LANGUAGE) {
    tags.unshift(createRedirectScript());
  }
  return tags.join('\n    ');
}

async function renderApp(path: string): Promise<string> {
  const { prelude } = await prerender(
    <StrictMode>
      <StaticRouter location={path}>
        <App />
      </StaticRouter>
    </StrictMode>,
    {
      // keep the content in place instead of moving it with inline scripts
      progressiveChunkSize: Infinity,
      onError(error) {
        throw error;
      }
    }
  );
  return new Response(prelude).text();
}

function replaceOnce(html: string, search: string, replacement: string) {
  if (html.split(search).length !== 2) {
    throw new Error(`Expected exactly one ${search} in index.html`);
  }
  return html.replace(search, () => replacement);
}

/**
 * Renders every page in every language.
 * @param template the built index.html
 * @param getScripts returns the scripts a view needs, to be preloaded
 */
export async function renderPages(
  template: string,
  getScripts: (view: string) => Array<string>
): Promise<Array<PrerenderedPage>> {
  const result: Array<PrerenderedPage> = [];

  for (const { path, file, view } of getRoutes()) {
    const app = await renderApp(path);
    // React puts the preloads of the images first, they belong to the head
    const preloads = app.match(/^(?:<link [^>]*>)*/)![0];
    const scripts = getScripts(view).map(
      script => `<link rel="modulepreload" crossorigin href="/${script}">`
    );

    let html = replaceOnce(
      template,
      '<html lang="en">',
      `<html lang="${getLanguage(path)}">`
    );
    html = replaceOnce(html, '<title>Tomomo</title>', renderHead(path));
    html = replaceOnce(
      html,
      '</head>',
      `${preloads}${scripts.join('')}</head>`
    );
    html = replaceOnce(
      html,
      '<div id="root"></div>',
      `<div id="root" data-path="${path}">${app.slice(preloads.length)}</div>`
    );
    result.push({ file, html });
  }
  return result;
}

export function renderSitemap(): string {
  const urls = pages.flatMap(({ path }) =>
    languages.map(({ code }) => {
      const { url, alternates } = getPageMeta(localizePath(path, code));
      const links = alternates.map(
        alternate =>
          `    <xhtml:link rel="alternate" hreflang="${alternate.language}" href="${alternate.url}"/>`
      );
      return ['  <url>', `    <loc>${url}</loc>`, ...links, '  </url>'].join(
        '\n'
      );
    })
  );
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    ...urls,
    '</urlset>',
    ''
  ].join('\n');
}
