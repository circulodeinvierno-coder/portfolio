/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Vercel Serverless Function: GET /api/substack
 * Lee el RSS oficial de invierno.substack.com, filtra entradas vacías
 * y devuelve JSON cacheado en CDN (30 min) para el portafolio.
 */
import { fetchSubstackFeed } from '../src/lib/substack-rss.js';

interface ApiRequest {
  method?: string;
}

interface ApiResponse {
  status(code: number): ApiResponse;
  setHeader(name: string, value: string): void;
  json(body: unknown): void;
  end(): void;
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method && req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    res.status(405).end();
    return;
  }

  try {
    const payload = await fetchSubstackFeed(4);
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'public, s-maxage=1800, stale-while-revalidate=86400');
    res.status(200).json(payload);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Error al consultar Substack';
    res.setHeader('Cache-Control', 'no-store');
    res.status(502).json({ error: message });
  }
}
