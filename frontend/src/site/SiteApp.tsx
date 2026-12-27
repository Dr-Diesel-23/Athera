import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { BrowserRouter, Link, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { ArrowUpRight, ChevronDown, Menu, Search, X } from 'lucide-react';
import { AnimatePresence, motion, MotionConfig } from 'framer-motion';
import { MagneticLink } from './MotionControls';
import { searchPages, studies } from './content';

const CoverPage = lazy(() => import('./CoverPage').then(m => ({ default: m.CoverPage })));
const Home = lazy(() => import('./Pages').then(m => ({ default: m.Home })));
const Studies = lazy(() => import('./Pages').then(m => ({ default: m.Studies })));
const Study = lazy(() => import('./Pages').then(m => ({ default: m.Study })));
const Contact = lazy(() => import('./Pages').then(m => ({ default: m.Contact })));
const ThankYou = lazy(() => import('./Pages').then(m => ({ default: m.ThankYou })));
const NotFound = lazy(() => import('./Pages').then(m => ({ default: m.NotFound })));
const Workspace = lazy(() => import('../App'));

function RouteEffects() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    const pages: Record<string, [string, string]> = {
      '/': ['Environmental Intelligence', 'Breathe Clean. Drink Pure. Real-Time Air & Water Quality Intelligence by Athera.'],
      '/explore': ['Platform & Global Map', 'Explore air and water quality, the interactive 3D globe map, sensor readings and forecasts in Athera.'],
      '/case-studies': ['Case studies', 'Explore illustrative environmental monitoring case studies across Bengaluru.'],
      '/contact': ['Contact', 'Send a request about environmental monitoring to the Athera workspace team.'],
      '/workspace': ['Monitoring workspace', 'Explore simulated air and water quality readings, sensor networks and forecasts.'],
      '/thank-you': ['Thank you', 'View your Athera request confirmation.'],
    };
    const study = studies.find(s => '/case-studies/' + s.slug === pathname);
    const studyDescriptions: Record<string, string> = {
      'industrial-air': 'Explore an illustrative air monitoring scenario in the Peenya industrial corridor.',
      'lake-water': 'Explore an illustrative water monitoring scenario in Bellandur, Bengaluru.',
      'campus-baseline': 'Explore an illustrative baseline monitoring scenario in Electronic City.',
    };
    const [name, description] = pages[pathname] || (study ? [study.title, studyDescriptions[study.slug]] : ['Page not found', 'The requested Athera page could not be found.']);
    document.title = name + ' | Athera';
    document.querySelector('meta[name="description"]')?.setAttribute('content', description);
    document.querySelector('meta[property="og:title"]')?.setAttribute('content', document.title);
    document.querySelector('meta[property="og:description"]')?.setAttribute('content', description);
    const missing = !pages[pathname] && !study;
    document.querySelector('meta[name="robots"]')?.setAttribute('content', missing || ['/workspace', '/thank-you'].includes(pathname) ? 'noindex,follow' : 'index,follow');
    const canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (canonical) {
      const url = new URL(canonical.href);
      url.pathname = pathname; url.search = ''; url.hash = '';
      canonical.href = url.href;
      document.querySelector('meta[property="og:url"]')?.setAttribute('content', url.href);
    }
    if (hash) window.setTimeout(() => document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth' }), 100);
    else window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname, hash]);
  return null;
}

function Brand() {
  return <Link to="/" className="site-brand" aria-label="Athera home">
    <span className="site-brand-mark"><svg viewBox="0 0 32 32" fill="none" aria-hidden="true"><path d="M3 17h6l3-9 6 16 4-11 2 4h5" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" /></svg></span>
    Athera
  </Link>;
}

function SiteHeader() {
  const [menu, setMenu] = useState(false);
  const [search, setSearch] = useState(false);
  const [query, setQuery] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const { pathname } = useLocation();
  useEffect(() => { setMenu(false); setSearch(false); setQuery(''); }, [pathname]);
  useEffect(() => { if (search) input.current?.focus(); }, [search]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setMenu(false); setSearch(false); }
      if (e.key === '/' && !(e.target instanceof HTMLInputElement) && !(e.target instanceof HTMLTextAreaElement)) { e.preventDefault(); setSearch(true); }
    };
    window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key);
  }, []);
  const results = searchPages.filter(p => (p.label + ' ' + p.category).toLowerCase().includes(query.toLowerCase().trim()));
  return <header className="site-header">
    <div className="site-header-inner">
      <Brand />
      <nav className="desktop-site-nav" aria-label="Main navigation">
        <NavLink to="/explore">Overview</NavLink><Link to="/explore#globe">Global map</Link><NavLink to="/workspace">Workspace</NavLink><NavLink to="/case-studies">Case studies</NavLink><Link to="/explore#faq">FAQs</Link>
      </nav>
      <div className="site-header-actions">
        <button className="site-icon squash" aria-label="Expand search" aria-expanded={search} onClick={() => { setSearch(s => !s); setMenu(false); }}><Search size={19} /></button>
        <MagneticLink to="/contact" className="site-primary">Contact <ArrowUpRight size={16} /></MagneticLink>
        <button className="site-icon mobile-menu-trigger squash" aria-label="Toggle menu" aria-expanded={menu}
          onClick={e => {
            const header = e.currentTarget.closest('header');
            const box = header?.getBoundingClientRect();
            if (box) header?.style.setProperty('--menu-origin', Math.max(0, Math.min(290, e.clientX - (box.right - 306))) + 'px 0px');
            setMenu(m => !m); setSearch(false);
          }}>{menu ? <X size={20} /> : <Menu size={20} />}</button>
      </div>
    </div>
    <AnimatePresence>
      {menu && <motion.nav className="origin-menu" aria-label="Mobile navigation" initial={{ opacity: 0, scale: .85 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: .9 }} transition={{ duration: .2 }}>
        {searchPages.filter(p => p.category === 'Page' || p.category === 'Tool').map(p => <Link key={p.path} to={p.path} onClick={() => setMenu(false)}>{p.label}<ArrowUpRight size={15} /></Link>)}
        <Link to="/explore#faq" onClick={() => setMenu(false)}>FAQs <ChevronDown size={15} /></Link>
      </motion.nav>}
      {search && <motion.div className="search-overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setSearch(false)}>
        <motion.div className="search-panel" role="dialog" aria-modal="true" aria-label="Search pages" initial={{ y: -12, scale: .96 }} animate={{ y: 0, scale: 1 }} onClick={e => e.stopPropagation()}>
          <div className="search-input"><Search size={19} /><input ref={input} value={query} onChange={e => setQuery(e.target.value)} placeholder="Search pages and studies" />
            <button className="site-icon squash" aria-label="Close search" onClick={() => setSearch(false)}><X size={17} /></button></div>
          <div className="search-results">{results.map(p => <Link key={p.path} to={p.path} onClick={() => setSearch(false)}><span>{p.label}<small>{p.category}</small></span><ArrowUpRight size={16} /></Link>)}
            {!results.length && <p>No pages found.</p>}</div>
        </motion.div>
      </motion.div>}
    </AnimatePresence>
  </header>;
}

function SiteFooter() {
  return <footer className="site-footer">
    <div><Brand /><p>Environmental monitoring and analysis workspace.</p></div>
    <nav aria-label="Footer navigation"><Link to="/explore">Overview</Link><Link to="/workspace">Workspace</Link><Link to="/case-studies">Case studies</Link><Link to="/explore#faq">FAQs</Link><Link to="/contact">Contact</Link></nav>
    <small>Athera · Demonstration platform</small>
  </footer>;
}

export default function SiteApp() {
  const location = useLocation();
  const hideChrome = location.pathname === '/' || location.pathname === '/workspace';
  return <MotionConfig reducedMotion="user">
    <RouteEffects />
    <div className="public-site">
      {!hideChrome && <SiteHeader />}
      <Suspense fallback={<div className="skeleton-page" aria-label="Loading page" role="status"><i /><i /><i /></div>}>
        <Routes>
          <Route path="/" element={<CoverPage />} />
          <Route path="/explore" element={<Home />} /><Route path="/case-studies" element={<Studies />} />
          <Route path="/case-studies/:slug" element={<Study />} /><Route path="/contact" element={<Contact />} />
          <Route path="/thank-you" element={<ThankYou />} /><Route path="/workspace" element={<Workspace />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
      {!hideChrome && <><SiteFooter /><div className="sticky-mobile-cta"><Link to="/workspace">Open workspace <ArrowUpRight size={16} /></Link></div></>}
    </div>
  </MotionConfig>;
}

export function RootRouter() { return <BrowserRouter><SiteApp /></BrowserRouter>; }
