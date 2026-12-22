import PhoneHero from './components/PhoneHero';
import { useCallback, useEffect, useRef } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { HeroHandshakeCanvas } from './components/HeroHandshakeCanvas';
import { SparkEditorialSections } from './components/SparkEditorialSections';
import { InteractiveAppPreview } from './components/InteractiveAppPreview';
import { SparkRoadmapFooter } from './components/SparkRoadmapFooter';

gsap.registerPlugin(ScrollTrigger);

// The copy of the site running inside the phone
const embedded = new URLSearchParams(window.location.search).has('embed');

export default function App() {
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    let lenis: Lenis | null = null;
    let tickerCb: ((time: number) => void) | null = null;

    if (!mq.matches && !embedded) {
      lenis = new Lenis({
        lerp: 0.085,
        wheelMultiplier: 0.95,
        smoothWheel: true,
      });
      lenisRef.current = lenis;
      lenis.on('scroll', ScrollTrigger.update);

      tickerCb = (time: number) => {
        lenis?.raf(time * 1000);
      };
      gsap.ticker.add(tickerCb);
      gsap.ticker.lagSmoothing(0);
    }

    // Thin reading-progress bar at the top of the page
    const bar = document.createElement('div');
    bar.setAttribute('aria-hidden', 'true');
    bar.style.cssText =
      'position:fixed;top:0;left:0;width:100%;height:3px;z-index:100;pointer-events:none;background:currentColor;transform-origin:0 50%;transform:scaleX(0)';
    document.body.appendChild(bar);
    const progress = ScrollTrigger.create({
      start: 0,
      end: 'max',
      onUpdate: (self) => gsap.set(bar, { scaleX: self.progress }),
    });

    const onOrientationChange = () => ScrollTrigger.refresh();
    window.addEventListener('orientationchange', onOrientationChange);
    document.fonts?.ready.then(() => {
      ScrollTrigger.refresh();
    });

    return () => {
      progress.kill();
      bar.remove();
      window.removeEventListener('orientationchange', onOrientationChange);
      if (tickerCb) gsap.ticker.remove(tickerCb);
      lenis?.destroy();
      lenisRef.current = null;
    };
  }, []);

  const handleBackToTop = useCallback(() => {
    if (lenisRef.current) {
      lenisRef.current.scrollTo(0, { duration: 1.1 });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  return (
    <div className="min-h-[100svh] bg-wall text-ink">
      {!embedded && !window.matchMedia('(prefers-reduced-motion: reduce)').matches && <PhoneHero />}
      <HeroHandshakeCanvas />
      <main>
        <SparkEditorialSections />
        <InteractiveAppPreview />
        <SparkRoadmapFooter onBackToTop={handleBackToTop} />
      </main>
    </div>
  );
}
