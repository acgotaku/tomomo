import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import type { Plugin, Rolldown } from 'vite';

interface ServerEntry {
  renderPages: (template: string, getScripts: (view: string) => Array<string>) => Promise<Array<{ file: string; html: string }>>;
  renderSitemap: () => string;
}

/**
 * Writes a static HTML file for every page after the client build.
 * @param serverEntry the output of `vite build --ssr`, which has to run first
 */
export function prerender(serverEntry: string): Plugin {
  return {
    name: 'tomomo:prerender',
    apply: (_, { command, isSsrBuild }) => command === 'build' && !isSsrBuild,
    // runs before closeBundle, where the service worker collects the files
    async writeBundle({ dir }, bundle) {
      const { renderPages, renderSitemap }: ServerEntry = await import(pathToFileURL(serverEntry).href);
      const outDir = dir!;
      const write = async (file: string, content: string) => {
        const path = join(outDir, file);
        await mkdir(dirname(path), { recursive: true });
        await writeFile(path, content);
      };

      const chunks = Object.values(bundle).filter((output): output is Rolldown.OutputChunk => output.type === 'chunk');
      const entry = chunks.find(chunk => chunk.isEntry)!;
      const getScripts = (view: string) => {
        const chunk = chunks.find(({ facadeModuleId }) => facadeModuleId?.endsWith(`/src/views/${view}/index.ts`));
        if (!chunk) {
          throw new Error(`No chunk found for the view ${view}`);
        }
        return [chunk.fileName, ...chunk.imports].filter(file => file !== entry.fileName && !entry.imports.includes(file));
      };

      const template = await readFile(join(outDir, 'index.html'), 'utf8');
      const pages = await renderPages(template, getScripts);
      await Promise.all(pages.map(({ file, html }) => write(file, html)));
      await write('sitemap.xml', renderSitemap());
      this.info(`prerendered ${pages.length} pages`);
    }
  };
}
