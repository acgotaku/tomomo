import { useEffect, useMemo, useState } from 'react';
import { renderArticle, type Article, type ArticleOptions } from '@/utils/article';

const RENDER_DELAY = 300;

interface Result {
  article: Article | null;
  images: Array<string>;
}

/**
 * Renders the article shortly after the last change.
 * The previous images are returned as outdated in the meantime.
 */
export function useArticleImages(title: string, content: string, options: ArticleOptions, onError: () => void) {
  const [result, setResult] = useState<Result>({ article: null, images: [] });
  const article = useMemo(() => ({ title, content, options }), [title, content, options]);

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const blobs = await renderArticle(article, article.options);
        // the article was edited while rendering
        if (!cancelled) {
          setResult({ article, images: blobs.map(URL.createObjectURL) });
        }
      } catch {
        if (!cancelled) {
          onError();
        }
      }
    }, RENDER_DELAY);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [article, onError]);

  const { images } = result;
  useEffect(() => () => images.forEach(URL.revokeObjectURL), [images]);

  return { images, outdated: result.article !== article };
}
