/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Utilidades para consultar y parsear el feed RSS de Substack.
 * Escrito en JavaScript ESM para que lo puedan importar sin compilación
 * tanto la función serverless de Vercel (/api/substack) como el servidor
 * de desarrollo de Vite. Los tipos están en substack-rss.d.ts.
 */

export const SUBSTACK_URL = 'https://invierno.substack.com';
export const SUBSTACK_FEED_URL = 'https://invierno.substack.com/feed';
export const SUBSTACK_NAME = 'Invierno’s Newsletter';
export const SUBSTACK_DESCRIPTION = 'Una suerte de experimento de campo en la vida real.';

const SPANISH_MONTHS = [
  'ene',
  'feb',
  'mar',
  'abr',
  'may',
  'jun',
  'jul',
  'ago',
  'sep',
  'oct',
  'nov',
  'dic',
];

const NAMED_ENTITIES = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  ndash: '–',
  mdash: '—',
  hellip: '…',
  lsquo: '‘',
  rsquo: '’',
  ldquo: '“',
  rdquo: '”',
  laquo: '«',
  raquo: '»',
  aacute: 'á',
  eacute: 'é',
  iacute: 'í',
  oacute: 'ó',
  uacute: 'ú',
  ntilde: 'ñ',
  Aacute: 'Á',
  Eacute: 'É',
  Iacute: 'Í',
  Oacute: 'Ó',
  Uacute: 'Ú',
  Ntilde: 'Ñ',
  uuml: 'ü',
  Uuml: 'Ü',
  iexcl: '¡',
  iquest: '¿',
};

export function decodeHtmlEntities(input) {
  return input
    .replace(/&#(\d+);/g, (_, dec) => {
      const code = Number(dec);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    })
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => {
      const code = parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    })
    .replace(/&([a-zA-Z]+);/g, (full, name) => NAMED_ENTITIES[name] ?? full);
}

function stripCdata(value) {
  return value.replace(/^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/i, '$1').trim();
}

function cleanText(raw) {
  const withoutCdata = stripCdata(raw);
  const withoutTags = withoutCdata.replace(/<[^>]+>/g, ' ');
  return decodeHtmlEntities(withoutTags).replace(/\s+/g, ' ').trim();
}

function extractTag(block, tagName) {
  const escaped = tagName.replace(':', '\\:');
  const match = new RegExp(`<${escaped}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${escaped}>`, 'i').exec(block);
  return match ? match[1] : '';
}

function extractAttr(tag, attrName) {
  const match = new RegExp(`${attrName}=["']([^"']+)["']`, 'i').exec(tag);
  return match ? decodeHtmlEntities(match[1]).trim() : undefined;
}

function sanitizeHttpUrl(url) {
  if (!url) return undefined;
  const trimmed = url.trim();
  return /^https?:\/\//i.test(trimmed) ? trimmed : undefined;
}

/** Formato determinista en UTC para evitar diferencias entre SSR y navegador. */
export function formatSubstackDate(pubDate) {
  const date = new Date(pubDate);
  if (Number.isNaN(date.getTime())) return '';
  const day = String(date.getUTCDate()).padStart(2, '0');
  const month = SPANISH_MONTHS[date.getUTCMonth()] ?? '';
  const year = date.getUTCFullYear();
  return `${day} ${month} ${year}`;
}

function extractExcerpt(itemBlock) {
  const rawDescription = cleanText(extractTag(itemBlock, 'description'));
  if (rawDescription.length > 0) {
    return rawDescription;
  }

  const encoded = stripCdata(extractTag(itemBlock, 'content:encoded'));
  // Quita el botón "Subscribe now" que Substack inserta al inicio del HTML.
  const withoutSubscribeBtn = encoded.replace(
    /<p[^>]*data-component-name=["']ButtonCreateButton["'][^>]*>[\s\S]*?<\/p>/gi,
    '',
  );
  const plain = cleanText(withoutSubscribeBtn);
  if (plain.length <= 180) return plain;
  return `${plain.slice(0, 177).trimEnd()}…`;
}

function extractImageUrl(itemBlock) {
  const enclosureMatch = /<enclosure\b[^>]*>/i.exec(itemBlock);
  if (enclosureMatch) {
    const url = sanitizeHttpUrl(extractAttr(enclosureMatch[0], 'url'));
    if (url) return url;
  }

  const encoded = stripCdata(extractTag(itemBlock, 'content:encoded'));
  const imgMatch = /<img\b[^>]*>/i.exec(encoded);
  if (imgMatch) {
    return sanitizeHttpUrl(extractAttr(imgMatch[0], 'src'));
  }

  return undefined;
}

function isPlaceholderPost(title, url) {
  const normalizedTitle = title.trim().toLowerCase();
  const normalizedUrl = url.trim().toLowerCase();
  return normalizedTitle === 'coming soon' || normalizedUrl.endsWith('/p/coming-soon');
}

export function parseSubstackRss(xml, limit = 4) {
  const channelHeader = xml.split(/<item\b/i)[0] ?? xml;
  const channelTitle = cleanText(extractTag(channelHeader, 'title')) || SUBSTACK_NAME;
  const channelDescription =
    cleanText(extractTag(channelHeader, 'description')) || SUBSTACK_DESCRIPTION;

  const itemMatches = xml.match(/<item\b[\s\S]*?<\/item>/gi) ?? [];
  const posts = [];

  for (const itemBlock of itemMatches) {
    const title = cleanText(extractTag(itemBlock, 'title'));
    const url = sanitizeHttpUrl(cleanText(extractTag(itemBlock, 'link')));
    if (!title || !url || isPlaceholderPost(title, url)) continue;

    const pubDate = cleanText(extractTag(itemBlock, 'pubDate'));
    const parsedDate = new Date(pubDate);
    const publishedAt = Number.isNaN(parsedDate.getTime()) ? '' : parsedDate.toISOString();

    posts.push({
      title,
      url,
      excerpt: extractExcerpt(itemBlock),
      publishedAt,
      dateLabel: formatSubstackDate(pubDate),
      imageUrl: extractImageUrl(itemBlock),
    });

    if (posts.length >= limit) break;
  }

  return {
    title: channelTitle,
    description: channelDescription,
    url: SUBSTACK_URL,
    posts,
  };
}

export async function fetchSubstackFeed(limit = 4) {
  const response = await fetch(SUBSTACK_FEED_URL, {
    headers: {
      Accept: 'application/rss+xml, application/xml, text/xml',
      'User-Agent': 'CirculoInvierno-Portfolio/1.0',
    },
  });

  if (!response.ok) {
    throw new Error(`Substack RSS respondió ${response.status}`);
  }

  const xml = await response.text();
  return parseSubstackRss(xml, limit);
}
