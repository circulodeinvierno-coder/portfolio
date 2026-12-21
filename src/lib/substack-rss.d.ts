export const SUBSTACK_URL: string;
export const SUBSTACK_FEED_URL: string;
export const SUBSTACK_NAME: string;
export const SUBSTACK_DESCRIPTION: string;

export interface SubstackPost {
  title: string;
  url: string;
  excerpt: string;
  publishedAt: string;
  dateLabel: string;
  imageUrl?: string;
}

export interface SubstackFeedPayload {
  title: string;
  description: string;
  url: string;
  posts: SubstackPost[];
}

export function decodeHtmlEntities(input: string): string;
export function formatSubstackDate(pubDate: string): string;
export function parseSubstackRss(xml: string, limit?: number): SubstackFeedPayload;
export function fetchSubstackFeed(limit?: number): Promise<SubstackFeedPayload>;
