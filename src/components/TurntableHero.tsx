import { ArrowDown, Pause, Play, Volume2, VolumeX } from 'lucide-react';
import { useEffect, useState } from 'react';
import { audioEngine, VINYL_TRACKS } from '../lib/audio';

interface TurntableHeroProps {
  onOpenAuth: () => void;
  isSignedIn: boolean;
}

export function TurntableHero({ onOpenAuth, isSignedIn }: TurntableHeroProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [crackleOn, setCrackleOn] = useState(false);
  const [trackIdx, setTrackIdx] = useState(0);

  const track = VINYL_TRACKS[trackIdx];

  useEffect(() => {
    if (isPlaying) {
      audioEngine.startLoop(track);
    } else {
      audioEngine.stopLoop();
    }
    return () => {
      audioEngine.stopLoop();
    };
  }, [isPlaying, track]);

  useEffect(() => {
    audioEngine.setCrackle(crackleOn);
    return () => {
      audioEngine.setCrackle(false);
    };
  }, [crackleOn]);

  const togglePlay = () => {
    setIsPlaying((prev) => !prev);
  };

  const toggleCrackle = () => {
    setCrackleOn((prev) => !prev);
  };

  return (
    <section id="top" className="relative surface-brick border-b border-[#3a2619] pb-16 pt-6 lg:pb-24 lg:pt-12">
      <div className="max-w-[1200px] mx-auto px-6 lg:px-10 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
        {/* Left editorial hero */}
        <div className="lg:col-span-6 space-y-6">
          <p className="font-mono text-xs tracking-[0.18em] uppercase text-[#d8b16a]">
            Liner notes on involuntary musical imagery · Open all night
          </p>

          <h1 className="leading-[0.95] text-balance">
            <span className="block font-display italic font-semibold text-[#f4ead5] text-[clamp(2.4rem,4.4vw,3.85rem)]">
              Why Music Gets
            </span>
            <span className="block font-display font-black tracking-[-0.03em] text-[clamp(4.1rem,8.4vw,6.8rem)] neon-stuck-text my-1">
              STUCK
            </span>
            <span className="block font-display italic font-semibold text-[#f4ead5] text-[clamp(2.4rem,4.4vw,3.85rem)]">
              in Your Head
            </span>
          </h1>

          <p className="text-base sm:text-lg text-[#d7c6ab] max-w-md leading-relaxed">
            The earworm phenomenon — why unfinished or repetitive hooks keep looping in your brain, and how to pin, cure, and track every one of them.
          </p>

          <div className="flex flex-wrap items-center gap-5 pt-2">
            <a
              href="#science"
              className="inline-flex items-center gap-2 font-mono text-xs tracking-[0.16em] uppercase text-[#f0be67] border-b border-[#f0be67] pb-1.5 hover:text-[#fff1d6] hover:border-[#fff1d6] transition-colors whitespace-nowrap shrink-0"
            >
              Start digging
              <ArrowDown className="w-3.5 h-3.5" />
            </a>

            {!isSignedIn && (
              <button
                type="button"
                onClick={onOpenAuth}
                className="font-mono text-xs tracking-[0.14em] uppercase text-[#d8c7ad] hover:text-[#f8eedb] transition-colors whitespace-nowrap shrink-0"
              >
                Save your stuck songs →
              </button>
            )}
          </div>
        </div>

        {/* Right playable wood-grain turntable */}
        <div className="lg:col-span-6 flex justify-center lg:justify-end">
          <div className="w-full max-w-[490px] surface-wood-grain border border-[#5e3e26] shadow-[0_28px_60px_rgba(0,0,0,0.6)] p-5 sm:p-6">
            {/* Turntable header */}
            <div className="flex items-center justify-between font-mono text-[11px] tracking-[0.18em] uppercase text-[#e6c99e] mb-4">
              <span>Now spinning</span>
              <span>{isPlaying ? 'Playing · 33 RPM' : 'Paused'}</span>
            </div>

            {/* Platter housing */}
            <div className="relative bg-[#2d1d12] border border-[#523622] p-5 sm:p-6 flex items-center justify-center overflow-hidden">
              <div className="relative flex items-center justify-center w-full gap-4">
                {/* Spinning vinyl record */}
                <div
                  className={`relative w-52 h-52 sm:w-64 sm:h-64 rounded-full vinyl-grooves shadow-[0_12px_30px_rgba(0,0,0,0.65)] shrink-0 flex items-center justify-center border border-[#2f231c] ${
                    isPlaying ? 'animate-vinyl-spin' : ''
                  }`}
                >
                  <div className="absolute inset-0 rounded-full vinyl-sheen pointer-events-none" />
                  <div className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-[#e35f27] border-2 border-[#b54719] flex flex-col items-center justify-center text-center px-2 shadow-inner">
                    <span className="font-mono text-[10px] font-semibold tracking-[0.16em] text-[#1c100a]">
                      EARWORM
                    </span>
                    <span className="w-2.5 h-2.5 rounded-full bg-[#1a110c] my-1.5" />
                    <span className="font-mono text-[8px] tracking-wider text-[#2c170c] leading-tight">
                      {track.side}
                      <br />
                      {track.bpm} BPM
                    </span>
                  </div>
                </div>

                {/* Pivoting tonearm */}
                <div className="relative w-12 h-52 sm:h-64 shrink-0 flex justify-center">
                  {/* Pivot base */}
                  <div className="absolute top-3 w-11 h-11 rounded-full bg-[#19110c] border-2 border-[#c6ab83] flex items-center justify-center shadow-md z-10">
                    <div className="w-4 h-4 rounded-full bg-[#d9bf94]" />
                  </div>
                  {/* Arm wand */}
                  <div
                    className={`absolute top-8 origin-top w-1.5 h-44 sm:h-52 bg-[#ece0c8] rounded-full shadow-lg transition-transform duration-500 ease-out ${
                      isPlaying ? 'rotate-[21deg]' : 'rotate-[2deg]'
                    }`}
                  >
                    <div className="absolute -bottom-3 -left-1.5 w-4.5 h-7 bg-[#f0be4a] border border-[#24160d] rounded-xs" />
                  </div>
                  <span className="absolute bottom-0 right-0 font-mono text-[9px] tracking-[0.14em] text-[#cbb697]">
                    PWR {isPlaying ? 'ON' : 'OFF'}
                  </span>
                </div>
              </div>
            </div>

            {/* Black LED readout */}
            <div className="mt-4 bg-[#0b0806] border border-[#3d2b1f] px-4 py-3 font-mono text-xs text-[#f2be4c] truncate tabular-nums">
              {isPlaying
                ? `♪ Spinning: ${track.title} (${track.bpm} BPM)${crackleOn ? ' + vinyl crackle' : ''}`
                : crackleOn
                  ? 'Needle up. Soft vinyl crackle running.'
                  : 'Needle up. Blessed silence.'}
            </div>

            {/* Controls */}
            <div className="mt-4 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={togglePlay}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#e86228] text-[#fff8ef] text-xs font-mono font-semibold tracking-[0.12em] uppercase hover:bg-[#f0733d] transition-colors whitespace-nowrap shrink-0"
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {isPlaying ? 'Pause' : 'Play'}
              </button>

              <button
                type="button"
                onClick={toggleCrackle}
                className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 border text-xs font-mono tracking-[0.1em] uppercase transition-colors whitespace-nowrap shrink-0 ${
                  crackleOn
                    ? 'bg-[#3a281b] border-[#d8b16a] text-[#f5d590]'
                    : 'bg-[#261a12] border-[#523927] text-[#cbb79b] hover:text-[#f5ebd8]'
                }`}
              >
                {crackleOn ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                {crackleOn ? 'Crackle on' : 'Crackle off'}
              </button>

              <button
                type="button"
                onClick={() => setTrackIdx((prev) => (prev + 1) % VINYL_TRACKS.length)}
                className="ml-auto px-3.5 py-2.5 bg-[#261a12] border border-[#523927] text-xs font-mono text-[#dcc8aa] hover:text-[#fff1d6] hover:border-[#8a6544] transition-colors whitespace-nowrap shrink-0"
              >
                Next record
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
