import { useCallback, useEffect, useRef } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { HeroHandshakeCanvas } from './components/HeroHandshakeCanvas';
import { SparkEditorialSections } from './components/SparkEditorialSections';
import { InteractiveAppPreview } from './components/InteractiveAppPreview';
import { SparkRoadmapFooter } from './components/SparkRoadmapFooter';

gsap.registerPlugin(ScrollTrigger);

export default function App() {
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    let lenis: Lenis | null = null;
    let tickerCb: ((time: number) => void) | null = null;

    if (!mq.matches) {
      lenis = new Lenis({
        lerp: 0.1,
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

    const onOrientationChange = () => ScrollTrigger.refresh();
    window.addEventListener('orientationchange', onOrientationChange);
    document.fonts?.ready.then(() => {
      ScrollTrigger.refresh();
    });

    return () => {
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
      <HeroHandshakeCanvas />
      <main>
        <SparkEditorialSections />
        <InteractiveAppPreview />
        <SparkRoadmapFooter onBackToTop={handleBackToTop} />
      </main>
    </div>
  );
}
