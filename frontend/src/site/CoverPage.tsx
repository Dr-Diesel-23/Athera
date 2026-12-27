import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Pin } from 'lucide-react';
import './cover.css';

type DialogKind = 'sensors' | 'data' | 'enterprise';

const DIALOG_COPY: Record<DialogKind, { title: string; body: string; extra?: string }> = {
  sensors: {
    title: 'Environmental sensors',
    body: 'Explore the sensor types that support environmental monitoring across air and water networks.',
    extra: 'Air: particulate matter (PM2.5, PM10), NO₂, O₃, temperature and humidity. Water: pH, turbidity, dissolved oxygen and TDS.',
  },
  data: {
    title: 'API & Data',
    body: 'AETHERA connects distributed environmental sensor streams with real-time analytical tools and global baseline maps.',
  },
  enterprise: {
    title: 'Enterprise monitoring',
    body: 'Support environmental monitoring across industrial corridors, watersheds, and municipal campuses with a unified view.',
  },
};

export function CoverPage() {
  const navigate = useNavigate();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const startBtnRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  const [menuOpen, setMenuOpen] = useState(false);
  const [dialogKind, setDialogKind] = useState<DialogKind | null>(null);
  const [zooming, setZooming] = useState(false);

  const windPaths = useMemo(() => {
    const paths: string[] = [];
    for (let i = 0; i < 24; i++) {
      paths.push(
        `M-100 ${60 + i * 19} C80 ${20 + i * 19},150 ${240 + i * 15},320 ${150 + i * 17} S470 ${100 + i * 16},590 ${120 + i * 17}`
      );
    }
    return paths;
  }, []);

  const waterPaths = useMemo(() => {
    const paths: string[] = [];
    for (let i = 0; i < 20; i++) {
      paths.push(
        `M900 ${180 + i * 17} C1060 ${90 + i * 18},1130 ${290 + i * 16},1260 ${180 + i * 17} S1430 ${100 + i * 18},1530 ${180 + i * 17}`
      );
    }
    return paths;
  }, []);

  useEffect(() => {
    if (dialogKind) {
      if (!dialogRef.current?.open) dialogRef.current?.showModal();
    } else if (dialogRef.current?.open) {
      dialogRef.current.close();
    }
  }, [dialogKind]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Interactive wind & water particle effects canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const drops = Array.from({ length: 45 }, () => ({
      on: false,
      x: 0,
      y: 0,
      vy: 0,
      age: 0,
      r: 0,
      forming: false,
    }));
    const rings = Array.from({ length: 35 }, () => ({ on: false, x: 0, y: 0, age: 0 }));
    const sparks = Array.from({ length: 100 }, () => ({ on: false, x: 0, y: 0, vx: 0, vy: 0, age: 0 }));
    const wind = Array.from({ length: 38 }, (_, i) => ({
      x: ((i * 47) % 101) / 101,
      y: ((i * 29) % 97) / 97,
      phase: i * 0.77,
      length: 45 + (i % 7) * 12,
    }));

    let w = 0;
    let h = 0;
    let dpr = 1;
    let frame = 0;
    let last = 0;
    let time = 0;
    let next = 0.4;
    let gust = 0;
    let lastDrip = 0;
    let buttonX = 0;
    let buttonY = 0;

    function resize() {
      if (!canvas || !ctx) return;
      const rect = canvas.getBoundingClientRect();
      w = rect.width;
      h = rect.height;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const b = startBtnRef.current?.getBoundingClientRect();
      if (b) {
        buttonX = b.right - rect.left - 13;
        buttonY = b.bottom - rect.top - 2;
      }
    }

    const free = <T extends { on: boolean }>(pool: T[]) => pool.find((p) => !p.on);

    function spawnDrop(x: number, y: number, r: number, forming = false) {
      const p = free(drops);
      if (!p) return;
      p.on = true;
      p.x = x;
      p.y = y;
      p.r = r;
      p.vy = 12;
      p.age = 0;
      p.forming = forming;
    }

    function splash(x: number, y: number) {
      const ring = free(rings);
      if (ring) {
        ring.on = true;
        ring.x = x;
        ring.y = y;
        ring.age = 0;
      }
      for (let i = 0; i < 4; i++) {
        const s = free(sparks);
        if (!s) break;
        s.on = true;
        s.x = x;
        s.y = y;
        s.age = 0;
        s.vx = (i % 2 ? 1 : -1) * (20 + Math.random() * 40);
        s.vy = -45 - Math.random() * 65;
      }
    }

    function paintDrop(x: number, y: number, r: number, stretch: number) {
      if (!ctx) return;
      const s = r * stretch;
      const g = ctx.createLinearGradient(x - r, y - s, x + r, y + s);
      g.addColorStop(0, '#bdf6ffdd');
      g.addColorStop(0.35, '#22d3ee55');
      g.addColorStop(0.7, '#0284c788');
      g.addColorStop(1, '#a5f3fccc');
      ctx.beginPath();
      ctx.moveTo(x, y - s * 1.3);
      ctx.bezierCurveTo(x + r * 0.3, y - s * 0.6, x + r, y - s * 0.1, x + r, y + s * 0.3);
      ctx.bezierCurveTo(x + r, y + s * 1.2, x - r, y + s * 1.2, x - r, y + s * 0.3);
      ctx.bezierCurveTo(x - r, y - s * 0.1, x - r * 0.3, y - s * 0.6, x, y - s * 1.3);
      ctx.fillStyle = g;
      ctx.fill();
      ctx.strokeStyle = '#b5f3ff99';
      ctx.lineWidth = 0.7;
      ctx.stroke();
    }

    function render(now: number) {
      if (!ctx) return;
      const dt = last ? Math.min(0.035, (now - last) / 1000) : 0;
      last = now;
      time += dt;
      ctx.clearRect(0, 0, w, h);
      gust = Math.max(0, gust - dt * 0.6);
      const compact = w < 760;
      const still = reduced.matches;

      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, w * 0.49, h);
      ctx.clip();
      for (let i = 0; i < (compact ? 15 : wind.length); i++) {
        const f = wind[i];
        const span = w * 0.49 + f.length;
        if (!still) f.x = (f.x + (dt * (25 + (i % 6) * 5) * (1 + gust * 2)) / span) % 1;
        const x = f.x * span - f.length;
        const y = f.y * h + Math.sin((still ? 0 : time) + f.phase) * 12;
        const g = ctx.createLinearGradient(x, y, x + f.length, y);
        g.addColorStop(0, '#6ee7b700');
        g.addColorStop(0.55, `rgba(110,231,183,${0.28 + gust * 0.2})`);
        g.addColorStop(1, '#6ee7b700');
        ctx.strokeStyle = g;
        ctx.lineWidth = i % 3 ? 1 : 1.8;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.bezierCurveTo(x + f.length * 0.3, y - 9, x + f.length * 0.7, y + 8, x + f.length, y);
        ctx.stroke();
        if (i % 5 === 0) {
          ctx.save();
          ctx.translate(x + f.length / 2, y);
          ctx.rotate(Math.sin(time + f.phase) * 0.5);
          ctx.beginPath();
          ctx.moveTo(-6, 0);
          ctx.quadraticCurveTo(0, -7, 8, -2);
          ctx.quadraticCurveTo(1, 6, -6, 0);
          ctx.fillStyle = '#46d39c99';
          ctx.fill();
          ctx.restore();
        }
      }
      ctx.restore();

      if (!still) {
        if (time >= next && buttonX > 0) {
          spawnDrop(buttonX, buttonY, 4, true);
          next = time + (compact ? 5 : 3.7);
        }
        for (const p of drops) {
          if (!p.on) continue;
          p.age += dt;
          if (p.forming && p.age < 1.1) {
            paintDrop(p.x, p.y + p.r * p.age, Math.max(0.5, (p.r * p.age) / 1.1), 1.5);
            continue;
          }
          p.forming = false;
          p.vy += 720 * dt;
          p.y += p.vy * dt;
          if (p.y >= h - 3 || p.age > 7) {
            splash(p.x, h - 4);
            p.on = false;
            continue;
          }
          paintDrop(p.x, p.y, p.r, 1.2 + Math.min(1.3, p.vy / 450));
        }
        for (const r of rings) {
          if (!r.on) continue;
          r.age += dt;
          if (r.age > 0.9) {
            r.on = false;
            continue;
          }
          const t = r.age / 0.9;
          const sz = 2 + 28 * (1 - (1 - t) ** 2);
          ctx.strokeStyle = `rgba(126,231,255,${0.65 * (1 - t)})`;
          ctx.lineWidth = 1.2;
          for (let i = 0; i < 2; i++) {
            const s = sz * (1 - i * 0.4);
            ctx.beginPath();
            ctx.ellipse(r.x, r.y, s, Math.max(1, s * 0.23), 0, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
        for (const s of sparks) {
          if (!s.on) continue;
          s.age += dt;
          if (s.age > 0.5) {
            s.on = false;
            continue;
          }
          s.vy += 420 * dt;
          s.x += s.vx * dt;
          s.y += s.vy * dt;
          ctx.beginPath();
          ctx.arc(s.x, s.y, 1.5 * (1 - s.age), 0, Math.PI * 2);
          ctx.fillStyle = `rgba(145,235,255,${1 - s.age * 2})`;
          ctx.fill();
        }
      }
      if (!still && !document.hidden) frame = requestAnimationFrame(render);
    }

    function restart() {
      cancelAnimationFrame(frame);
      last = 0;
      if (!document.hidden) frame = requestAnimationFrame(render);
    }

    const onMove = (e: PointerEvent) => {
      if (reduced.matches || dialogRef.current?.open || e.clientX < w / 2 || e.pointerType !== 'mouse') return;
      const now = performance.now();
      if (now - lastDrip > 300) {
        spawnDrop(e.clientX, Math.max(0, e.clientY - 24), 3);
        lastDrip = now;
      }
    };

    const onDown = (e: PointerEvent) => {
      if (reduced.matches || dialogRef.current?.open) return;
      if (e.clientX < w / 2) gust = 1;
      else {
        splash(e.clientX, e.clientY);
        spawnDrop(e.clientX, Math.max(0, e.clientY - 35), 4);
      }
    };

    const onResize = () => {
      resize();
      restart();
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown);
    window.addEventListener('resize', onResize);
    document.addEventListener('visibilitychange', restart);
    reduced.addEventListener('change', restart);

    resize();
    restart();

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', restart);
      reduced.removeEventListener('change', restart);
    };
  }, []);

  const handleGetStarted = () => {
    if (zooming) return;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      navigate('/explore');
      return;
    }
    setZooming(true);
    window.setTimeout(() => {
      navigate('/explore');
    }, 450);
  };

  return (
    <div className={`athera-cover ${zooming ? 'is-zooming' : ''}`}>
      <div className="cover-atmosphere" aria-hidden="true">
        <div className="cover-grid" />
        <svg className="cover-landscape" viewBox="0 0 1440 700" preserveAspectRatio="xMidYMid slice">
          <g className="cover-wind-lines" fill="none" stroke="#67e8c1" strokeWidth="1.2">
            {windPaths.map((d, i) => (
              <path key={i} d={d} />
            ))}
          </g>
          <g className="cover-water-lines" fill="none" stroke="#38bdf8" strokeWidth="1.2">
            {waterPaths.map((d, i) => (
              <path key={i} d={d} />
            ))}
          </g>
        </svg>
        <svg className="cover-leaf" viewBox="0 0 100 100">
          <defs>
            <linearGradient id="cover-leaf-color" x2="1" y2="1">
              <stop stopColor="#a7f3d0" />
              <stop offset=".5" stopColor="#32b99d" />
              <stop offset="1" stopColor="#0c514e" />
            </linearGradient>
          </defs>
          <path d="M17 74C13 36 48 18 85 12 86 50 69 81 30 80Z" fill="url(#cover-leaf-color)" stroke="#83e9cb" />
          <path d="M15 88Q40 52 74 27M35 62 32 42M46 51 60 53" fill="none" stroke="#c0f9dd" strokeWidth="1.4" />
        </svg>
        <svg className="cover-drop" viewBox="0 0 100 145">
          <defs>
            <linearGradient id="cover-drop-color" x2="1" y2="1">
              <stop stopColor="#cffafe" />
              <stop offset=".28" stopColor="#22d3ee" stopOpacity=".3" />
              <stop offset=".7" stopColor="#0284c7" stopOpacity=".6" />
              <stop offset="1" stopColor="#67e8f9" />
            </linearGradient>
          </defs>
          <path
            d="M50 3C44 29 9 57 9 91c0 29 18 47 41 47s41-18 41-47C91 57 56 29 50 3Z"
            fill="url(#cover-drop-color)"
            stroke="#9defff"
          />
          <ellipse cx="29" cy="77" rx="5" ry="17" transform="rotate(23 29 77)" fill="#d5fbff" opacity=".65" />
          <path d="M35 121q20 13 39-8" stroke="#b6f8ff" fill="none" strokeWidth="2" />
        </svg>
        <svg className="cover-molecule" viewBox="0 0 100 70" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M20 51 50 24 80 47" />
          <circle cx="50" cy="24" r="13" />
          <circle cx="20" cy="51" r="8" />
          <circle cx="80" cy="47" r="8" />
        </svg>
      </div>

      <canvas ref={canvasRef} className="cover-effects" aria-hidden="true" />

      <header>
        <div className="cover-header-inner">
          <Link className="cover-brand" to="/" aria-label="AETHERA home">
            <svg viewBox="0 0 44 44" fill="none" aria-hidden="true">
              <defs>
                <linearGradient id="cover-brand-color" x2="1" y2="1">
                  <stop stopColor="#6ee7b7" />
                  <stop offset="1" stopColor="#22d3ee" />
                </linearGradient>
              </defs>
              <path d="M22 3C17 12 7 19 7 28a15 15 0 0 0 30 0C37 19 27 10 22 3Z" stroke="url(#cover-brand-color)" strokeWidth="2.3" />
              <path d="M12 29c2-9 10-12 20-13-1 10-5 17-15 18M12 36c5-7 10-11 17-15" stroke="url(#cover-brand-color)" strokeWidth="2.2" strokeLinecap="round" />
            </svg>
            <span>AETHERA</span>
          </Link>

          <nav className={menuOpen ? 'open' : ''} aria-label="Main navigation">
            <Link to="/workspace" onClick={() => setMenuOpen(false)}>Dashboard</Link>
            <Link to="/explore#globe" onClick={() => setMenuOpen(false)}>Global Map</Link>
            <button type="button" onClick={() => { setMenuOpen(false); setDialogKind('sensors'); }}>Sensors</button>
            <button type="button" onClick={() => { setMenuOpen(false); setDialogKind('data'); }}>API &amp; Data</button>
            <button type="button" onClick={() => { setMenuOpen(false); setDialogKind('enterprise'); }}>Enterprise</button>
          </nav>

          <div className="cover-header-actions">
            <Link className="glass-button" to="/explore#globe">View Live Map</Link>
            <button
              type="button"
              className="cover-menu-btn"
              aria-label="Toggle navigation"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((o) => !o)}
            >
              ☰
            </button>
          </div>
        </div>
      </header>

      <main>
        <section className={`cover-hero ${zooming ? 'is-zooming' : ''}`} aria-labelledby="cover-title">
          <div className="cover-eyebrow">
            <i /> Environmental intelligence
          </div>
          <h1 id="cover-title">
            Breathe Clean. <span>Drink Pure.</span>
          </h1>
          <p className="cover-subtitle">Real-Time Air &amp; Water Quality Intelligence</p>

          <div className="hero-cta-row">
            <aside className="pinned-note pinned-left" aria-label="Pinned water restoration note">
              <span className="pin-tack" aria-hidden="true">
                <Pin size={12} />
              </span>
              <span className="note-tag">Pinned Note · Water Action</span>
              <strong>Yamuna River Cleanup Project</strong>
              <p>
                Active interceptor-drain and phytoremediation drive working to restore dissolved oxygen and cut turbidity along the Delhi–Agra stretch.
              </p>
            </aside>

            <button ref={startBtnRef} className="cover-primary" id="start" type="button" onClick={handleGetStarted}>
              Get Started <span aria-hidden="true">→</span>
            </button>

            <aside className="pinned-note pinned-right" aria-label="Pinned clean air note">
              <span className="pin-tack" aria-hidden="true">
                <Pin size={12} />
              </span>
              <span className="note-tag">Pinned Note · Air Action</span>
              <strong>Urban Clean-Air Corridor</strong>
              <p>
                Ongoing green-buffer and micro-sensor deployment monitoring PM2.5 and NO₂ dispersion across high-density transit and industrial zones.
              </p>
            </aside>
          </div>
        </section>
      </main>

      <footer>
        <span>AETHERA</span>
        <span>Air &amp; water monitoring platform</span>
      </footer>

      <dialog
        ref={dialogRef}
        aria-labelledby="cover-dialog-title"
        onClose={() => setDialogKind(null)}
        onClick={(e) => {
          if (e.target === dialogRef.current) setDialogKind(null);
        }}
      >
        <div className="dialog-content">
          <button
            type="button"
            className="cover-dialog-close"
            aria-label="Close dialog"
            onClick={() => setDialogKind(null)}
          >
            ×
          </button>
          {dialogKind && (
            <>
              <h2 id="cover-dialog-title">{DIALOG_COPY[dialogKind].title}</h2>
              <p>{DIALOG_COPY[dialogKind].body}</p>
              {DIALOG_COPY[dialogKind].extra && <p>{DIALOG_COPY[dialogKind].extra}</p>}
              <div className="dialog-actions">
                <Link
                  className="dialog-cta"
                  to={dialogKind === 'sensors' ? '/workspace' : '/explore'}
                  onClick={() => setDialogKind(null)}
                >
                  Open {dialogKind === 'sensors' ? 'Workspace' : 'Platform'} →
                </Link>
              </div>
            </>
          )}
        </div>
      </dialog>
    </div>
  );
}
