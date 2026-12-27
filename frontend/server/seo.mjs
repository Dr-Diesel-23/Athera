const entries = {
  '/': ['Environmental Intelligence', 'Breathe Clean. Drink Pure. Real-Time Air & Water Quality Intelligence by Athera.'],
  '/explore': ['Platform & Global Map', 'Explore air and water quality, the interactive 3D globe map, sensor readings and forecasts in Athera.'],
  '/case-studies': ['Case studies', 'Explore illustrative environmental monitoring case studies across Bengaluru.'],
  '/case-studies/industrial-air': ['Tracking industrial air quality', 'Explore an illustrative air monitoring scenario in the Peenya industrial corridor.'],
  '/case-studies/lake-water': ['Monitoring lake water conditions', 'Explore an illustrative water monitoring scenario in Bellandur, Bengaluru.'],
  '/case-studies/campus-baseline': ['Comparing campus baselines', 'Explore an illustrative baseline monitoring scenario in Electronic City.'],
  '/contact': ['Contact', 'Send a request about environmental monitoring to the Athera workspace team.'],
  '/workspace': ['Monitoring workspace', 'Explore simulated air and water quality readings, sensor networks and forecasts.'],
  '/thank-you': ['Thank you', 'View your Athera request confirmation.'],
};
export const routes = Object.keys(entries);
const escape = s => String(s).replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
export function applySeo(html, rawPath) {
  const path = rawPath.split('?')[0].replace(/\/$/, '') || '/';
  const [name, description] = entries[path] || ['Page not found', 'The requested Athera page could not be found.'];
  const title = name + ' | Athera';
  const base = process.env.SITE_URL?.replace(/\/$/, '');
  const canonical = base ? base + path : '';
  const image = (base || '') + '/social-card.png';
  const noindex = !entries[path] || ['/workspace', '/thank-you'].includes(path);
  const schema = { '@context': 'https://schema.org', '@type': 'WebPage', name: title, description,
    ...(canonical ? { url: canonical } : {}),
    about: { '@type': 'Place', name: 'Bengaluru', containedInPlace: { '@type': 'AdministrativeArea', name: 'Karnataka, India' } } };
  const tags = [
    '<title>' + escape(title) + '</title>',
    '<meta name="description" content="' + escape(description) + '">',
    '<meta name="robots" content="' + (noindex ? 'noindex,follow' : 'index,follow') + '">',
    '<meta property="og:type" content="website">',
    '<meta property="og:title" content="' + escape(title) + '">',
    '<meta property="og:description" content="' + escape(description) + '">',
    '<meta property="og:image" content="' + escape(image) + '">',
    '<meta name="twitter:card" content="summary_large_image">',
    ...(canonical ? ['<link rel="canonical" href="' + escape(canonical) + '">', '<meta property="og:url" content="' + escape(canonical) + '">'] : []),
    '<script type="application/ld+json">' + JSON.stringify(schema).replaceAll('<', '\\u003c') + '</script>',
  ].join('\n    ');
  return html.replace(/<!-- SEO_START -->[\s\S]*?<!-- SEO_END -->/, '<!-- SEO_START -->\n    ' + tags + '\n    <!-- SEO_END -->');
}
