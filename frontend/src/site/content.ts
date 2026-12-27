export const studies = [
  {
    slug: 'industrial-air', title: 'Tracking industrial air quality', location: 'Peenya, Bengaluru',
    zone: 'ZONE_01', type: 'Air monitoring', coordinates: '13.0285,77.5197',
    summary: 'Explore how a network of air sensors can surface particulate spikes across an industrial corridor.',
    approach: 'Compare PM2.5 and PM10 readings across nodes, review threshold events and inspect the forecast before investigating a spike.',
    outcome: 'A single workspace brings pollutant trends and node diagnostics together for review.',
  },
  {
    slug: 'lake-water', title: 'Monitoring lake water conditions', location: 'Bellandur, Bengaluru',
    zone: 'ZONE_02', type: 'Water monitoring', coordinates: '12.9369,77.6691',
    summary: 'See how pH, turbidity and dissolved oxygen readings can be examined together in a lake basin.',
    approach: 'Select the basin, inspect water quality contributions and use the event log to distinguish flagged readings from routine updates.',
    outcome: 'Operators can review the contributing parameters alongside the water quality index.',
  },
  {
    slug: 'campus-baseline', title: 'Comparing campus baselines', location: 'Electronic City, Bengaluru',
    zone: 'ZONE_03', type: 'Network analysis', coordinates: '12.8452,77.6602',
    summary: 'Use a baseline monitoring zone to compare conditions with more heavily affected areas.',
    approach: 'Inspect the spatial network, select the campus zone and compare historical readings over different time horizons.',
    outcome: 'A consistent view of zone-level trends helps frame further investigation.',
  },
] as const;

export const faqs = [
  ['What is Athera?', 'Athera is an environmental monitoring workspace for exploring air and water quality, sensor networks and forecast scenarios.'],
  ['Is the data live?', 'The included workspace generates simulated telemetry every few seconds. Connecting physical sensors requires an integration with your own data source.'],
  ['Which locations are covered?', 'The demo includes monitoring zones around Peenya, Bellandur, Electronic City and Silk Board in Bengaluru.'],
  ['Can I export readings?', 'Yes. Open the workspace, select a zone and time horizon, then choose Export report to download a CSV.'],
  ['How quickly will I receive a response?', 'The example response target is two business days. This demo saves requests on the server for local review and does not send email.'],
] as const;

export const searchPages = [
  { label: 'Cover home', path: '/', category: 'Page' },
  { label: 'Platform overview', path: '/explore', category: 'Page' },
  { label: 'Interactive global map', path: '/explore#globe', category: 'Section' },
  { label: 'Monitoring workspace', path: '/workspace', category: 'Tool' },
  { label: 'Case studies', path: '/case-studies', category: 'Page' },
  ...studies.map(s => ({ label: s.title, path: '/case-studies/' + s.slug, category: s.type })),
  { label: 'Frequently asked questions', path: '/explore#faq', category: 'Section' },
  { label: 'Contact', path: '/contact', category: 'Page' },
];
