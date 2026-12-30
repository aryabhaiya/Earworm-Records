import { useState } from 'react';
import { ArchiveSection } from './components/ArchiveSection';
import { AuthModal } from './components/AuthModal';
import { CureToolkit } from './components/CureToolkit';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar } from './components/Navbar';
import { ScienceCrate } from './components/ScienceCrate';
import { StuckSongsWall, WallTab } from './components/StuckSongsWall';
import { TurntableHero } from './components/TurntableHero';
import { AuthProvider, useAuth } from './context/AuthContext';
import { STAFF_PICK_NOTE } from './lib/constants';

function EarwormApp() {
  const { user } = useAuth();
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [wallTab, setWallTab] = useState<WallTab>('wall');

  const handleJumpHistory = () => {
    setWallTab('history');
    const el = document.getElementById('wall');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen bg-[#18110c] text-[#f3ead8] flex flex-col">
      <Navbar
        onOpenAuth={() => setAuthModalOpen(true)}
        onJumpHistory={handleJumpHistory}
      />

      <main className="flex-1">
        <TurntableHero
          isSignedIn={Boolean(user)}
          onOpenAuth={() => setAuthModalOpen(true)}
        />
        <ScienceCrate />
        <CureToolkit />
        <ArchiveSection />
        <StuckSongsWall
          activeTab={wallTab}
          onTabChange={setWallTab}
          onOpenAuth={() => setAuthModalOpen(true)}
        />
      </main>

      <footer className="surface-brick-subtle border-t border-[#3a2619] pt-14 pb-8 px-4 sm:px-6">
        <div className="max-w-[1200px] mx-auto">
          {/* Cozy handwritten record-store Staff Pick liner note */}
          <div className="max-w-xl mx-auto mb-12 relative bg-[#f3ead6] text-[#1e140c] p-6 sm:p-7 -rotate-[0.8deg] shadow-[0_16px_36px_rgba(0,0,0,0.5)] border border-[#cbb792]">
            <div
              aria-hidden="true"
              className="masking-tape absolute -top-3 left-1/2 -translate-x-1/2 w-20 h-6 rotate-1"
            />
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 mb-3 border-b border-dashed border-[#8d785b]">
              <span className="font-mono text-[10px] font-semibold tracking-[0.16em] uppercase text-[#7a3717]">
                {STAFF_PICK_NOTE.heading}
              </span>
              <span className="font-mono text-[10px] tracking-[0.12em] uppercase text-[#6a563e]">
                {STAFF_PICK_NOTE.shelfTag}
              </span>
            </div>
            <p className="font-display italic text-base sm:text-lg leading-relaxed text-[#24180e] mb-3">
              &ldquo;{STAFF_PICK_NOTE.message}&rdquo;
            </p>
            <p className="font-mono text-[11px] font-semibold tracking-[0.12em] uppercase text-[#5c4832] text-right">
              — {STAFF_PICK_NOTE.author}
            </p>
          </div>

          <div className="pt-6 border-t border-[#2a1d14] flex flex-col sm:flex-row items-center justify-between gap-4 font-mono text-[11px] text-[#ab9679]">
            <span>Earworm Records · Involuntary musical imagery (earworm)</span>
            <div className="flex flex-wrap items-center justify-center gap-6">
              <a href="#science" className="hover:text-[#f4ead5] transition-colors">
                Science
              </a>
              <a href="#cures" className="hover:text-[#f4ead5] transition-colors">
                Cures
              </a>
              <a href="#wall" className="hover:text-[#f4ead5] transition-colors">
                Wall
              </a>
              {!user && (
                <button
                  type="button"
                  onClick={() => setAuthModalOpen(true)}
                  className="text-[#f2be4c] hover:text-[#ffe3a3] transition-colors"
                >
                  Sign in
                </button>
              )}
            </div>
          </div>
        </div>
      </footer>

      <AuthModal open={authModalOpen} onClose={() => setAuthModalOpen(false)} />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <EarwormApp />
      </AuthProvider>
    </ErrorBoundary>
  );
}
