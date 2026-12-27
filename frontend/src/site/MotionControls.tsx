import { useEffect, useRef, useState, type ReactNode, type PointerEvent, type KeyboardEvent } from 'react';
import { Link, type LinkProps } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';

export function MagneticLink({ children, className = '', ...props }: LinkProps) {
  const ref = useRef<HTMLAnchorElement>(null);
  const reduced = useReducedMotion();
  const move = (e: PointerEvent<HTMLAnchorElement>) => {
    if (reduced || e.pointerType !== 'mouse' || !ref.current) return;
    const box = ref.current.getBoundingClientRect();
    ref.current.style.setProperty('--mag-x', ((e.clientX - box.left - box.width / 2) * .12) + 'px');
    ref.current.style.setProperty('--mag-y', ((e.clientY - box.top - box.height / 2) * .18) + 'px');
  };
  const reset = () => { ref.current?.style.setProperty('--mag-x', '0px'); ref.current?.style.setProperty('--mag-y', '0px'); };
  return <Link ref={ref} {...props} className={'magnetic-link ' + className} onPointerMove={move} onPointerLeave={reset} onBlur={reset}>{children}</Link>;
}

export function VelocityTilt({ children, className = '' }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const last = useRef({ x: 0, y: 0, time: 0 });
  const reduced = useReducedMotion();
  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (reduced || e.pointerType !== 'mouse' || !ref.current) return;
    const now = performance.now();
    const prev = last.current;
    const dt = Math.max(16, now - prev.time);
    const clamp = (v: number) => Math.max(-3, Math.min(3, v));
    if (prev.time) {
      ref.current.style.setProperty('--tilt-x', clamp(-(e.clientY - prev.y) / dt * 1.5) + 'deg');
      ref.current.style.setProperty('--tilt-y', clamp((e.clientX - prev.x) / dt * 1.5) + 'deg');
    }
    last.current = { x: e.clientX, y: e.clientY, time: now };
  };
  const reset = () => { last.current.time = 0; ref.current?.style.setProperty('--tilt-x', '0deg'); ref.current?.style.setProperty('--tilt-y', '0deg'); };
  return <div ref={ref} className={'velocity-tilt ' + className} onPointerMove={move} onPointerLeave={reset}>{children}</div>;
}

export function PillGroup<T extends string>({ value, options, onChange, label }: { value: T; options: readonly T[]; onChange: (v: T) => void; label: string }) {
  return <div className="pill-group" role="group" aria-label={label}>
    {options.map(option => <button key={option} aria-pressed={option === value} onClick={() => onChange(option)}>
      {option === value && <motion.span className="pill-glider" layoutId={'pill-' + label} transition={{ type: 'spring', stiffness: 420, damping: 32 }} />}
      <span>{option}</span>
    </button>)}
  </div>;
}

export function HoldConfirm({ label, onConfirm }: { label: string; onConfirm: () => void }) {
  const [progress, setProgress] = useState(0);
  const [confirm, setConfirm] = useState(false);
  const frame = useRef(0);
  const completed = useRef(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const cancel = () => { cancelAnimationFrame(frame.current); setProgress(0); };
  const start = () => {
    cancelAnimationFrame(frame.current);
    completed.current = false;
    const startTime = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - startTime) / 1200);
      setProgress(p);
      if (p < 1) frame.current = requestAnimationFrame(tick);
      else { completed.current = true; setProgress(0); onConfirm(); }
    };
    frame.current = requestAnimationFrame(tick);
  };
  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  useEffect(() => { if (confirm && !dialog.current?.open) dialog.current?.showModal(); }, [confirm]);
  const keyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); start(); }
  };
  return <>
    <button className="hold-button squash" onPointerDown={e => { if (e.button === 0) { e.currentTarget.setPointerCapture(e.pointerId); start(); } }}
      onPointerUp={cancel} onPointerCancel={cancel} onLostPointerCapture={cancel} onBlur={cancel}
      onKeyDown={keyDown} onKeyUp={e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); cancel(); } }}
      onClick={() => { if (!completed.current) setConfirm(true); completed.current = false; }}>
      <span className="hold-fill" style={{ width: progress * 100 + '%' }} />{label}
    </button>
    {confirm && <dialog ref={dialog} className="confirm-dialog" onClose={() => setConfirm(false)}>
      <h2>{label}?</h2><p>This restores the workspace to its initial demo settings.</p>
      <div><button className="secondary-button squash" onClick={() => dialog.current?.close()}>Cancel</button>
        <button className="primary-button squash" onClick={() => { dialog.current?.close(); onConfirm(); }}>Confirm</button></div>
    </dialog>}
  </>;
}
