import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { MVP_STEPS } from '../data/sparkData';

gsap.registerPlugin(ScrollTrigger);

const STAGE_CARDS = [
  {
    label: '01 · Understand',
    badgeClass: 'bg-sage text-cream',
    highlightColor: '#dce6dd',
    quote: '"What have you been curious about lately?"',
    outcome: 'Natural chat around pace & time',
  },
  {
    label: '02 · Suggest',
    badgeClass: 'bg-teal text-cream',
    highlightColor: '#d7e5e4',
    quote: '"Try one 20-minute rover card sketch"',
    outcome: 'Clear reason why it fits',
  },
  {
    label: '03 · Experiment',
    badgeClass: 'bg-ink text-cream',
    highlightColor: '#e7e1d4',
    quote: '"Build a tiny first version at your pace"',
    outcome: 'Low-pressure starter action',
  },
  {
    label: '04 · Learn & Adapt',
    badgeClass: 'bg-wall text-cream',
    highlightColor: '#f5ddd4',
    quote: '"What felt energizing or difficult?"',
    outcome: 'Updates your Interest Map',
  },
];

const READ_ROWS = [
  {
    phrase: '"I like technology, space and designing things"',
    label: 'Interest Map',
    badgeClass: 'bg-sage text-cream',
    highlightColor: '#dce6dd',
  },
  {
    phrase: '"but I have never tried building anything"',
    label: '20-Min Mission',
    badgeClass: 'bg-teal text-cream',
    highlightColor: '#d7e5e4',
  },
  {
    phrase: '"and I only have 20 minutes between classes"',
    label: 'Realistic Scope',
    badgeClass: 'bg-cream text-ink border border-ink/25',
    highlightColor: '#efe6d5',
  },
];

function WordReveal({
  text,
  className = '',
  as: Tag = 'h2',
}: {
  text: string;
  className?: string;
  as?: 'h2' | 'p';
}) {
  const words = text.split(' ');
  return (
    <Tag className={className} data-reveal-words="true" aria-label={text}>
      {words.map((word, idx) => (
        <React.Fragment key={`${word}-${idx}`}>
          <span className="word-mask" aria-hidden="true">
            <span className="word-inner">{word}</span>
          </span>
          {idx < words.length - 1 ? ' ' : null}
        </React.Fragment>
      ))}
    </Tag>
  );
}

export const SparkEditorialSections: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const trackSectionRef = useRef<HTMLElement>(null);
  const trackViewportRef = useRef<HTMLDivElement>(null);
  const trackListRef = useRef<HTMLOListElement>(null);

  const [activeCard, setActiveCard] = useState<number | null>(null);
  const [activeRow, setActiveRow] = useState<number | null>(null);

  useEffect(() => {
    const root = containerRef.current;
    if (!root) return;

    const reducedMq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const touchMq = window.matchMedia('(hover: none)');
    const mm = gsap.matchMedia();

    const ctx = gsap.context(() => {
      // Word mask reveal animations
      gsap.utils.toArray<HTMLElement>('[data-reveal-words]').forEach((el) => {
        const words = el.querySelectorAll('.word-inner');
        if (words.length === 0) return;

        if (reducedMq.matches) {
          gsap.fromTo(
            el,
            { opacity: 0 },
            {
              opacity: 1,
              duration: 0.35,
              ease: 'power1.out',
              scrollTrigger: { trigger: el, start: 'top 90%', once: true },
            }
          );
        } else {
          gsap.fromTo(
            words,
            { yPercent: 115, rotate: 4, opacity: 0 },
            {
              yPercent: 0,
              rotate: 0,
              opacity: 1,
              stagger: 0.08,
              ease: 'power2.out',
              // Words follow the scroll, in both directions
              scrollTrigger: { trigger: el, start: 'clamp(top 92%)', end: 'clamp(top 60%)', scrub: 0.6 },
            }
          );
        }
      });

      // Highlight read rows
      gsap.utils.toArray<HTMLElement>('[data-read-row]').forEach((row, idx) => {
        if (reducedMq.matches) {
          gsap.fromTo(
            row,
            { opacity: 0 },
            {
              opacity: 1,
              duration: 0.3,
              scrollTrigger: { trigger: row, start: 'top 90%', once: true },
            }
          );
          row.classList.add('is-active');
          return;
        }

        gsap.fromTo(
          row,
          { x: idx % 2 ? 32 : -32, y: 24, opacity: 0 },
          {
            x: 0,
            y: 0,
            opacity: 1,
            duration: 0.6,
            delay: 0.06 * (idx % 3),
            ease: 'power3.out',
            scrollTrigger: {
              trigger: row,
              start: 'top 84%',
              once: true,
              onEnter: () => row.classList.add('is-active'),
            },
          }
        );
      });

      // Touch device auto-highlight
      if (touchMq.matches) {
        gsap.utils.toArray<HTMLElement>('[data-touch-highlight]').forEach((card) => {
          ScrollTrigger.create({
            trigger: card,
            start: 'top 78%',
            end: 'bottom 25%',
            onEnter: () => card.classList.add('is-active'),
            onLeaveBack: () => card.classList.remove('is-active'),
          });
        });
      }

      // Parallax chips & numbers
      mm.add(
        {
          isDesktop: '(min-width: 768px) and (prefers-reduced-motion: no-preference)',
          isMobile: '(max-width: 767px) and (prefers-reduced-motion: no-preference)',
        },
        (context) => {
          const isMobile = context.conditions?.isMobile ?? false;
          const factor = isMobile ? 0.4 : 1;

          gsap.utils.toArray<HTMLElement>('[data-parallax]').forEach((el) => {
            const val = Number(el.dataset.parallax || 0) * factor;
            if (!val) return;
            gsap.fromTo(
              el,
              { y: -val },
              {
                y: val,
                ease: 'none',
                scrollTrigger: {
                  trigger: el,
                  start: 'top bottom',
                  end: 'bottom top',
                  scrub: 0.8,
                },
              }
            );
          });
        }
      );

      // Horizontal pinned workflow track on desktop (just like BriefReady 01 Paste -> 07 Send)
      mm.add('(min-width: 768px) and (prefers-reduced-motion: no-preference)', () => {
        const sectionEl = trackSectionRef.current;
        const viewportEl = trackViewportRef.current;
        const listEl = trackListRef.current;
        if (!sectionEl || !viewportEl || !listEl) return;

        const getDistance = () => Math.max(0, listEl.scrollWidth - viewportEl.clientWidth);
        if (getDistance() <= 8) return;

        const track = gsap.to(listEl, {
          x: () => -getDistance(),
          ease: 'none',
          scrollTrigger: {
            trigger: sectionEl,
            start: 'top top',
            end: () => `+=${Math.max(520, 1.15 * getDistance())}`,
            pin: true,
            scrub: 0.8,
            anticipatePin: 1,
            invalidateOnRefresh: true,
          },
        });

        // Each card grows into focus as it enters from the right
        gsap.utils.toArray<HTMLElement>(listEl.children).forEach((card) => {
          gsap.fromTo(
            card,
            { scale: 0.9, opacity: 0.4 },
            {
              scale: 1,
              opacity: 1,
              ease: 'none',
              scrollTrigger: {
                trigger: card,
                containerAnimation: track,
                start: 'left 98%',
                end: 'left 70%',
                scrub: true,
              },
            }
          );
        });
      });
    }, root);

    return () => {
      mm.revert();
      ctx.revert();
    };
  }, []);

  return (
    <div ref={containerRef}>
      {/* SECTION 2: FLOATING PARALLAX QUESTIONS + KINETIC HEADLINE (bg-wall) */}
      <section
        aria-labelledby="problem-heading"
        className="relative mx-auto flex min-h-[75svh] max-w-6xl flex-col justify-center px-6 py-28 md:px-12 md:py-40"
      >
        <div className="mb-8 flex flex-wrap gap-3 md:mb-10 md:gap-4">
          <span
            data-parallax="-14"
            className="card-lift inline-block rounded-full bg-cream px-4 py-2 text-sm font-medium text-ink md:text-base"
          >
            Too many choices?
          </span>
          <span
            data-parallax="18"
            className="card-lift inline-block rounded-full bg-teal px-4 py-2 text-sm font-medium text-cream md:ml-8 md:text-base"
          >
            Generic guidance?
          </span>
        </div>

        <div data-parallax="-10" className="max-w-4xl">
          <WordReveal
            as="h2"
            text="Find what genuinely excites you."
            className="text-[clamp(2.4rem,6.5vw,5.25rem)] font-bold leading-[0.98] tracking-[-0.03em] text-ink"
          />
        </div>

        <div className="mt-8 flex justify-start md:mt-10 md:justify-end">
          <span
            data-parallax="16"
            className="card-lift inline-block rounded-full bg-sage px-4 py-2 text-sm font-medium text-cream md:text-base"
          >
            Without guessing.
          </span>
        </div>
      </section>

      {/* SECTION 3: EVIDENCE / CORE GAP (bg-cream) */}
      <section aria-labelledby="evidence-heading" className="border-t border-ink/15 bg-cream text-ink">
        <div className="mx-auto flex max-w-6xl flex-col gap-12 px-6 py-28 md:gap-16 md:px-12 md:py-40">
          <p
            id="evidence-heading"
            className="text-xs font-semibold uppercase tracking-[0.14em] text-teal md:text-sm"
          >
            Why college students get stuck
          </p>

          <div className="grid grid-cols-1 gap-12 md:grid-cols-2 md:gap-16">
            <div data-parallax="-16" className="flex flex-col gap-3">
              <p className="text-[clamp(2.4rem,5.5vw,4.25rem)] font-bold leading-[0.98] tracking-[-0.03em] tabular-nums">
                01<span className="font-medium">: fear of starting</span>
              </p>
              <p className="max-w-md text-base leading-relaxed text-ink/75 md:text-lg">
                Lack of prior experience makes even a small first attempt feel intimidating.
              </p>
            </div>

            <div data-parallax="16" className="flex flex-col gap-3">
              <p className="text-[clamp(2.4rem,5.5vw,4.25rem)] font-bold leading-[0.98] tracking-[-0.03em] tabular-nums">
                02<span className="font-medium">: no continuous support</span>
              </p>
              <p className="max-w-md text-base leading-relaxed text-ink/75 md:text-lg">
                A one-time test or quiz rarely helps a student explore, reflect, and adjust over
                time.
              </p>
            </div>
          </div>

          <p className="max-w-3xl text-lg font-semibold leading-snug tracking-[-0.015em] text-ink md:text-2xl">
            We do not tell students who they should become. We help them discover what they could
            become.
          </p>
        </div>
      </section>

      {/* SECTION 4: FOUR-STAGE LOOP CARDS (bg-wall) */}
      <section aria-label="Four discovery stages" className="mx-auto max-w-6xl px-6 py-28 md:px-12 md:py-40">
        <div className="mb-10 max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ink/80 md:text-sm">
            The Discovery Loop
          </p>
          <h2 className="mt-2 text-[clamp(2rem,4.5vw,3.4rem)] font-bold leading-[1.02] tracking-[-0.03em] text-ink">
            Four steps, not a fixed career test.
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
          {STAGE_CARDS.map((card, i) => {
            const isOpen = activeCard === i;
            return (
              <article
                key={card.label}
                data-touch-highlight="true"
                data-parallax={i % 2 === 1 ? '14' : '-10'}
                onClick={() => setActiveCard(isOpen ? null : i)}
                className={`group card-lift flex min-h-[260px] cursor-pointer flex-col justify-between rounded-2xl bg-cream p-7 text-ink md:min-h-[300px] ${
                  isOpen ? 'is-active' : ''
                }`}
              >
                <div>
                  <span
                    className={`inline-block rounded-full px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.1em] ${card.badgeClass}`}
                  >
                    {card.label}
                  </span>
                </div>

                <p className="my-7 text-[clamp(1.25rem,2vw,1.6rem)] font-semibold leading-snug tracking-[-0.02em]">
                  <span
                    className="quote-highlight-bar"
                    style={{ '--highlight-color': card.highlightColor } as React.CSSProperties}
                  >
                    {card.quote}
                  </span>
                </p>

                <p className="text-sm font-medium text-ink/80 md:text-base">→ {card.outcome}</p>
              </article>
            );
          })}
        </div>
      </section>

      {/* SECTION 5: HOW SPARK READS A STUDENT MESSAGE (bg-cream) */}
      <section aria-label="How SPARK interprets curiosity" className="border-t border-ink/15 bg-cream text-ink">
        <div className="mx-auto flex max-w-6xl flex-col gap-10 px-6 py-28 md:gap-14 md:px-12 md:py-40">
          {READ_ROWS.map((row, idx) => {
            const isOpen = activeRow === idx;
            return (
              <div
                key={row.phrase}
                data-read-row="true"
                onClick={() => setActiveRow(isOpen ? null : idx)}
                className={`group flex cursor-pointer flex-col items-start justify-between gap-4 border-b border-ink/15 pb-8 last:border-b-0 last:pb-0 md:flex-row md:items-center md:gap-8 md:pb-10 ${
                  isOpen ? 'is-active' : ''
                }`}
              >
                <p className="text-[clamp(1.5rem,3.4vw,2.75rem)] font-bold leading-tight tracking-[-0.025em]">
                  <span
                    className="quote-highlight-bar"
                    style={{ '--highlight-color': row.highlightColor } as React.CSSProperties}
                  >
                    {row.phrase}
                  </span>
                </p>

                <div className="flex shrink-0 items-center gap-3">
                  <span aria-hidden="true" className="text-lg font-medium text-ink/50">
                    →
                  </span>
                  <span
                    className={`inline-block rounded-full px-4 py-1.5 text-sm font-semibold tracking-wide ${row.badgeClass}`}
                  >
                    {row.label}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* SECTION 6: HORIZONTAL PINNED MVP WORKFLOW (bg-wall) */}
      <section
        ref={trackSectionRef}
        aria-label="SPARK MVP workflow"
        className="relative overflow-hidden bg-wall text-ink md:flex md:h-[100svh] md:items-center"
      >
        <div
          ref={trackViewportRef}
          className="mx-auto w-full max-w-none overflow-hidden px-6 py-24 md:px-0 md:py-0"
        >
          <ol
            ref={trackListRef}
            className="flex flex-col gap-5 md:w-max md:flex-row md:items-stretch md:gap-7 md:px-12"
          >
            {MVP_STEPS.map((step) => (
              <li
                key={step.number}
                className="card-lift flex w-full flex-col justify-between rounded-2xl bg-cream p-8 text-ink md:min-h-[340px] md:w-[360px] md:shrink-0 md:p-9"
              >
                <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-[0.14em] text-teal">
                  <span>Step {step.number}</span>
                  <span>MVP Scope</span>
                </div>
                <div className="my-6">
                  <h3 className="text-2xl font-bold tracking-[-0.02em] text-ink md:text-3xl">
                    {step.title}
                  </h3>
                  <p className="mt-3 text-base leading-relaxed text-ink/80">{step.description}</p>
                </div>
                <span className="text-xs font-semibold uppercase tracking-[0.12em] text-ink/50">
                  {step.number} / 06
                </span>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </div>
  );
};
