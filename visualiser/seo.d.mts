export const TITLE: string;
export function describe(model: { families?: { title?: string }[]; people?: unknown[] } | null): string;
export function normaliseSiteUrl(url: string | null | undefined): string | null;
export function headTags(o: { siteUrl: string | null; description: string }): string;
export function iconTags(o: { siteUrl: string | null; svg: string }): string;
export function robotsTxt(siteUrl: string): string;
export function sitemapXml(siteUrl: string, lastmod: string): string;
