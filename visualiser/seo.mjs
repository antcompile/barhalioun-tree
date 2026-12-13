const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export const TITLE = 'Barhalioun families · عائلات برحليون';

export function describe(model) {
  const names = (model?.families ?? []).map((f) => f.title).filter(Boolean);
  const people = model?.people?.length;
  const lead = people
    ? `Family tree of the Barhalioun families, ${people.toLocaleString('en-US')} people`
    : 'Family tree of the Barhalioun families';
  const list = names.length ? `: ${names.join(', ')}` : '';
  return `${lead}${list}. Search a name, a year or a place, and browse by family, generation and country. شجرة عائلات برحليون.`;
}

export function normaliseSiteUrl(url) {
  if (!url) return null;
  const u = new URL(url);
  if (!u.pathname.endsWith('/')) u.pathname += '/';
  return u.toString();
}

export function headTags({ siteUrl, description }) {
  const lines = [`<meta name="description" content="${esc(description)}" />`];
  if (siteUrl) {
    lines.push(
      `<link rel="canonical" href="${esc(siteUrl)}" />`,
      `<meta property="og:type" content="website" />`,
      `<meta property="og:site_name" content="${esc(TITLE)}" />`,
      `<meta property="og:title" content="${esc(TITLE)}" />`,
      `<meta property="og:description" content="${esc(description)}" />`,
      `<meta property="og:url" content="${esc(siteUrl)}" />`,
      `<meta property="og:locale" content="en_US" />`,
      `<meta property="og:locale:alternate" content="ar_LB" />`,
      `<meta name="twitter:card" content="summary" />`,
      `<meta name="twitter:title" content="${esc(TITLE)}" />`,
      `<meta name="twitter:description" content="${esc(description)}" />`,
    );
  }
  return lines.join('\n    ');
}

export function iconTags({ siteUrl, svg }) {
  if (siteUrl) {
    return [
      '<link rel="icon" type="image/svg+xml" href="favicon.svg" />',
      '<link rel="apple-touch-icon" href="apple-touch-icon.png" />',
    ].join('\n    ');
  }
  return `<link rel="icon" type="image/svg+xml" href="data:image/svg+xml;base64,${Buffer.from(svg.trim()).toString('base64')}" />`;
}

export function robotsTxt(siteUrl) {
  return `User-agent: *\nAllow: /\n\nSitemap: ${new URL('sitemap.xml', siteUrl)}\n`;
}

export function sitemapXml(siteUrl, lastmod) {
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    `  <url><loc>${esc(siteUrl)}</loc><lastmod>${lastmod}</lastmod></url>`,
    '</urlset>',
    '',
  ].join('\n');
}

export const APP_PATH = 'families/';

export function appUrl(siteUrl) {
  return new URL(APP_PATH, siteUrl).toString();
}

export function privateDescription() {
  return 'Private family tree of the Barhalioun families. Open it with the email address the family has on its list. شجرة عائلات برحليون.';
}

export function redirectHtml(canonical) {
  return [
    '<!doctype html>',
    '<html lang="en">',
    '  <head>',
    '    <meta charset="utf-8" />',
    `    <title>${esc(TITLE)}</title>`,
    `    <link rel="canonical" href="${esc(canonical)}" />`,
    `    <meta http-equiv="refresh" content="0; url=${APP_PATH}" />`,
    `    <script>location.replace('${APP_PATH}' + location.search + location.hash);</script>`,
    '  </head>',
    '  <body>',
    `    <p><a href="${APP_PATH}">${esc(TITLE)}</a></p>`,
    '  </body>',
    '</html>',
    '',
  ].join('\n');
}
