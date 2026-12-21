/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Respaldo inicial del feed de Substack para el prerender y carga inmediata.
 * En el navegador se actualiza automáticamente consultando /api/substack.
 */
import type { SubstackFeedPayload } from '../lib/substack-rss';
import { SUBSTACK_DESCRIPTION, SUBSTACK_NAME, SUBSTACK_URL } from '../lib/substack-rss';

export const SUBSTACK_FALLBACK: SubstackFeedPayload = {
  title: SUBSTACK_NAME,
  description: SUBSTACK_DESCRIPTION,
  url: SUBSTACK_URL,
  posts: [
    {
      title: 'Kitty (o la agonía de escribir)',
      url: 'https://invierno.substack.com/p/kitty-o-la-agonia-de-escribir',
      excerpt: 'Documentando mi proceso de escritura del cuento',
      publishedAt: '2026-12-18T17:46:18.000Z',
      dateLabel: '18 dic 2026',
      imageUrl:
        'https://substackcdn.com/image/fetch/$s_!FXKO!,f_auto,q_auto:good,fl_progressive:steep/https%3A%2F%2Fsubstack-post-media.s3.amazonaws.com%2Fpublic%2Fimages%2F6e1dd114-5317-4171-808f-ac8a6e1e40ad_1080x1080.png',
    },
    {
      title: 'Boiling Point (comenzar)',
      url: 'https://invierno.substack.com/p/boiling-point-comenzar',
      excerpt: 'Nunca es fácil parar y comenzar nuevamente.',
      publishedAt: '2026-12-09T17:58:01.000Z',
      dateLabel: '09 dic 2026',
      imageUrl:
        'https://substackcdn.com/image/fetch/$s_!ctpE!,f_auto,q_auto:good,fl_progressive:steep/https%3A%2F%2Fsubstack-post-media.s3.amazonaws.com%2Fpublic%2Fimages%2Fba3db8e5-5432-43d1-b82c-5a7720fe99ff_1080x1080.png',
    },
  ],
};
