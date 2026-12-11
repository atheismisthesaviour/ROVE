import React, { useState } from 'react';
import { ArrowRight, Plus, Send, Trash2 } from 'lucide-react';
import {
  CHAT_SCENARIOS,
  DEFAULT_INTEREST_NODES,
  SAMPLE_MISSIONS,
  type MissionItem,
} from '../data/sparkData';

type AppTab = 'chat' | 'map' | 'missions' | 'reflection';

interface InterestNode {
  id: string;
  label: string;
  status: string;
}

const STATUS_CYCLE = ['Curious · Active', 'Tried once', 'Explored · Enjoyed'] as const;

export const InteractiveAppPreview: React.FC = () => {
  const [activeTab, setActiveTab] = useState<AppTab>('chat');

  // Chat state
  const [selectedScenarioId, setSelectedScenarioId] = useState<string>(CHAT_SCENARIOS[0].id);
  const [customInput, setCustomInput] = useState('');
  const [customMessages, setCustomMessages] = useState<{ from: 'student' | 'spark'; text: string }[]>([]);

  // Interest Map state
  const [interestNodes, setInterestNodes] = useState<InterestNode[]>(DEFAULT_INTEREST_NODES);
  const [newInterestText, setNewInterestText] = useState('');

  // Missions state
  const [difficultyFilter, setDifficultyFilter] = useState<'All' | 'Starter' | 'Light Stretch'>('All');
  const [expandedMissionId, setExpandedMissionId] = useState<string>(SAMPLE_MISSIONS[0].id);
  const [activeMission, setActiveMission] = useState<MissionItem>(SAMPLE_MISSIONS[0]);

  // Reflection state
  const [enjoymentScore, setEnjoymentScore] = useState<number>(4);
  const [difficultyChoice, setDifficultyChoice] = useState<'Easy' | 'Balanced' | 'Challenging'>('Balanced');
  const [continueChoice, setContinueChoice] = useState<'Yes, go deeper' | 'Try adjacent field' | 'Switch topic'>('Yes, go deeper');
  const [reflectionNote, setReflectionNote] = useState('');
  const [submittedRecommendation, setSubmittedRecommendation] = useState<string | null>(null);

  const activeScenario =
    CHAT_SCENARIOS.find((s) => s.id === selectedScenarioId) ?? CHAT_SCENARIOS[0];

  const handleSelectScenario = (id: string) => {
    setSelectedScenarioId(id);
    setCustomMessages([]);
  };

  const handleSendCustomMessage = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customInput.trim();
    if (!trimmed) return;
    const reply = `Interesting thread around "${trimmed}". Want to try a 20-minute starter experiment exploring how it works in everyday campus life?`;
    setCustomMessages((prev) => [
      ...prev,
      { from: 'student', text: trimmed },
      { from: 'spark', text: reply },
    ]);
    setCustomInput('');
  };

  const handleAddInterest = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newInterestText.trim();
    if (!trimmed) return;
    setInterestNodes((prev) => [
      ...prev,
      { id: `${Date.now()}`, label: trimmed, status: 'Curious · Active' },
    ]);
    setNewInterestText('');
  };

  const handleCycleStatus = (id: string) => {
    setInterestNodes((prev) =>
      prev.map((node) => {
        if (node.id !== id) return node;
        const currentIdx = STATUS_CYCLE.indexOf(node.status as (typeof STATUS_CYCLE)[number]);
        const nextStatus = STATUS_CYCLE[(currentIdx + 1) % STATUS_CYCLE.length];
        return { ...node, status: nextStatus };
      })
    );
  };

  const handleRemoveInterest = (id: string) => {
    setInterestNodes((prev) => prev.filter((n) => n.id !== id));
  };

  const handleStartMission = (mission: MissionItem) => {
    setActiveMission(mission);
    setSubmittedRecommendation(null);
    setActiveTab('reflection');
  };

  const handleSubmitReflection = (e: React.FormEvent) => {
    e.preventDefault();
    if (continueChoice === 'Switch topic') {
      setSubmittedRecommendation(
        `Since "${activeMission.title}" felt less energizing, SPARK recommends switching tracks to a 25-minute Audio Explainer mission to test a different creative medium.`
      );
    } else if (enjoymentScore >= 4 && difficultyChoice === 'Easy') {
      setSubmittedRecommendation(
        `You enjoyed "${activeMission.title}" comfortably. Next step: try a Light Stretch mission in ${activeMission.domain} to test deeper problem-solving.`
      );
    } else {
      setSubmittedRecommendation(
        `Saved your reflection (${enjoymentScore}/5 enjoyment · ${difficultyChoice}). Next step: pair ${activeMission.domain} with a 20-minute campus observation experiment.`
      );
    }
  };

  const visibleMissions =
    difficultyFilter === 'All'
      ? SAMPLE_MISSIONS
      : SAMPLE_MISSIONS.filter((m) => m.difficulty === difficultyFilter);

  return (
    <section id="app-preview" className="border-t border-ink/15 bg-cream py-24 text-ink md:py-32">
      <div className="mx-auto max-w-6xl px-6 md:px-12">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-teal md:text-sm">
              What the actual app looks like
            </p>
            <h2 className="mt-2 text-[clamp(2rem,4.5vw,3.4rem)] font-bold leading-[1.02] tracking-[-0.03em] text-ink">
              Calm enough to use between classes.
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-ink/75 md:text-base">
            Click through all four live screens below — test the discovery chat, edit the Interest
            Map, inspect a 20-minute mission, and log a reflection.
          </p>
        </div>

        {/* App Frame in Cream / Ink / Teal / Sage */}
        <div className="mt-10 overflow-hidden rounded-2xl border border-ink/20 bg-white/60">
          <div className="flex flex-col justify-between gap-4 border-b border-ink/15 bg-ink px-6 py-4 text-cream sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <span className="font-display text-base font-bold tracking-tight">SPARK</span>
              <span aria-hidden="true" className="text-cream/40">
                /
              </span>
              <span className="text-xs text-cream/80">Your Discovery Space</span>
            </div>

            <div
              role="tablist"
              aria-label="SPARK app screens"
              className="flex flex-wrap items-center gap-1 rounded-full bg-cream/10 p-1"
            >
              {(
                [
                  { id: 'chat', label: '01 Chat' },
                  { id: 'map', label: '02 Interest Map' },
                  { id: 'missions', label: '03 Missions' },
                  { id: 'reflection', label: '04 Reflection' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors duration-150 whitespace-nowrap shrink-0 ${
                    activeTab === tab.id
                      ? 'bg-wall text-cream'
                      : 'text-cream/75 hover:text-cream'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="p-6 md:p-8">
            {/* TAB 1: CHAT */}
            {activeTab === 'chat' && (
              <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
                <div className="space-y-4 lg:col-span-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.12em] text-teal">
                    Try a student prompt
                  </p>
                  <div className="space-y-2.5">
                    {CHAT_SCENARIOS.map((sc) => (
                      <button
                        key={sc.id}
                        type="button"
                        onClick={() => handleSelectScenario(sc.id)}
                        className={`w-full cursor-pointer rounded-xl border p-4 text-left transition-colors duration-150 ${
                          selectedScenarioId === sc.id
                            ? 'border-ink bg-cream'
                            : 'border-ink/15 bg-white/80 hover:border-ink/40'
                        }`}
                      >
                        <p className="text-sm font-bold text-ink">{sc.promptLabel}</p>
                        <p className="mt-1 line-clamp-2 text-xs text-ink/70">
                          {sc.studentMessage}
                        </p>
                      </button>
                    ))}
                  </div>

                  <div className="rounded-xl border border-ink/15 bg-cream p-4">
                    <p className="text-xs font-semibold text-teal">Emerging threads spotted</p>
                    <p className="mt-2 text-xs leading-relaxed text-ink/80">
                      {activeScenario.detectedInterests.join(' · ')}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col justify-between rounded-xl border border-ink/15 bg-cream p-5 lg:col-span-8">
                  <div className="space-y-4">
                    <div className="border-b border-ink/15 pb-3 text-xs font-medium text-ink/60">
                      Today · Guided Discovery Conversation
                    </div>

                    <div className="rounded-xl border border-ink/15 bg-white p-4">
                      <p className="text-xs font-semibold text-teal">SPARK</p>
                      <p className="mt-1 text-sm text-ink">
                        Hey! What have you been curious about lately, and how much time do you have
                        today?
                      </p>
                    </div>

                    <div className="ml-auto max-w-xl rounded-xl bg-ink p-4 text-cream">
                      <p className="text-xs font-semibold text-wall">You</p>
                      <p className="mt-1 text-sm leading-relaxed">{activeScenario.studentMessage}</p>
                    </div>

                    <div className="rounded-xl border border-ink/15 bg-white p-4">
                      <p className="text-xs font-semibold text-teal">SPARK</p>
                      <p className="mt-1 text-sm leading-relaxed text-ink">
                        {activeScenario.sparkReply}
                      </p>
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-ink/10 pt-3">
                        <span className="text-xs font-medium text-ink/70">
                          Suggested: {activeScenario.suggestedMission}
                        </span>
                        <button
                          type="button"
                          onClick={() => setActiveTab('missions')}
                          className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-teal hover:text-ink whitespace-nowrap shrink-0"
                        >
                          <span>Inspect Mission</span>
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    {customMessages.map((msg, idx) => (
                      <div
                        key={idx}
                        className={
                          msg.from === 'student'
                            ? 'ml-auto max-w-xl rounded-xl bg-ink p-4 text-cream'
                            : 'rounded-xl border border-ink/15 bg-white p-4'
                        }
                      >
                        <p
                          className={`text-xs font-semibold ${
                            msg.from === 'student' ? 'text-wall' : 'text-teal'
                          }`}
                        >
                          {msg.from === 'student' ? 'You' : 'SPARK'}
                        </p>
                        <p className="mt-1 text-sm leading-relaxed">{msg.text}</p>
                      </div>
                    ))}
                  </div>

                  <form
                    onSubmit={handleSendCustomMessage}
                    className="mt-5 flex items-center gap-2 border-t border-ink/15 pt-4"
                  >
                    <input
                      type="text"
                      value={customInput}
                      onChange={(e) => setCustomInput(e.target.value)}
                      placeholder="Type a curiosity (e.g., robotics, filmmaking, design)..."
                      aria-label="Type your curiosity"
                      className="min-w-0 flex-1 rounded-full border border-ink/25 bg-white px-4 py-2.5 text-sm text-ink placeholder:text-ink/45 focus:border-ink focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-cream transition-colors hover:bg-teal whitespace-nowrap shrink-0"
                    >
                      <span>Send</span>
                      <Send className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </form>
                </div>
              </div>
            )}

            {/* TAB 2: EDITABLE INTEREST MAP */}
            {activeTab === 'map' && (
              <div className="space-y-6">
                <div className="flex flex-col justify-between gap-4 border-b border-ink/15 pb-5 md:flex-row md:items-center">
                  <div>
                    <h3 className="text-xl font-bold text-ink">Editable Interest Map</h3>
                    <p className="mt-1 text-sm text-ink/75">
                      Nothing is fixed. Update stage, add a new curiosity, or remove any item.
                    </p>
                  </div>

                  <form onSubmit={handleAddInterest} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={newInterestText}
                      onChange={(e) => setNewInterestText(e.target.value)}
                      placeholder="Add curiosity..."
                      aria-label="Add new curiosity to Interest Map"
                      className="w-48 rounded-full border border-ink/25 bg-white px-4 py-2 text-sm text-ink focus:border-ink focus:outline-none sm:w-56"
                    />
                    <button
                      type="submit"
                      className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-ink px-4 py-2 text-sm font-semibold text-cream hover:bg-teal whitespace-nowrap shrink-0"
                    >
                      <Plus className="h-4 w-4" aria-hidden="true" />
                      <span>Add</span>
                    </button>
                  </form>
                </div>

                {interestNodes.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-ink/25 p-10 text-center text-sm text-ink/60">
                    Your Interest Map is clear. Add a curiosity above whenever you are ready.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {interestNodes.map((node) => (
                      <div
                        key={node.id}
                        className="flex flex-col justify-between rounded-xl border border-ink/15 bg-cream p-5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-xs font-semibold text-teal">{node.status}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveInterest(node.id)}
                            aria-label={`Remove ${node.label}`}
                            className="cursor-pointer rounded p-1 text-ink/45 transition-colors hover:bg-ink/10 hover:text-ink"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                        <p className="mt-3 text-lg font-bold text-ink">{node.label}</p>
                        <button
                          type="button"
                          onClick={() => handleCycleStatus(node.id)}
                          className="mt-4 cursor-pointer self-start text-xs font-semibold text-ink/75 underline underline-offset-4 hover:text-ink"
                        >
                          Update stage
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB 3: MISSIONS */}
            {activeTab === 'missions' && (
              <div className="space-y-6">
                <div className="flex flex-col justify-between gap-4 border-b border-ink/15 pb-5 sm:flex-row sm:items-center">
                  <div>
                    <h3 className="text-xl font-bold text-ink">Exploration Missions</h3>
                    <p className="mt-1 text-sm text-ink/75">
                      Small activities with estimated time, difficulty, and one clear first step.
                    </p>
                  </div>

                  <div className="inline-flex items-center gap-1 rounded-full border border-ink/15 bg-cream p-1 self-start">
                    {(['All', 'Starter', 'Light Stretch'] as const).map((level) => (
                      <button
                        key={level}
                        type="button"
                        onClick={() => setDifficultyFilter(level)}
                        className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                          difficultyFilter === level
                            ? 'bg-ink text-cream'
                            : 'text-ink/70 hover:text-ink'
                        }`}
                      >
                        {level}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {visibleMissions.map((mission) => {
                    const isExpanded = expandedMissionId === mission.id;
                    return (
                      <div
                        key={mission.id}
                        className="flex flex-col justify-between rounded-xl border border-ink/15 bg-cream p-6"
                      >
                        <div>
                          <div className="flex items-center gap-2 text-xs font-semibold text-teal">
                            <span>{mission.domain}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">{mission.duration}</span>
                            <span aria-hidden="true">·</span>
                            <span>{mission.difficulty}</span>
                          </div>

                          <h4 className="mt-2.5 text-lg font-bold text-ink">{mission.title}</h4>

                          {isExpanded ? (
                            <div className="mt-4 space-y-3 border-t border-ink/15 pt-3 text-sm text-ink/80">
                              <p>
                                <strong className="font-semibold text-ink">First step:</strong>{' '}
                                {mission.firstStep}
                              </p>
                              <p>
                                <strong className="font-semibold text-ink">Why try:</strong>{' '}
                                {mission.whyTry}
                              </p>
                            </div>
                          ) : (
                            <p className="mt-2 text-sm text-ink/75">{mission.whyTry}</p>
                          )}
                        </div>

                        <div className="mt-5 flex items-center justify-between gap-3 border-t border-ink/15 pt-4">
                          <button
                            type="button"
                            onClick={() => setExpandedMissionId(isExpanded ? '' : mission.id)}
                            className="cursor-pointer text-xs font-semibold text-ink/75 hover:text-ink"
                          >
                            {isExpanded ? 'Hide first step' : 'Show first step'}
                          </button>

                          <button
                            type="button"
                            onClick={() => handleStartMission(mission)}
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-xs font-semibold text-cream transition-colors hover:bg-sage whitespace-nowrap shrink-0"
                          >
                            <span>Log Reflection</span>
                            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* TAB 4: REFLECTION */}
            {activeTab === 'reflection' && (
              <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
                <form onSubmit={handleSubmitReflection} className="space-y-6 lg:col-span-7">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.12em] text-teal">
                      Post-Activity Check-In · {activeMission.title}
                    </p>
                    <h3 className="mt-1 text-xl font-bold text-ink">
                      How did that 20-minute experiment feel?
                    </h3>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-ink/80">
                      1. Enjoyment level (1 = low, 5 = energizing)
                    </label>
                    <div className="mt-2 flex gap-2">
                      {[1, 2, 3, 4, 5].map((num) => (
                        <button
                          key={num}
                          type="button"
                          onClick={() => setEnjoymentScore(num)}
                          className={`h-10 w-11 cursor-pointer rounded-lg border font-mono text-sm font-semibold tabular-nums transition-colors ${
                            enjoymentScore === num
                              ? 'border-ink bg-ink text-cream'
                              : 'border-ink/25 bg-white text-ink hover:border-ink'
                          }`}
                        >
                          {num}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-ink/80">
                      2. Difficulty pace
                    </label>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {(['Easy', 'Balanced', 'Challenging'] as const).map((diff) => (
                        <button
                          key={diff}
                          type="button"
                          onClick={() => setDifficultyChoice(diff)}
                          className={`cursor-pointer rounded-full border px-4 py-2 text-xs font-semibold transition-colors ${
                            difficultyChoice === diff
                              ? 'border-teal bg-teal text-cream'
                              : 'border-ink/25 bg-white text-ink hover:border-ink'
                          }`}
                        >
                          {diff}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-ink/80">
                      3. Would you explore more?
                    </label>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {(['Yes, go deeper', 'Try adjacent field', 'Switch topic'] as const).map(
                        (opt) => (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => setContinueChoice(opt)}
                            className={`cursor-pointer rounded-full border px-4 py-2 text-xs font-semibold transition-colors ${
                              continueChoice === opt
                                ? 'border-ink bg-ink text-cream'
                                : 'border-ink/25 bg-white text-ink hover:border-ink'
                            }`}
                          >
                            {opt}
                          </button>
                        )
                      )}
                    </div>
                  </div>

                  <div>
                    <label htmlFor="reflection-note" className="block text-xs font-semibold text-ink/80">
                      One quick takeaway (optional)
                    </label>
                    <input
                      id="reflection-note"
                      type="text"
                      value={reflectionNote}
                      onChange={(e) => setReflectionNote(e.target.value)}
                      placeholder="e.g., Liked sketching the layout..."
                      className="mt-2 w-full rounded-full border border-ink/25 bg-white px-4 py-2.5 text-sm text-ink focus:border-ink focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    className="cursor-pointer rounded-full bg-ink px-6 py-2.5 text-sm font-semibold text-cream transition-colors hover:bg-teal whitespace-nowrap shrink-0"
                  >
                    Generate Next Step
                  </button>
                </form>

                <div className="flex flex-col justify-between rounded-2xl bg-ink p-6 text-cream lg:col-span-5">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.14em] text-wall">
                      Next Recommendation
                    </p>
                    {submittedRecommendation ? (
                      <div className="mt-4 space-y-3">
                        <p className="text-sm font-semibold text-cream">Reflection recorded</p>
                        <p className="text-sm leading-relaxed text-cream/85">
                          {submittedRecommendation}
                        </p>
                        {reflectionNote.trim() && (
                          <p className="border-t border-cream/15 pt-3 text-xs text-cream/70">
                            Your note: &ldquo;{reflectionNote.trim()}&rdquo;
                          </p>
                        )}
                      </div>
                    ) : (
                      <p className="mt-4 text-sm leading-relaxed text-cream/80">
                        Complete the 3-question check-in to see how SPARK converts your honest
                        feedback into one sensible next mission.
                      </p>
                    )}
                  </div>

                  <div className="mt-6 border-t border-cream/15 pt-4 text-xs text-cream/60">
                    Mobile-first · No public ranking · Optional recommendations
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
