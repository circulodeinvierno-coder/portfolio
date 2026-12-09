/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Bloque editorial de Substack: muestra un preview de las últimas publicaciones
 * alimentado desde el RSS oficial vía /api/substack (con respaldo SSR/estático).
 */
import React, { useEffect, useState } from 'react';
import { SUBSTACK_FALLBACK } from '../data/substack';
import type { SubstackFeedPayload } from '../lib/substack-rss';

interface SubstackSectionProps {
  variant?: 'home' | 'experiments';
}

let cachedFeed: SubstackFeedPayload | null = null;

function isValidPayload(data: unknown): data is SubstackFeedPayload {
  if (!data || typeof data !== 'object') return false;
  const candidate = data as Partial<SubstackFeedPayload>;
  return Array.isArray(candidate.posts) && candidate.posts.length > 0 && typeof candidate.url === 'string';
}

export const SubstackSection: React.FC<SubstackSectionProps> = ({ variant = 'home' }) => {
  const [feed, setFeed] = useState<SubstackFeedPayload>(() => cachedFeed ?? SUBSTACK_FALLBACK);

  useEffect(() => {
    if (cachedFeed) return;

    let cancelled = false;
    const controller = new AbortController();

    fetch('/api/substack', { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(`HTTP ${res.status}`))))
      .then((data: unknown) => {
        if (!cancelled && isValidPayload(data)) {
          cachedFeed = data;
          setFeed(data);
        }
      })
      .catch(() => {
        // Mantiene el respaldo estático si no hay conexión o en vista offline.
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, []);

  const [latestPost, ...olderPosts] = feed.posts;
  if (!latestPost) return null;

  const sectionSpacing =
    variant === 'home'
      ? 'mt-14 md:mt-20 pt-8 border-t border-[#E5E5E5] relative z-10'
      : 'mt-12 pt-10 border-t border-[#E5E5E5] relative z-10';

  const latestMeta = latestPost.dateLabel
    ? `${olderPosts.length > 0 ? 'ÚLTIMA PUBLICACIÓN' : 'PUBLICACIÓN'} · ${latestPost.dateLabel.toUpperCase()}`
    : 'SUBSTACK';

  return (
    <section aria-label="Publicaciones recientes en Substack" className={sectionSpacing}>
      {/* Cabecera de sección */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6 md:mb-8">
        <div>
          <span className="text-xs font-mono-meta text-accent uppercase tracking-widest block mb-1">
            CUADERNO / SUBSTACK
          </span>
          <h2 className="text-2xl md:text-[30px] font-normal tracking-tight text-[#0D0D0D]">
            {feed.title}
          </h2>
          {feed.description && (
            <p className="font-editorial-bio text-[15px] text-[#444748] mt-1.5 max-w-xl">
              {feed.description}
            </p>
          )}
        </div>

        <a
          href={feed.url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-xs font-mono-meta uppercase tracking-wider text-accent border-b border-accent pb-0.5 hover:opacity-65 transition-opacity duration-300 w-fit shrink-0"
        >
          invierno.substack.com
          <span aria-hidden="true">↗</span>
        </a>
      </div>

      {/* Publicación más reciente */}
      <a
        href={latestPost.url}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Leer «${latestPost.title}» en Substack (abre en nueva pestaña)`}
        className="group block border border-[#E5E5E5] bg-white hover:border-[#0D0D0D] transition-colors duration-500 focus:outline-none focus-visible:ring-1 focus-visible:ring-[#0D0D0D]"
      >
        <article className="grid grid-cols-1 md:grid-cols-12 items-stretch">
          {latestPost.imageUrl && (
            <div className="md:col-span-4 bg-[#F4F4F2] border-b md:border-b-0 md:border-r border-[#E5E5E5] overflow-hidden aspect-[4/3] md:aspect-square relative">
              <img
                src={latestPost.imageUrl}
                alt={`Imagen de «${latestPost.title}» en Substack`}
                loading="lazy"
                className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
              />
              <span className="pointer-events-none absolute inset-0 bg-black/0 group-hover:bg-black/[0.04] transition-colors duration-500" />
            </div>
          )}

          <div
            className={`${
              latestPost.imageUrl ? 'md:col-span-8' : 'md:col-span-12'
            } p-6 md:p-8 flex flex-col justify-between gap-6`}
          >
            <div>
              <span className="block text-[10px] font-mono-meta uppercase tracking-[0.18em] text-[#737373]">
                {latestMeta}
              </span>
              <h3 className="font-editorial-title text-2xl sm:text-3xl md:text-4xl text-[#0D0D0D] leading-[1.08] mt-2.5 group-hover:text-accent transition-colors duration-300">
                {latestPost.title}
              </h3>
              {latestPost.excerpt && (
                <p className="font-editorial-bio text-[15px] md:text-[16px] text-[#2C2C2C] leading-[1.72] mt-4 max-w-2xl">
                  {latestPost.excerpt}
                </p>
              )}
            </div>

            <span className="inline-flex items-center gap-2 text-xs font-mono-meta uppercase tracking-wider text-accent border-b border-accent pb-0.5 w-fit group-hover:opacity-70 transition-opacity duration-300">
              Leer en Substack
              <span aria-hidden="true">↗</span>
            </span>
          </div>
        </article>
      </a>

      {/* Publicaciones anteriores (aparecen automáticamente al haber 2+ entradas en el RSS) */}
      {olderPosts.length > 0 && (
        <div className="mt-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {olderPosts.map((post) => (
            <a
              key={post.url}
              href={post.url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Leer «${post.title}» en Substack (abre en nueva pestaña)`}
              className="group border border-[#E5E5E5] bg-white hover:border-[#0D0D0D] p-5 flex flex-col justify-between gap-4 transition-colors duration-500 focus:outline-none focus-visible:ring-1 focus-visible:ring-[#0D0D0D]"
            >
              <div>
                {post.dateLabel && (
                  <span className="block text-[10px] font-mono-meta uppercase tracking-wider text-[#737373]">
                    {post.dateLabel}
                  </span>
                )}
                <h3 className="font-editorial-title text-xl md:text-2xl text-[#0D0D0D] leading-snug mt-1.5 group-hover:text-accent transition-colors duration-300">
                  {post.title}
                </h3>
                {post.excerpt && (
                  <p className="font-editorial-bio text-sm text-[#444748] leading-relaxed mt-2 line-clamp-2">
                    {post.excerpt}
                  </p>
                )}
              </div>

              <span className="inline-flex items-center gap-1.5 text-[11px] font-mono-meta uppercase tracking-wider text-accent w-fit group-hover:opacity-70 transition-opacity duration-300">
                Leer
                <span aria-hidden="true">↗</span>
              </span>
            </a>
          ))}
        </div>
      )}
    </section>
  );
};
