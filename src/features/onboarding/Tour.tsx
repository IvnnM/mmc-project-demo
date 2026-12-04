import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useTour } from './useTour';
import { getSteps, isTourRoute } from './steps';

export default function Tour() {
  const location = useLocation();
  const route = location.pathname;
  const steps = getSteps(route);
  const tour = useTour(route, steps.length);
  const [active, setActive] = useState(false);
  const [rect, setRect] = useState<DOMRect | null>(null);
  const startedRef = useRef(false);

  useEffect(() => {
    startedRef.current = false;
    if (!isTourRoute(route)) { setActive(false); return; }
    const p = tour.isDone;
    if (!p && !startedRef.current) {
      startedRef.current = true;
      setActive(true);
    }
  }, [route]);

  useEffect(() => {
    const handler = () => { tour.reset(); setActive(true); startedRef.current = true; };
    window.addEventListener('mmc-tour:restart', handler);
    return () => window.removeEventListener('mmc-tour:restart', handler);
  }, [tour]);

  const step = steps[tour.currentStep];

  useEffect(() => {
    if (!active || !step) return;
    const measure = () => {
      const el = document.querySelector(step.selector);
      if (el) {
        (el as HTMLElement).scrollIntoView({ block: 'center', behavior: 'smooth' });
        const r2 = el.getBoundingClientRect();
        setRect(r2);
      } else setRect(null);
    };
    measure();
    const raf = requestAnimationFrame(measure);
    return () => cancelAnimationFrame(raf);
  }, [active, step]);

  if (!isTourRoute(route) || !active || steps.length === 0 || !step) return null;

  const skip = () => { tour.markDone(); setActive(false); };
  const next = () => {
    if (tour.currentStep >= steps.length - 1) { tour.markDone(); setActive(false); return; }
    tour.next();
  };
  const prev = () => tour.prev();
  const resetRoute = () => { tour.reset(); setActive(true); };

  // expose reset via global? Layout button handles separately; here just internal.
  void resetRoute;

  const r = rect;
  let top = r ? r.bottom + 8 : window.innerHeight / 2;
  let left = r ? Math.max(8, r.left) : window.innerWidth / 2;
  if (top + 160 > window.innerHeight) top = r ? Math.max(8, r.top - 170) : top;
  if (left + 320 > window.innerWidth) left = Math.max(8, window.innerWidth - 328);
  const cardStyle: React.CSSProperties = {
    position: 'fixed',
    top,
    left,
    zIndex: 10001,
    maxWidth: 320,
    ...(r ? {} : { transform: 'translate(-50%,-50%)' }),
  };

  return (
    <>
      <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 10000 }} onClick={skip} />
      {r && (
        <div
          style={{
            position: 'fixed',
            top: r.top - 4,
            left: r.left - 4,
            width: r.width + 8,
            height: r.height + 8,
            boxShadow: '0 0 0 9999px rgba(0,0,0,0.5)',
            border: '2px solid #fff',
            borderRadius: 4,
            zIndex: 10000,
            pointerEvents: 'none',
          }}
        />
      )}
      <div className="card p-3 shadow" style={cardStyle}>
        <div className="d-flex justify-content-between align-items-center mb-2">
          <strong>{step.title}</strong>
          <button className="btn btn-sm btn-link" onClick={skip} aria-label="Close">✕</button>
        </div>
        <p className="small mb-2">{step.description}</p>
        <div className="d-flex justify-content-between align-items-center">
          <span className="small text-muted">{tour.currentStep + 1} of {steps.length}</span>
          <div className="d-flex gap-2">
            <button className="btn btn-sm btn-outline-secondary" onClick={prev} disabled={tour.currentStep === 0}>Prev</button>
            <button className="btn btn-sm btn-outline-secondary" onClick={skip}>Skip</button>
            <button className="btn btn-sm btn-primary" onClick={next}>{tour.currentStep === steps.length - 1 ? 'Done' : 'Next'}</button>
          </div>
        </div>
      </div>
    </>
  );
}
