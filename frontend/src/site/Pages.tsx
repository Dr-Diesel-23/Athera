import { useState, type FormEvent } from 'react';
import { Link, useLocation, useParams, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, ArrowUpRight, BarChart3, Check, ChevronDown, Clock3, Compass, MapPin, Radio, Waves, Wind } from 'lucide-react';
import { faqs, studies } from './content';
import { MagneticLink, VelocityTilt } from './MotionControls';
import { InteractiveGlobeMap } from '../components/InteractiveGlobeMap';

function Crumbs({ items }: { items: { label: string; path?: string }[] }) {
  return <nav className="site-crumbs" aria-label="Breadcrumb"><Link to="/">Home</Link>
    {items.map((i, n) => <span key={n}><span aria-hidden="true">/</span>{i.path ? <Link to={i.path}>{i.label}</Link> : <strong aria-current="page">{i.label}</strong>}</span>)}
  </nav>;
}
function StudyCard({ study, index }: { study: typeof studies[number]; index: number }) {
  return <VelocityTilt className={'study-card study-color-' + index}>
    <div className="study-art" aria-hidden="true"><div className="study-art-grid" /><span className="study-art-ring" /><span className="study-art-dot" /></div>
    <div className="study-card-body"><span className="site-kicker">{study.type} · Illustrative study</span>
      <h3>{study.title}</h3><p>{study.summary}</p>
      <Link className="text-link" to={'/case-studies/' + study.slug}>Read case study <ArrowUpRight size={16} /></Link>
    </div>
  </VelocityTilt>;
}
function FAQ() {
  const [open, setOpen] = useState<number | null>(0);
  return <section className="site-section faq-section" id="faq">
    <div><span className="site-kicker">Help center</span><h2>Frequently asked questions</h2><p>Answers about the workspace and its data.</p></div>
    <div className="faq-list">{faqs.map(([q, a], i) => <div className="faq-item" key={q}>
      <button className="faq-toggle squash" aria-expanded={open === i} aria-controls={'faq-' + i} onClick={() => setOpen(open === i ? null : i)}>
        {q}<ChevronDown className={open === i ? 'rotated' : ''} size={19} />
      </button>
      <AnimatePresence initial={false}>{open === i && <motion.div id={'faq-' + i} className="faq-answer"
        initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}><p>{a}</p></motion.div>}</AnimatePresence>
    </div>)}</div>
  </section>;
}
export function Home() {
  return <main className="site-main">
    <section className="site-hero">
      <div className="hero-copy"><span className="hero-kicker"><i /> Environmental intelligence</span>
        <h1>Understand your environment.</h1>
        <p>Explore air and water quality, connect sensor readings and investigate changing conditions in one monitoring workspace.</p>
        <div className="hero-actions"><MagneticLink to="/workspace" className="hero-primary">Open workspace <ArrowRight size={18} /></MagneticLink>
          <Link className="hero-secondary squash" to="/case-studies">Explore case studies <ArrowUpRight size={16} /></Link></div>
      </div>
      <VelocityTilt className="hero-visual"><img src="/sensor-field.svg" alt="Illustrated contour map with three environmental sensor locations" /></VelocityTilt>
    </section>
    <section className="site-section globe-section" id="globe">
      <div className="section-intro split-intro">
        <div>
          <span className="site-kicker">Global telemetry</span>
          <h2>Interactive Earth map</h2>
          <p className="globe-lead">Roll your cursor over any country, city or ocean basin to see the place name alongside illustrative air and water quality readings.</p>
        </div>
        <Link className="secondary-button squash" to="/workspace">Open workspace <ArrowUpRight size={16} /></Link>
      </div>
      <InteractiveGlobeMap variant="site" />
    </section>
    <section className="site-section feature-section" id="features">
      <div className="section-intro"><span className="site-kicker">Platform features</span><h2>From readings to decisions</h2></div>
      <div className="feature-grid">
        {[
          { icon: Wind, title: 'Air quality', text: 'Inspect particulate and gas readings alongside the air quality index.', path: '/workspace' },
          { icon: Waves, title: 'Water quality', text: 'Review pH, turbidity and dissolved oxygen in a single view.', path: '/workspace' },
          { icon: BarChart3, title: 'Forecast analysis', text: 'Compare observed trends with projected environmental conditions.', path: '/workspace' },
        ].map(f => <Reveal key={f.title}><Link className="feature-card squash" to={f.path}><span className="feature-icon"><f.icon size={22} /></span>
          <h3>{f.title}</h3><p>{f.text}</p><span className="text-link">Open workspace <ArrowUpRight size={16} /></span></Link></Reveal>)}
      </div>
    </section>
    <section className="site-section" id="studies">
      <div className="section-intro split-intro"><div><span className="site-kicker">Field examples</span><h2>Case studies</h2></div>
        <Link className="secondary-button squash" to="/case-studies">View all studies <ArrowRight size={16} /></Link></div>
      <div className="study-grid">{studies.map((s, i) => <Reveal key={s.slug}><StudyCard study={s} index={i} /></Reveal>)}</div>
    </section>
    <Reveal><section className="site-section location-section">
      <div><span className="site-kicker">Monitoring region</span><h2>Bengaluru locations</h2><p>Explore public maps, directions and location reviews for the areas represented in the demo.</p></div>
      <div className="location-list">{studies.map(s => <div key={s.slug}><MapPin size={18} /><strong>{s.location}</strong>
        <a href={'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(s.location)} target="_blank" rel="noreferrer">Location &amp; reviews <ArrowUpRight size={14} /></a>
        <a href={'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(s.coordinates)} target="_blank" rel="noreferrer"><Compass size={15} /> Directions</a></div>)}</div>
      <p className="review-note">Map reviews describe these places. No verified product testimonials have been supplied.</p>
    </section></Reveal>
    <FAQ />
    <section className="contact-banner"><div><span className="site-kicker">Get in touch</span><h2>Discuss your monitoring needs</h2>
      <p><Clock3 size={16} /> Example response target · 2 business days</p></div>
      <MagneticLink to="/contact" className="hero-primary">Contact us <ArrowRight size={17} /></MagneticLink></section>
  </main>;
}
function Reveal({ children }: { children: React.ReactNode }) {
  return <motion.div initial="hidden" whileInView="visible" viewport={{ once: true, amount: .08 }}
    variants={{ hidden: { opacity: 0, y: 18 }, visible: { opacity: 1, y: 0 } }} transition={{ duration: .5, ease: [.22, 1, .36, 1] }}>{children}</motion.div>;
}
export function Studies() {
  return <main className="site-main inner-page"><Crumbs items={[{ label: 'Case studies' }]} />
    <span className="site-kicker">Field examples</span><h1>Case studies</h1><p className="page-lead">Explore illustrative monitoring scenarios using the demo workspace.</p>
    <div className="study-grid">{studies.map((s, i) => <Reveal key={s.slug}><StudyCard study={s} index={i} /></Reveal>)}</div>
  </main>;
}
export function Study() {
  const { slug } = useParams();
  const study = studies.find(s => s.slug === slug);
  if (!study) return <NotFound />;
  return <main className="site-main inner-page"><Crumbs items={[{ label: 'Case studies', path: '/case-studies' }, { label: study.title }]} />
    <span className="site-kicker">{study.type} · Illustrative study</span><h1>{study.title}</h1><p className="page-lead">{study.summary}</p>
    <div className="study-detail"><div><h2>Monitoring approach</h2><p>{study.approach}</p><h2>What the workspace shows</h2><p>{study.outcome}</p>
      <MagneticLink to="/workspace" className="site-primary">Explore workspace <ArrowRight size={16} /></MagneticLink></div>
      <aside><MapPin size={20} /><strong>{study.location}</strong><a href={'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(study.coordinates)} target="_blank" rel="noreferrer">Get directions <ArrowUpRight size={15} /></a></aside></div>
  </main>;
}
export function Contact() {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const data = Object.fromEntries(new FormData(e.currentTarget));
    setBusy(true); setError('');
    try {
      const response = await fetch('/api/inquiries', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
      if (!response.ok) throw new Error('Your request could not be saved. Please try again.');
      const result = await response.json() as { reference: string };
      navigate('/thank-you', { state: { reference: result.reference } });
    } catch { setError('Your request could not be saved. Please try again.'); setBusy(false); }
  }
  return <main className="site-main inner-page"><Crumbs items={[{ label: 'Contact' }]} />
    <span className="site-kicker">Get in touch</span><h1>Contact Athera</h1><p className="page-lead">Tell us what you would like to monitor.</p>
    <div className="contact-layout"><form className="contact-form" onSubmit={submit}>
      <label>Name<input name="name" required maxLength={100} autoComplete="name" /></label>
      <label>Email<input name="email" required type="email" maxLength={254} autoComplete="email" /></label>
      <label>Message<textarea name="message" required minLength={10} maxLength={3000} rows={5} /></label>
      <button className="site-primary squash progress-button" disabled={busy} type="submit"><span className={busy ? 'progress-fill' : ''} />{busy ? 'Saving request…' : 'Submit request'} <ArrowRight size={16} /></button>
      {error && <p role="alert" className="form-error">{error}</p>}
    </form><aside className="contact-aside"><Clock3 size={21} /><h2>Response target</h2><p>Example target of two business days. Requests are saved on this server for local review. No email is sent automatically.</p>
      <Link to="/explore#faq" className="text-link">Read FAQs <ArrowUpRight size={15} /></Link></aside></div>
  </main>;
}
export function ThankYou() {
  const { state } = useLocation();
  return <main className="site-main inner-page"><Crumbs items={[{ label: 'Thank you' }]} />
    <div className="thank-you"><span className="feature-icon"><Check size={24} /></span>
      <h1>{state?.reference ? 'Request saved' : 'Thank you'}</h1>
      <p>{state?.reference ? 'Your request has been saved for local review.' : 'You can return to the workspace or contact page.'}</p>
      {state?.reference && <p className="reference-code">Reference · {state.reference}</p>}
      <MagneticLink to="/workspace" className="site-primary">Open workspace <ArrowRight size={16} /></MagneticLink></div>
  </main>;
}
export function NotFound() {
  return <main className="site-main inner-page"><Crumbs items={[{ label: 'Page not found' }]} />
    <div className="thank-you"><span className="site-kicker">Error 404</span><h1>Page not found</h1><p>The page may have moved or the address may be incorrect.</p>
      <MagneticLink to="/" className="site-primary">Back to home <ArrowRight size={16} /></MagneticLink></div>
  </main>;
}
