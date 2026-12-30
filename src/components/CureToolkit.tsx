import { CheckCircle2, Play, Shuffle, Volume2 } from 'lucide-react';
import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { audioEngine } from '../lib/audio';
import { WORD_PUZZLE_BANK } from '../lib/constants';

function scrambleWord(word: string): string {
  const letters = word.split('');
  for (let i = letters.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [letters[i], letters[j]] = [letters[j], letters[i]];
  }
  const result = letters.join('');
  return result === word ? letters.reverse().join('') : result;
}

export function CureToolkit() {
  const { user, profile, recordGameStats } = useAuth();

  // Cure 1: Play the Whole Song closure simulation
  const [closureRunning, setClosureRunning] = useState(false);
  const [closurePct, setClosurePct] = useState(0);
  const [closureDone, setClosureDone] = useState(false);
  const closureTimerRef = useRef<number | null>(null);

  // Cure 2: Chew Gum rhythm pacer
  const [pacerOn, setPacerOn] = useState(false);
  const [beatStep, setBeatStep] = useState(0);

  // Cure 3: Counter games tab ('scramble' | 'rhythm')
  const [activeGame, setActiveGame] = useState<'scramble' | 'rhythm'>('scramble');

  // Unscramble game state
  const [wordIndex, setWordIndex] = useState(0);
  const [guess, setGuess] = useState('');
  const [solvedCount, setSolvedCount] = useState(0);
  const [streak, setStreak] = useState(0);
  const [feedback, setFeedback] = useState<{ type: 'idle' | 'ok' | 'err'; text: string }>({
    type: 'idle',
    text: '',
  });
  const [scrambled, setScrambled] = useState(() => scrambleWord(WORD_PUZZLE_BANK[0].word));

  // Rhythm tap-to-jam state
  const [tapTimes, setTapTimes] = useState<number[]>([]);
  const [rhythmScore, setRhythmScore] = useState(0);
  const [rhythmStatus, setRhythmStatus] = useState('Tap the pad at a steady 90–110 BPM to jam your inner loop.');

  const currentPuzzle = WORD_PUZZLE_BANK[wordIndex % WORD_PUZZLE_BANK.length];

  const startClosure = () => {
    if (closureRunning) return;
    setClosureDone(false);
    setClosureRunning(true);
    setClosurePct(0);

    let step = 0;
    const totalSteps = 20;
    audioEngine.playResolutionNote(0);

    closureTimerRef.current = window.setInterval(() => {
      step += 1;
      const pct = Math.min(100, Math.round((step / totalSteps) * 100));
      setClosurePct(pct);

      if (step % 3 === 0 && step < totalSteps) {
        audioEngine.playResolutionNote(Math.floor(step / 3));
      }

      if (step >= totalSteps) {
        if (closureTimerRef.current) {
          window.clearInterval(closureTimerRef.current);
          closureTimerRef.current = null;
        }
        audioEngine.playFinalChord();
        setClosureRunning(false);
        setClosureDone(true);
      }
    }, 240);
  };

  useEffect(() => {
    return () => {
      if (closureTimerRef.current) {
        window.clearInterval(closureTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!pacerOn) return;
    let count = 0;
    audioEngine.playMetronomeTick(true);
    const id = window.setInterval(() => {
      count = (count + 1) % 4;
      setBeatStep(count);
      audioEngine.playMetronomeTick(count === 0);
    }, 580);
    return () => window.clearInterval(id);
  }, [pacerOn]);

  const loadNewWord = useCallback((nextIdx?: number) => {
    setWordIndex((prev) => {
      const target = typeof nextIdx === 'number' ? nextIdx : (prev + 1) % WORD_PUZZLE_BANK.length;
      setScrambled(scrambleWord(WORD_PUZZLE_BANK[target].word));
      return target;
    });
    setGuess('');
    setFeedback({ type: 'idle', text: '' });
  }, []);

  const handleScrambleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = guess.trim().toUpperCase();
    if (!cleaned) return;

    if (cleaned === currentPuzzle.word) {
      const nextSolved = solvedCount + 1;
      const nextStreak = streak + 1;
      setSolvedCount(nextSolved);
      setStreak(nextStreak);
      setFeedback({
        type: 'ok',
        text: `Solved "${currentPuzzle.word}"! Ready for the next loop.`,
      });
      audioEngine.playFinalChord();
      if (user) {
        void recordGameStats({
          puzzleSolvedDelta: 1,
          puzzleStreakCandidate: nextStreak,
        });
      }
      window.setTimeout(() => {
        loadNewWord((wordIndex + 1) % WORD_PUZZLE_BANK.length);
      }, 950);
    } else {
      setStreak(0);
      setFeedback({
        type: 'err',
        text: `Not quite — hint: ${currentPuzzle.hint}.`,
      });
    }
  };

  const handleRhythmTap = () => {
    audioEngine.playMetronomeTick(tapTimes.length % 4 === 0);
    const now = performance.now();
    const recent = [...tapTimes, now].slice(-8);
    setTapTimes(recent);

    if (recent.length >= 2) {
      const deltas: number[] = [];
      for (let i = 1; i < recent.length; i++) {
        deltas.push(recent[i] - recent[i - 1]);
      }
      const avg = deltas.reduce((a, b) => a + b, 0) / deltas.length;
      const bpm = Math.round(60000 / avg);
      const targetErr = Math.abs(bpm - 100);
      const consistency =
        deltas.length > 1
          ? Math.max(
              0,
              100 -
                Math.round(
                  deltas.reduce((sum, d) => sum + Math.abs(d - avg), 0) / deltas.length / 4,
                ),
            )
          : 75;
      const score = Math.max(10, Math.round(consistency - Math.min(40, targetErr * 0.6)));
      setRhythmScore(score);
      setRhythmStatus(
        `${bpm} BPM · ${score >= 80 ? 'Steady groove — inner loop disrupted!' : 'Keep tapping steadily toward ~100 BPM.'}`,
      );
      if (user && recent.length >= 6 && score > (profile?.bestRhythmScore || 0)) {
        void recordGameStats({ rhythmScoreCandidate: score });
      }
    } else {
      setRhythmStatus('Keep tapping to measure your BPM...');
    }
  };

  const displaySolved = useMemo(() => {
    return user && profile ? profile.puzzleSolved : solvedCount;
  }, [user, profile, solvedCount]);

  return (
    <section id="cures" className="surface-counter py-20 lg:py-24 border-b border-[#3a2a1e]">
      <div className="max-w-[1200px] mx-auto px-6 lg:px-10">
        <div className="flex items-center border-b border-[#8e744e]/55 mb-8">
          <span className="bg-[#967f58] text-[#1d140c] font-mono text-[11px] font-semibold tracking-[0.16em] uppercase px-4 py-2 whitespace-nowrap shrink-0">
            The Cures
          </span>
          <span className="pl-4 font-mono text-[11px] tracking-[0.16em] uppercase text-[#a99474]">
            Counter · Three remedies
          </span>
        </div>

        <div className="max-w-2xl mb-12">
          <h2 className="font-display font-bold text-[clamp(2rem,3.6vw,3.1rem)] text-[#f4ead5] leading-tight text-balance">
            The Earworm Cure Toolkit
          </h2>
          <p className="mt-3 text-[#c9b89c] text-base leading-relaxed">
            Left on the counter between the picks and the spare strings: three research-backed ways to clear a looping melody right now.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left column: Cure 1 & Cure 2 */}
          <div className="lg:col-span-5 space-y-6">
            {/* Cure No. 1 */}
            <div className="bg-[#f3ead6] text-[#1d140d] p-6 sm:p-7 -rotate-[0.6deg] shadow-[0_16px_36px_rgba(0,0,0,0.42)]">
              <p className="font-mono text-[10px] tracking-[0.16em] uppercase text-[#76624a] mb-2">
                Cure No. 1 · Free with any purchase
              </p>
              <h3 className="font-display font-bold text-2xl mb-3">Play the Whole Song</h3>
              <p className="text-sm text-[#433322] leading-relaxed mb-5">
                The loop is an unfinished task. Listen from first note to fade-out without skipping, and your brain finally gets the cadence it has been waiting for.
              </p>

              <div className="mb-4">
                <div className="flex items-center justify-between font-mono text-[10px] tracking-[0.14em] uppercase text-[#5c4833] mb-1.5 tabular-nums">
                  <span>{closureDone ? 'Loop closed' : 'Open loop'}</span>
                  <span>{closurePct}%</span>
                </div>
                <div className="h-3 w-full bg-[#e0d4bc] border border-[#2a1d13] overflow-hidden">
                  <div
                    className={`h-full transition-all duration-200 ${
                      closureDone ? 'bg-[#7d8d35]' : 'bg-[#e86228]'
                    }`}
                    style={{ width: `${closurePct}%` }}
                  />
                </div>
                <div className="flex justify-between font-mono text-[10px] text-[#7a664e] mt-1">
                  <span>0:00</span>
                  <span>Fade out</span>
                </div>
              </div>

              <button
                type="button"
                onClick={startClosure}
                disabled={closureRunning}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#e86228] text-[#fff8ef] text-xs font-semibold hover:bg-[#f0733d] disabled:opacity-65 transition-colors"
              >
                {closureDone ? (
                  <CheckCircle2 className="w-4 h-4" />
                ) : (
                  <Play className="w-3.5 h-3.5" />
                )}
                {closureRunning
                  ? 'Resolving chord...'
                  : closureDone
                    ? 'Played through — replay'
                    : 'Play it through'}
              </button>
            </div>

            {/* Cure No. 2 */}
            <div className="bg-[#c7cf86] text-[#171a09] p-6 sm:p-7 rotate-[0.7deg] shadow-[0_16px_36px_rgba(0,0,0,0.42)]">
              <div className="flex items-center gap-2 mb-4" aria-hidden="true">
                {[0, 1, 2, 3].map((stick) => (
                  <div
                    key={stick}
                    className={`h-5 flex-1 bg-[#f6f1e2] border border-[#7c8340] shadow-inner transition-transform duration-150 ${
                      pacerOn && beatStep === stick ? 'scale-105 bg-[#fffdf7]' : ''
                    }`}
                  />
                ))}
              </div>
              <p className="font-mono text-[10px] font-semibold tracking-[0.16em] uppercase text-[#333816] mb-2">
                Cure No. 2 · By the till
              </p>
              <h3 className="font-display font-bold text-2xl text-[#151808] mb-3">
                The Chew Gum Trick
              </h3>
              <p className="text-sm text-[#1f240c] font-medium leading-relaxed mb-5">
                To replay a tune silently, your brain rehearses the mouth movements of singing it. Chewing keeps your jaw busy with something else, which jams that inner voice.
              </p>
              <button
                type="button"
                onClick={() => setPacerOn((prev) => !prev)}
                className="inline-flex items-center gap-2 px-4 py-2 bg-[#1c200d] text-[#f4f6e0] text-xs font-mono tracking-wider uppercase hover:bg-[#2c3315] transition-colors"
              >
                <Volume2 className="w-3.5 h-3.5" />
                {pacerOn ? 'Stop pace metronome' : 'Start pace metronome'}
              </button>
            </div>
          </div>

          {/* Right column: Cure No. 3 Interactive Counter Game */}
          <div className="lg:col-span-7 bg-[#1d140e] border border-[#4a3525] p-6 sm:p-8 shadow-[0_16px_40px_rgba(0,0,0,0.45)]">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
              <div className="flex items-center gap-1 bg-[#140e09] p-1 border border-[#3b291c]">
                <button
                  type="button"
                  onClick={() => setActiveGame('scramble')}
                  className={`px-3.5 py-1.5 text-xs font-mono tracking-wider uppercase transition-colors ${
                    activeGame === 'scramble'
                      ? 'bg-[#e86228] text-[#fff8ef]'
                      : 'text-[#bfa88b] hover:text-[#f5ebd8]'
                  }`}
                >
                  Word Scramble
                </button>
                <button
                  type="button"
                  onClick={() => setActiveGame('rhythm')}
                  className={`px-3.5 py-1.5 text-xs font-mono tracking-wider uppercase transition-colors ${
                    activeGame === 'rhythm'
                      ? 'bg-[#e86228] text-[#fff8ef]'
                      : 'text-[#bfa88b] hover:text-[#f5ebd8]'
                  }`}
                >
                  Rhythm Tap
                </button>
              </div>

              <p className="font-mono text-xs tracking-[0.14em] uppercase text-[#f2be4c] tabular-nums">
                {activeGame === 'scramble'
                  ? `${displaySolved} solved · Streak ${streak}`
                  : `Best ${profile?.bestRhythmScore || rhythmScore}`}
              </p>
            </div>

            {activeGame === 'scramble' ? (
              <div>
                <h3 className="font-display font-bold text-3xl text-[#f4ead5] mb-3">
                  Unscramble the Loop
                </h3>
                <p className="text-sm sm:text-base text-[#c8b69b] leading-relaxed max-w-xl mb-8">
                  A song needs your working memory to keep playing. Give that memory a crisp word puzzle instead and the tune loses its seat.
                  {user ? ' Your total solves sync to your profile.' : ' Sign in to save your solve total.'}
                </p>

                {/* Letter tiles */}
                <div className="flex flex-wrap gap-2.5 sm:gap-3 mb-7" aria-label="Scrambled letters">
                  {scrambled.split('').map((letter, idx) => (
                    <span
                      key={`${letter}-${idx}`}
                      className={`w-12 h-14 sm:w-14 sm:h-16 bg-[#f2e8d4] text-[#1c130c] font-display font-black text-2xl sm:text-3xl flex items-center justify-center shadow-[0_6px_14px_rgba(0,0,0,0.45)] border-b-4 border-[#c9b796] ${
                        idx % 2 === 0 ? '-rotate-2' : 'rotate-2'
                      }`}
                    >
                      {letter}
                    </span>
                  ))}
                </div>

                <form onSubmit={handleScrambleSubmit} className="flex flex-col sm:flex-row gap-3 mb-4">
                  <input
                    type="text"
                    value={guess}
                    onChange={(e) => setGuess(e.target.value)}
                    placeholder="Type the word"
                    maxLength={20}
                    className="flex-1 bg-[#140e09] border border-[#59402d] px-4 py-3 text-sm font-mono uppercase tracking-widest text-[#f5ebd8] placeholder:text-[#8d7961] focus:outline-none focus:border-[#f2be4c]"
                  />
                  <button
                    type="submit"
                    className="px-5 py-3 bg-[#e86228] text-[#fff8ef] text-xs font-mono font-semibold tracking-[0.12em] uppercase hover:bg-[#f0733d] transition-colors whitespace-nowrap shrink-0"
                  >
                    Check word
                  </button>
                  <button
                    type="button"
                    onClick={() => loadNewWord()}
                    className="inline-flex items-center justify-center gap-2 px-4 py-3 bg-[#f2be4c] text-[#1c140c] text-xs font-mono font-semibold tracking-[0.12em] uppercase hover:bg-[#f7cd6d] transition-colors whitespace-nowrap shrink-0"
                  >
                    <Shuffle className="w-3.5 h-3.5" />
                    New word
                  </button>
                </form>

                {feedback.type !== 'idle' ? (
                  <p
                    className={`font-mono text-xs ${
                      feedback.type === 'ok' ? 'text-[#c2d161]' : 'text-[#f28f63]'
                    }`}
                  >
                    {feedback.text}
                  </p>
                ) : (
                  <p className="font-mono text-xs text-[#a59177]">
                    Hint: {currentPuzzle.hint}.
                  </p>
                )}
              </div>
            ) : (
              <div>
                <h3 className="font-display font-bold text-3xl text-[#f4ead5] mb-3">
                  Break the Loop With Rhythm
                </h3>
                <p className="text-sm sm:text-base text-[#c8b69b] leading-relaxed max-w-xl mb-8">
                  Motor timing competes directly with auditory loops. Tap out a steady 100 BPM pulse on the studio pad below to reset your mental tempo.
                </p>

                <div className="flex flex-col sm:flex-row items-center gap-6">
                  <button
                    type="button"
                    onClick={handleRhythmTap}
                    className="w-40 h-40 rounded-full bg-[#e86228] hover:bg-[#f0733d] active:scale-95 transition-transform border-4 border-[#f2be4c] shadow-[0_14px_32px_rgba(232,98,40,0.35)] flex flex-col items-center justify-center text-[#fff8ef]"
                  >
                    <span className="font-display font-bold text-2xl">TAP</span>
                    <span className="font-mono text-[10px] tracking-[0.16em] uppercase opacity-90 mt-1">
                      Target 100 BPM
                    </span>
                  </button>

                  <div className="flex-1 space-y-3">
                    <div className="font-mono text-2xl font-semibold text-[#f2be4c] tabular-nums">
                      Score: {rhythmScore}
                    </div>
                    <p className="text-sm text-[#d1c0a6] leading-relaxed">{rhythmStatus}</p>
                    <button
                      type="button"
                      onClick={() => {
                        setTapTimes([]);
                        setRhythmScore(0);
                        setRhythmStatus('Reset. Tap steadily toward 100 BPM.');
                      }}
                      className="text-xs font-mono uppercase tracking-wider text-[#b7a184] hover:text-[#f5ebd8] border-b border-[#5e4735] pb-0.5"
                    >
                      Reset pad
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
