import React, { useState } from 'react';
import { AI_BOUNDARIES, BUSINESS_TIERS, TECH_STACK } from '../data/sparkData';

interface SparkRoadmapFooterProps {
  onBackToTop: () => void;
}

export const SparkRoadmapFooter: React.FC<SparkRoadmapFooterProps> = ({ onBackToTop }) => {
  const [activeTierId, setActiveTierId] = useState<string>(BUSINESS_TIERS[0].id);
  const selectedTier =
    BUSINESS_TIERS.find((t) => t.id === activeTierId) ?? BUSINESS_TIERS[0];

  return (
    <>
      {/* AI BOUNDARIES, TECH STACK & BUSINESS MODEL (bg-wall) */}
      <section className="mx-auto max-w-6xl px-6 py-28 md:px-12 md:py-36">
        {/* AI Transparency Block */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="rounded-2xl bg-cream p-8 text-ink lg:col-span-7 md:p-10">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-teal">
              Role of AI &amp; ML
            </p>
            <h2 className="mt-3 text-2xl font-bold tracking-[-0.02em] md:text-3xl">
              Personal and adaptive — never claiming to predict your future.
            </h2>

            <div className="mt-7 grid grid-cols-1 gap-5 sm:grid-cols-2">
              {AI_BOUNDARIES.does.map((item) => (
                <div key={item.title} className="border-t border-ink/15 pt-4">
                  <h3 className="text-base font-bold text-ink">{item.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-ink/75">{item.text}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-2xl bg-ink p-8 text-cream lg:col-span-5 md:p-10">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-wall">
                What AI does not do
              </p>
              <ul className="mt-5 space-y-4 text-sm leading-relaxed text-cream/85">
                {AI_BOUNDARIES.doesNot.map((rule) => (
                  <li key={rule} className="border-b border-cream/15 pb-3.5 last:border-b-0 last:pb-0">
                    {rule}
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-6 border-t border-cream/15 pt-5">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-cream/60">
                Smart Start
              </p>
              <p className="mt-2 text-sm leading-relaxed text-cream/85">
                Start with an existing LLM API and a curated mission library; introduce custom ML
                only after sufficient consented feedback.
              </p>
            </div>
          </div>
        </div>

        {/* Tech Stack Grid */}
        <div className="mt-16">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ink/80 md:text-sm">
            Technology Stack
          </p>
          <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {TECH_STACK.map((item) => (
              <div
                key={item.layer}
                className="card-lift rounded-2xl bg-cream p-6 text-ink md:p-7"
              >
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-teal">
                  {item.layer}
                </p>
                <h3 className="mt-2 text-xl font-bold tracking-[-0.02em] text-ink">{item.tech}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink/75">{item.purpose}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Business Model & Validation */}
        <div className="mt-16 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="flex flex-col justify-between rounded-2xl bg-sage p-8 text-cream lg:col-span-5 md:p-9">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-cream/75">
                Startup Validation
              </p>
              <h3 className="mt-3 text-2xl font-bold tracking-[-0.02em]">
                Measure repeat returns, not compliments.
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-cream/85">
                Start with 10–15 college students, run a volunteer mission pilot, and track
                onboarding completion, mission starts, reflection response rate, and repeat
                exploration.
              </p>
            </div>
            <p className="mt-6 border-t border-cream/20 pt-4 text-xs leading-relaxed text-cream/85">
              Validation rule: Look for evidence that students try the experience, find it useful,
              and choose to return.
            </p>
          </div>

          <div className="rounded-2xl bg-cream p-8 text-ink lg:col-span-7 md:p-9">
            <div className="flex flex-col justify-between gap-4 border-b border-ink/15 pb-5 sm:flex-row sm:items-center">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-teal">
                  Business Model
                </p>
                <h3 className="mt-1 text-xl font-bold text-ink">Measure value before pricing</h3>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {BUSINESS_TIERS.map((tier) => (
                  <button
                    key={tier.id}
                    type="button"
                    onClick={() => setActiveTierId(tier.id)}
                    className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      activeTierId === tier.id
                        ? 'bg-ink text-cream'
                        : 'bg-ink/10 text-ink hover:bg-ink/20'
                    }`}
                  >
                    {tier.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-6">
              <p className="text-xs font-semibold text-teal">{selectedTier.audience}</p>
              <p className="mt-2 text-base leading-relaxed text-ink">{selectedTier.summary}</p>
              <ul className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {selectedTier.included.map((line) => (
                  <li
                    key={line}
                    className="rounded-xl border border-ink/15 bg-white/75 px-4 py-3 text-sm text-ink/85"
                  >
                    {line}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* QUIET FOOTER (exact BriefReady style) */}
      <footer className="border-t border-ink/20 bg-cream text-ink">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-8 px-6 py-20 sm:flex-row sm:items-center md:px-12 md:py-24">
          <p className="max-w-2xl text-[clamp(1.75rem,3.6vw,2.75rem)] font-bold leading-tight tracking-[-0.03em]">
            Discover more by trying.
          </p>
          <button
            type="button"
            onClick={onBackToTop}
            style={{ '--sweep-bg': '#111314', '--sweep-ink': '#FBF7EE' } as React.CSSProperties}
            className="btn-sweep cursor-pointer rounded-full border-2 border-ink px-7 py-3.5 text-sm font-semibold tracking-wide text-ink md:text-base whitespace-nowrap shrink-0"
          >
            Back to top
          </button>
        </div>
      </footer>
    </>
  );
};
