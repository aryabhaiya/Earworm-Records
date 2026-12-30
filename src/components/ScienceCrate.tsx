import { CheckCircle2, Play, RotateCw, Sparkles } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { audioEngine } from '../lib/audio';
import { SCIENCE_SLEEVES } from '../lib/constants';

const RIFF_NOTE_LABELS = ['C', 'E', 'G', 'A', 'F', 'A', 'B', 'C'] as const;

export function ScienceCrate() {
  const [flippedIds, setFlippedIds] = useState<Record<string, boolean>>({});
  const [riffState, setRiffState] = useState<'idle' | 'playing' | 'hanging' | 'resolved'>('idle');
  const [activeNoteIdx, setActiveNoteIdx] = useState<number>(-1);
  const stopRiffRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      if (stopRiffRef.current) {
        stopRiffRef.current();
      }
    };
  }, []);

  const toggleFlip = (id: string) => {
    setFlippedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handlePlayUnfinishedRiff = () => {
    if (stopRiffRef.current) {
      stopRiffRef.current();
      stopRiffRef.current = null;
    }
    setRiffState('playing');
    setActiveNoteIdx(0);
    stopRiffRef.current = audioEngine.playUnfinishedRiff(
      (stepIdx) => setActiveNoteIdx(stepIdx),
      () => {
        setRiffState('hanging');
      },
    );
  };

  const handleResolveFinalNote = () => {
    if (stopRiffRef.current) {
      stopRiffRef.current();
      stopRiffRef.current = null;
    }
    audioEngine.resolveFinalNote();
    setActiveNoteIdx(7);
    setRiffState('resolved');
  };

  return (
    <section id="science" className="surface-wood-dark py-20 lg:py-24 border-b border-[#2e2117]">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-10">
        {/* Section folder tab header */}
        <div className="flex items-center border-b border-[#8e744e]/55 mb-8">
          <span className="bg-[#967f58] text-[#1d140c] font-mono text-[11px] font-semibold tracking-[0.16em] uppercase px-4 py-2 whitespace-nowrap shrink-0">
            The Science
          </span>
          <span className="pl-4 font-mono text-[11px] tracking-[0.16em] uppercase text-[#a99474]">
            Crate 01 · Four sleeves
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end mb-14">
          <div className="lg:col-span-6">
            <h2 className="font-display font-bold text-[clamp(2rem,3.6vw,3.1rem)] text-[#f4ead5] leading-tight text-balance">
              Dig Through the Science
            </h2>
            <p className="mt-3 text-[#c9b89c] text-base leading-relaxed">
              Four records explain most stuck songs. Hover to peek at the wax, then click a sleeve to flip over and read the liner notes.
            </p>
          </div>

          {/* Interactive Zeigarnik Effect "Unfinished Melody" Web Audio Demo */}
          <div className="lg:col-span-6 bg-[#221811] border border-[#5a412c] p-5 shadow-[0_14px_30px_rgba(0,0,0,0.42)]">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <p className="font-mono text-[10px] font-semibold tracking-[0.16em] uppercase text-[#f2be4c]">
                Live Demo · The Zeigarnik Effect
              </p>
              <span className="font-mono text-[10px] tracking-wider uppercase text-[#c9b597]">
                {riffState === 'hanging'
                  ? 'Hanging on 7th note (B)'
                  : riffState === 'resolved'
                    ? 'Resolved to tonic (C)'
                    : riffState === 'playing'
                      ? 'Playing 4-bar riff...'
                      : '4-bar chord loop'}
              </span>
            </div>

            {/* 8-note melodic contour bar */}
            <div className="grid grid-cols-8 gap-1.5 mb-4" aria-label="Melody note sequence">
              {RIFF_NOTE_LABELS.map((note, idx) => {
                const isFinalSlot = idx === 7;
                const isLit =
                  riffState === 'resolved'
                    ? true
                    : activeNoteIdx >= idx && !isFinalSlot;
                const isHanging = isFinalSlot && riffState === 'hanging';
                const barHeights = ['h-6', 'h-8', 'h-10', 'h-11', 'h-8', 'h-11', 'h-12', 'h-14'];

                return (
                  <div key={`${note}-${idx}`} className="flex flex-col items-center justify-end gap-1">
                    <div className="h-14 w-full flex items-end">
                      <div
                        className={`w-full ${barHeights[idx]} transition-all duration-200 ${
                          isHanging
                            ? 'border-2 border-dashed border-[#f2be4c] bg-[#e86228]/20 animate-pulse'
                            : isFinalSlot && riffState === 'resolved'
                              ? 'bg-[#c2cf76] shadow-[0_0_12px_rgba(194,207,118,0.5)]'
                              : isLit
                                ? 'bg-[#e86228]'
                                : 'bg-[#36261b]'
                        }`}
                      />
                    </div>
                    <span
                      className={`font-mono text-[10px] ${
                        isHanging
                          ? 'text-[#f2be4c] font-semibold'
                          : isFinalSlot && riffState === 'resolved'
                            ? 'text-[#d3df8c] font-semibold'
                            : isLit
                              ? 'text-[#f5ebd8]'
                              : 'text-[#8e7a61]'
                      }`}
                    >
                      {isFinalSlot && riffState !== 'resolved' ? '?' : note}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handlePlayUnfinishedRiff}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#e86228] text-[#fff8ef] font-mono text-[11px] font-semibold tracking-[0.1em] uppercase hover:bg-[#f0733d] transition-colors whitespace-nowrap shrink-0"
              >
                <Play className="w-3.5 h-3.5" />
                Play Unfinished Riff
              </button>
              <button
                type="button"
                onClick={handleResolveFinalNote}
                className={`inline-flex items-center gap-2 px-4 py-2.5 font-mono text-[11px] font-semibold tracking-[0.1em] uppercase transition-colors whitespace-nowrap shrink-0 border ${
                  riffState === 'hanging'
                    ? 'bg-[#c7cf86] border-[#c7cf86] text-[#171a09] hover:bg-[#d5dc9b]'
                    : 'bg-[#2c2017] border-[#6a4e37] text-[#f3e6cf] hover:bg-[#3a2a1e]'
                }`}
              >
                {riffState === 'resolved' ? (
                  <CheckCircle2 className="w-3.5 h-3.5" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )}
                Resolve Final Note
              </button>
            </div>
          </div>
        </div>

        {/* Crate sleeves grid */}
        <div className="relative">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-5 px-2 pb-6 relative z-10 pt-6">
            {SCIENCE_SLEEVES.map((sleeve, idx) => {
              const isFlipped = Boolean(flippedIds[sleeve.id]);
              const tilt =
                idx === 0
                  ? '-rotate-1'
                  : idx === 1
                    ? 'rotate-[0.8deg]'
                    : idx === 2
                      ? '-rotate-[0.8deg]'
                      : 'rotate-1';

              return (
                <div
                  key={sleeve.id}
                  className={`group relative perspective-1200 transition-transform duration-300 hover:-translate-y-2 ${tilt}`}
                >
                  {/* Catalog tab protruding from sleeve top */}
                  <div className="relative z-20 inline-block bg-[#cbb286] text-[#22160c] font-mono text-[10px] font-semibold px-2.5 py-0.5 mb-1 shadow-sm">
                    {sleeve.catalog}
                  </div>

                  <div className="relative">
                    {/* Peeking vinyl disc sliding upward on hover */}
                    <div
                      aria-hidden="true"
                      className={`pointer-events-none absolute left-1/2 -translate-x-1/2 top-4 w-[82%] aspect-square rounded-full vinyl-grooves shadow-[0_10px_24px_rgba(0,0,0,0.6)] flex items-center justify-center border border-[#2f231c] transition-all duration-500 ease-out z-0 ${
                        isFlipped
                          ? 'translate-y-0 opacity-0'
                          : 'group-hover:-translate-y-12 opacity-95'
                      }`}
                    >
                      <div className="absolute inset-0 rounded-full vinyl-sheen" />
                      <div
                        className={`w-16 h-16 rounded-full ${sleeve.labelColorClass} flex items-center justify-center`}
                      >
                        <span className="w-3 h-3 rounded-full bg-[#150f0b]" />
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleFlip(sleeve.id)}
                      aria-pressed={isFlipped}
                      className="relative z-10 w-full h-[360px] text-left preserve-3d transition-transform duration-500 ease-out focus:outline-none focus-visible:ring-2 focus-visible:ring-[#f2be4c]"
                      style={{
                        transform: isFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
                      }}
                    >
                      {/* Front vinyl sleeve */}
                      <div
                        className={`absolute inset-0 backface-hidden ${sleeve.colorClass} ${sleeve.inkClass} p-5 flex flex-col justify-between shadow-[0_14px_30px_rgba(0,0,0,0.45)]`}
                      >
                        <div className="flex items-center justify-between font-mono text-[10px] tracking-[0.14em] uppercase opacity-75">
                          <span>Side A</span>
                          <span>Stereo</span>
                        </div>

                        <div className="flex justify-center my-2">
                          <div className="w-28 h-28 rounded-full vinyl-grooves shadow-lg flex items-center justify-center relative">
                            <div className="absolute inset-0 rounded-full vinyl-sheen" />
                            <div
                              className={`w-10 h-10 rounded-full ${sleeve.labelColorClass} flex items-center justify-center`}
                            >
                              <span className="w-2 h-2 rounded-full bg-[#150f0b]" />
                            </div>
                          </div>
                        </div>

                        <div>
                          <h3 className="font-display font-bold text-xl leading-snug mb-2">
                            {sleeve.title}
                          </h3>
                          <p className="text-xs leading-relaxed opacity-85 mb-4">
                            {sleeve.subtitle}
                          </p>
                          <div className="flex items-center gap-1.5 font-mono text-[10px] tracking-[0.14em] uppercase opacity-80">
                            <RotateCw className="w-3 h-3" />
                            <span>Flip for liner notes</span>
                          </div>
                        </div>
                      </div>

                      {/* Back liner notes */}
                      <div className="absolute inset-0 backface-hidden rotate-y-180 bg-[#231912] border border-[#6a5036] text-[#f2e8d4] p-5 flex flex-col justify-between shadow-[0_14px_30px_rgba(0,0,0,0.5)]">
                        <div>
                          <div className="flex items-center justify-between font-mono text-[10px] tracking-[0.14em] uppercase text-[#d8b16a] mb-3 pb-2 border-b border-[#402e20]">
                            <span>Side B · Liner Notes</span>
                            <span>{sleeve.catalog}</span>
                          </div>
                          <h3 className="font-display font-bold text-lg text-[#f7eedc] mb-3 leading-snug">
                            {sleeve.title}
                          </h3>
                          <p className="text-xs text-[#d6c4aa] leading-relaxed mb-3">
                            {sleeve.mechanism}
                          </p>
                          <p className="text-xs text-[#b8a58b] leading-relaxed">
                            {sleeve.finding}
                          </p>
                        </div>

                        <div className="pt-3 border-t border-[#402e20]">
                          <p className="font-mono text-[10px] uppercase tracking-wider text-[#f2be4c] mb-1">
                            Quick remedy
                          </p>
                          <p className="text-xs text-[#f0e5d0] mb-3">{sleeve.actionTip}</p>
                          <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-[#c5b092]">
                            <RotateCw className="w-3 h-3" />
                            Flip back
                          </span>
                        </div>
                      </div>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Wooden crate lip */}
          <div className="relative -mt-12 z-20 h-16 surface-wood-grain border border-[#5d3d24] shadow-[0_18px_36px_rgba(0,0,0,0.65)] flex items-center justify-center">
            <div className="bg-[#f0e6d2] text-[#22160d] font-mono text-xs font-semibold tracking-[0.16em] uppercase px-5 py-1.5 -rotate-1 shadow-md">
              Earworms A–Z · Handle with care
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
