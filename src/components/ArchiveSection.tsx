import { ArrowUpRight, BookOpen, X } from 'lucide-react';
import { useState } from 'react';
import { ARCHIVE_ITEMS } from '../lib/constants';

export function ArchiveSection() {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selectedItem = ARCHIVE_ITEMS.find((item) => item.id === selectedId) || null;

  return (
    <section id="archive" className="surface-brick-subtle py-20 lg:py-24 border-b border-[#3a2619]">
      <div className="max-w-[1200px] mx-auto px-6 lg:px-10">
        <div className="flex items-center border-b border-[#8e744e]/55 mb-8">
          <span className="bg-[#967f58] text-[#1d140c] font-mono text-[11px] font-semibold tracking-[0.16em] uppercase px-4 py-2 whitespace-nowrap shrink-0">
            The Archive
          </span>
          <span className="pl-4 font-mono text-[11px] tracking-[0.16em] uppercase text-[#a99474]">
            Back wall · Staff picks
          </span>
        </div>

        <div className="max-w-2xl mb-14">
          <h2 className="font-display font-bold text-[clamp(2rem,3.6vw,3.1rem)] text-[#f4ead5] leading-tight text-balance">
            Recommended Digging
          </h2>
          <p className="mt-3 text-[#c9b89c] text-base leading-relaxed">
            Three things worth your time once the song has finally left: something to watch, something to read, and something to read slowly.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-7 lg:gap-8">
          {/* Card 1: TED-Ed */}
          <button
            type="button"
            onClick={() => setSelectedId('ted-ed')}
            className="text-left group bg-[#1e150f] border-2 border-[#4d3726] p-4 shadow-[0_18px_36px_rgba(0,0,0,0.45)] -rotate-[1.2deg] hover:rotate-0 hover:border-[#d8b16a] transition-all duration-200"
          >
            <div className="relative h-44 bg-[#b9c24f] p-4 flex flex-col justify-between mb-4 overflow-hidden">
              <p className="font-display italic font-semibold text-lg text-[#1d210f] leading-tight">
                why is that song
              </p>
              <div className="w-20 h-20 rounded-full vinyl-grooves mx-auto flex items-center justify-center shadow-md">
                <span className="w-7 h-7 rounded-full bg-[#e39c35] flex items-center justify-center">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#17110d]" />
                </span>
              </div>
              <div className="flex items-end justify-between">
                <p className="font-display italic font-semibold text-lg text-[#1d210f] leading-tight">
                  stuck in my head?
                </p>
                <span className="bg-[#18120c] text-[#f5ebd8] font-mono text-[10px] px-2 py-0.5 tabular-nums">
                  4:46
                </span>
              </div>
            </div>
            <p className="font-mono text-[10px] tracking-[0.16em] uppercase text-[#e69f4c] mb-1.5">
              Watch · TED-Ed
            </p>
            <h3 className="font-display font-bold text-lg text-[#f4ead5] leading-snug mb-2 group-hover:text-[#ffdca0] transition-colors">
              Earworms: Those songs that get stuck in your head
            </h3>
            <p className="font-mono text-xs text-[#ab987d] inline-flex items-center gap-1.5">
              Elizabeth Hellmuth Margulis · 4:46
              <ArrowUpRight className="w-3.5 h-3.5" />
            </p>
          </button>

          {/* Card 2: Harvard Gazette */}
          <button
            type="button"
            onClick={() => setSelectedId('harvard-gazette')}
            className="text-left group bg-[#1e150f] border-2 border-[#a8824c] p-4 shadow-[0_0_32px_rgba(232,168,72,0.18),0_18px_36px_rgba(0,0,0,0.45)] rotate-[0.8deg] hover:rotate-0 hover:border-[#f2be4c] transition-all duration-200"
          >
            <div className="h-44 bg-[#f2e8d4] text-[#221912] p-4 mb-4 flex flex-col justify-between overflow-hidden">
              <div className="border-b border-[#2c2118] pb-2 flex items-center gap-2">
                <BookOpen className="w-3.5 h-3.5" />
                <span className="font-display font-bold text-sm">The Harvard Gazette</span>
              </div>
              <div className="my-2">
                <p className="font-mono text-[9px] tracking-[0.16em] uppercase text-[#8a3a1a] mb-1">
                  Science &amp; Tech
                </p>
                <p className="font-display font-bold text-xl leading-tight">
                  Why that song is stuck in your head
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2 opacity-30" aria-hidden="true">
                <div className="space-y-1">
                  <div className="h-1 bg-[#221912]" />
                  <div className="h-1 bg-[#221912]" />
                  <div className="h-1 bg-[#221912] w-3/4" />
                </div>
                <div className="space-y-1">
                  <div className="h-1 bg-[#221912]" />
                  <div className="h-1 bg-[#221912]" />
                  <div className="h-1 bg-[#221912] w-2/3" />
                </div>
              </div>
            </div>
            <p className="font-mono text-[10px] tracking-[0.16em] uppercase text-[#e69f4c] mb-1.5">
              Read · Clipping
            </p>
            <h3 className="font-display font-bold text-lg text-[#f4ead5] leading-snug mb-2 group-hover:text-[#ffdca0] transition-colors">
              Why that song is stuck in your head
            </h3>
            <p className="font-mono text-xs text-[#ab987d] inline-flex items-center gap-1.5">
              The Harvard Gazette · 4 min read
              <ArrowUpRight className="w-3.5 h-3.5" />
            </p>
          </button>

          {/* Card 3: Book (Full-bleed vintage SVG/CSS cover) */}
          <button
            type="button"
            onClick={() => setSelectedId('brain-on-music')}
            className="text-left group bg-[#1e150f] border-2 border-[#4d3726] p-4 shadow-[0_18px_36px_rgba(0,0,0,0.45)] -rotate-[0.8deg] hover:rotate-0 hover:border-[#d8b16a] transition-all duration-200"
          >
            <div className="relative h-44 bg-gradient-to-br from-[#2b1a10] via-[#1a110b] to-[#3b2113] border border-[#6a4c32] mb-4 p-4 flex flex-col justify-between overflow-hidden">
              {/* Subtle radial vinyl groove artwork */}
              <svg
                aria-hidden="true"
                viewBox="0 0 220 220"
                className="absolute -right-12 -top-10 w-44 h-44 opacity-25 pointer-events-none"
              >
                <circle cx="110" cy="110" r="98" fill="none" stroke="#f2be4c" strokeWidth="1" />
                <circle cx="110" cy="110" r="82" fill="none" stroke="#e86228" strokeWidth="1" />
                <circle cx="110" cy="110" r="66" fill="none" stroke="#f2be4c" strokeWidth="0.9" />
                <circle cx="110" cy="110" r="50" fill="none" stroke="#e86228" strokeWidth="0.9" />
                <circle cx="110" cy="110" r="34" fill="none" stroke="#f2be4c" strokeWidth="0.8" />
                <circle cx="110" cy="110" r="14" fill="#e86228" />
              </svg>

              <div className="relative z-10 flex items-center justify-between font-mono text-[9px] tracking-[0.18em] uppercase text-[#e6bd78]">
                <span>Classic Edition</span>
                <span>Neuroscience</span>
              </div>

              <div className="relative z-10 my-1">
                <p className="font-display font-black text-xl sm:text-[22px] leading-[0.98] tracking-tight text-[#f6eddb] max-w-[85%]">
                  This Is Your
                  <span className="block text-[#f2be4c] italic">Brain on Music</span>
                </p>
              </div>

              {/* Vintage SVG soundwave bar */}
              <div className="relative z-10 flex items-end justify-between gap-3">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 120 24"
                  className="w-28 h-6 shrink-0"
                >
                  {[4, 10, 18, 8, 22, 14, 19, 9, 16, 12, 20, 6, 15, 11, 7].map((h, i) => (
                    <rect
                      key={i}
                      x={i * 8}
                      y={(24 - h) / 2}
                      width="4"
                      height={h}
                      rx="1"
                      fill={i % 3 === 0 ? '#e86228' : '#f2be4c'}
                      opacity="0.9"
                    />
                  ))}
                </svg>
                <span className="font-mono text-[9px] tracking-[0.14em] uppercase text-[#dfd0b8] whitespace-nowrap">
                  D. J. Levitin
                </span>
              </div>
            </div>
            <p className="font-mono text-[10px] tracking-[0.16em] uppercase text-[#e69f4c] mb-1.5">
              Read · Book
            </p>
            <h3 className="font-display font-bold text-lg text-[#f4ead5] leading-snug mb-2 group-hover:text-[#ffdca0] transition-colors">
              This Is Your Brain on Music: The Science of a Human Obsession
            </h3>
            <p className="font-mono text-xs text-[#ab987d]">
              Daniel J. Levitin · Ask at your local bookshop
            </p>
          </button>
        </div>
      </div>

      {/* Inline Archive Notes Modal */}
      {selectedItem && (
        <div
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setSelectedId(null)}
        >
          <div
            className="max-w-lg w-full bg-[#241a13] border border-[#6e5138] p-6 sm:p-8 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 mb-4">
              <div>
                <p className="font-mono text-[11px] tracking-[0.16em] uppercase text-[#e69f4c] mb-1">
                  {selectedItem.kind}
                </p>
                <h3 className="font-display font-bold text-2xl text-[#f4ead5] leading-snug">
                  {selectedItem.title}
                </h3>
                <p className="font-mono text-xs text-[#ad997e] mt-1">{selectedItem.meta}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                aria-label="Close liner notes"
                className="p-2 text-[#cbb89e] hover:text-[#fff1d6]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-sm text-[#e0d2ba] leading-relaxed mb-5">{selectedItem.summary}</p>

            <div className="space-y-2 mb-6">
              <p className="font-mono text-[11px] uppercase tracking-wider text-[#f2be4c]">
                Key takeaways
              </p>
              <ul className="space-y-2 text-sm text-[#cfc0a8]">
                {selectedItem.takeaways.map((note) => (
                  <li key={note} className="leading-relaxed">
                    — {note}
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#3e2d20]">
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className="px-4 py-2 text-xs font-mono uppercase tracking-wider text-[#ccb89b] hover:text-[#f4ead5]"
              >
                Close
              </button>
              <a
                href={selectedItem.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#e86228] text-[#fff8ef] text-xs font-mono font-semibold uppercase tracking-wider hover:bg-[#f0733d] transition-colors"
              >
                {selectedItem.linkLabel}
                <ArrowUpRight className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
