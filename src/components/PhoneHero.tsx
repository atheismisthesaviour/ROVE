import { useEffect, useRef, useState } from 'react';

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const ease = (v: number) => v * v * (3 - 2 * v);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** Placeholder character. To use your own art, add public/hero/kid.png (transparent PNG). */
function Kid() {
  const [custom, setCustom] = useState(true);
  if (custom)
    return <img src="/hero/kid.png" alt="" onError={() => setCustom(false)} className="h-full w-full object-contain object-bottom" />;
  return (
    <svg viewBox="0 0 400 500" className="h-full w-full" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
      <path d="M60 500c0-150 45-235 140-235s140 85 140 235z" fill="#3f6f8f" />
      <path d="M145 280q55 55 110 0l-15-20h-80z" fill="#f2b134" />
      <circle cx="200" cy="165" r="100" fill="#d99a70" />
      <path d="M98 160C85 55 170 35 240 55c55 10 80 55 62 115-20-45-55-62-85-70-30 30-75 45-119 60z" fill="#3a241c" />
      <circle cx="165" cy="180" r="10" fill="#1f1613" />
      <circle cx="235" cy="180" r="10" fill="#1f1613" />
      <path d="M165 220q35 30 70 0" stroke="#1f1613" strokeWidth="7" fill="none" strokeLinecap="round" />
    </svg>
  );
}

export default function PhoneHero() {
  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const kid = useRef<HTMLDivElement>(null);
  const phone = useRef<HTMLDivElement>(null);
  const back = useRef<HTMLDivElement>(null);
  const screen = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const caption = useRef<HTMLParagraphElement>(null);
  const [live, setLive] = useState(false);

  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const s = section.current!;
      const vw = document.documentElement.clientWidth;
      const vh = window.innerHeight;
      const p = clamp(-s.getBoundingClientRect().top / (s.offsetHeight - vh));
      const show = ease(clamp(p / 0.25)); // phone turns towards the viewer
      const zoom = ease(clamp((p - 0.72) / 0.26)); // screen fills the window
      const baseH = Math.min(vh * 0.48, 460);
      const baseW = baseH * 0.49;
      const w = mix(baseW, vw, zoom);
      const h = mix(baseH, vh, zoom);
      const ph = phone.current!;
      ph.style.width = `${w}px`;
      ph.style.height = `${h}px`;
      ph.style.top = `${mix(vh * 0.75, vh * 0.5, Math.max(zoom, 0))}px`;
      ph.style.transform = `translate(-50%,-50%) scale(${mix(mix(0.6, 1, show), 1, zoom)}) rotate(${mix(-14, 0, show)}deg)`;
      ph.style.borderRadius = `${mix(38, 0, zoom)}px`;
      ph.style.padding = `${mix(10, 0, zoom)}px`;
      ph.style.setProperty('--hands', String(1 - clamp(zoom * 4)));
      back.current!.style.opacity = String(1 - clamp((p - 0.1) / 0.14));
      // The iframe is laid out at a real device width, then scaled into the phone.
      const k = mix((baseW - 20) / 390, 1, zoom);
      const f = frame.current!;
      f.style.width = `${(w - mix(20, 0, zoom)) / k}px`;
      f.style.height = `${(h - mix(20, 0, zoom)) / k}px`;
      f.style.transform = `scale(${k})`;
      screen.current!.style.borderRadius = `${mix(28, 0, zoom)}px`;
      // Browse the site inside the phone, then return to its top before zooming.
      const doc = f.contentDocument?.documentElement;
      if (doc && ph.dataset.live !== 'true') {
        const browse = p < 0.55 ? ease(clamp((p - 0.3) / 0.25)) : 1 - ease(clamp((p - 0.57) / 0.14));
        f.contentWindow!.scrollTo(0, browse * (doc.scrollHeight - f.clientHeight));
      }
      kid.current!.style.transform = `translateX(-50%) scale(${mix(1, 1.8, zoom)})`;
      kid.current!.style.opacity = String(1 - zoom);
      caption.current!.style.opacity = String(1 - clamp(zoom * 3));
      caption.current!.textContent = p < 0.25 ? 'Scroll. There is something to show you.' : 'This is ROVE, running live.';
      stage.current!.style.visibility = p >= 1 ? 'hidden' : 'visible';
      if (p < 0.2 || p > 0.72) setLive(false);
    };
    const queue = () => { if (!raf) raf = requestAnimationFrame(update); };
    const f = frame.current!;
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    f.addEventListener('load', queue);
    update();
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', queue);
      window.removeEventListener('resize', queue);
      f.removeEventListener('load', queue);
    };
  }, []);

  return (
    <section ref={section} aria-label="ROVE on a phone" className="relative h-[450vh] -mb-[100vh] z-40">
      <div ref={stage} className="sticky top-0 h-screen overflow-hidden bg-wall">
        <p ref={caption} className="absolute inset-x-0 top-[8vh] px-6 text-center text-2xl font-bold md:text-4xl" />
        <div ref={kid} className="absolute bottom-0 left-1/2 h-[84vh] w-[min(90vw,600px)]"><Kid /></div>
        <div ref={phone} data-live={live} className="absolute left-1/2 box-border bg-[#17171a] shadow-2xl">
          <div ref={screen} className="relative h-full w-full overflow-hidden bg-white">
            <iframe ref={frame} src="/?embed" title="ROVE website preview" tabIndex={live ? 0 : -1}
              className="origin-top-left border-0" style={{ pointerEvents: live ? 'auto' : 'none' }} />
          </div>
          <div ref={back} className="pointer-events-none absolute inset-0 rounded-[inherit] bg-[#2b2b30]">
            <span className="absolute left-4 top-4 h-14 w-14 rounded-2xl border-8 border-[#111] bg-[#444]" />
          </div>
          {['-left-6', '-right-6'].map((side) => (
            <span key={side} aria-hidden="true" style={{ opacity: 'var(--hands)' }}
              className={`pointer-events-none absolute bottom-[14%] ${side} h-24 w-11 rounded-full bg-[#d99a70] shadow-lg`} />
          ))}
        </div>
        <button type="button" onClick={() => setLive((v) => !v)}
          className="absolute bottom-5 right-5 z-10 rounded-full bg-ink px-5 py-3 text-sm font-semibold text-wall">
          {live ? 'Done' : 'Use the phone'}
        </button>
      </div>
    </section>
  );
}
