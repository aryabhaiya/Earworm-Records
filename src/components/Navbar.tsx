import { LogOut, Menu, User as UserIcon, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';

interface NavbarProps {
  onOpenAuth: () => void;
  onJumpHistory: () => void;
}

const STRING_BULBS = [
  'bg-[#e86a30] shadow-[0_0_12px_rgba(232,106,48,0.8)]',
  'bg-[#f4c762] shadow-[0_0_12px_rgba(244,199,98,0.75)]',
  'bg-[#9fb24a] shadow-[0_0_12px_rgba(159,178,74,0.7)]',
  'bg-[#f5e7c9] shadow-[0_0_12px_rgba(245,231,201,0.7)]',
];

export function Navbar({ onOpenAuth, onJumpHistory }: NavbarProps) {
  const { user, profile, authReady, signOutUser } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    function handleOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }
    if (menuOpen) {
      document.addEventListener('mousedown', handleOutside);
    }
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [menuOpen]);

  const firstName = (profile?.displayName || user?.displayName || 'Listener').split(' ')[0];

  const handleMobileLink = (id?: string) => {
    setMobileNavOpen(false);
    if (!id) {
      onJumpHistory();
      return;
    }
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <>
      {/* Warm record-shop string lights along the top eaves */}
      <div
        aria-hidden="true"
        className="w-full h-7 flex items-start justify-between px-4 sm:px-8 overflow-hidden pointer-events-none select-none border-b border-[#3a2619]/40 bg-[#140d09]/85"
      >
        {Array.from({ length: 18 }).map((_, idx) => {
          const drop = idx % 3 === 1 ? 'mt-2.5' : idx % 2 === 0 ? 'mt-1' : 'mt-2';
          return (
            <span
              key={idx}
              className={`w-2 h-2 rounded-full ${drop} ${STRING_BULBS[idx % STRING_BULBS.length]}`}
            />
          );
        })}
      </div>

      {/* 3-Zone Sticky Top Bar Contract */}
      <header
        className={`sticky top-0 z-40 transition-colors duration-200 ${
          scrolled || mobileNavOpen
            ? 'bg-[#160e09]/92 backdrop-blur-md border-b border-[#4c3423]/75 shadow-[0_6px_24px_rgba(0,0,0,0.45)]'
            : 'bg-[#1a110b]/55 backdrop-blur-xs border-b border-transparent'
        }`}
      >
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-10 h-16 flex items-center justify-between gap-4 sm:gap-8">
          <a
            href="#top"
            className="font-mono text-xs font-semibold tracking-[0.2em] uppercase text-[#ffd894] hover:text-[#fff6e2] transition-colors whitespace-nowrap shrink-0"
          >
            Earworm Records
          </a>

          <nav className="hidden md:flex items-center gap-6 text-xs font-mono font-medium tracking-[0.16em] uppercase text-[#f5ead4]">
            <a
              href="#science"
              className="hover:text-[#ffd588] transition-colors whitespace-nowrap shrink-0"
            >
              Science
            </a>
            <a
              href="#cures"
              className="hover:text-[#ffd588] transition-colors whitespace-nowrap shrink-0"
            >
              Cures
            </a>
            <a
              href="#archive"
              className="hover:text-[#ffd588] transition-colors whitespace-nowrap shrink-0"
            >
              Archive
            </a>
            <a
              href="#wall"
              className="hover:text-[#ffd588] transition-colors whitespace-nowrap shrink-0"
            >
              Wall
            </a>
            <button
              type="button"
              onClick={onJumpHistory}
              className="hover:text-[#ffd588] transition-colors whitespace-nowrap shrink-0 uppercase"
            >
              History
            </button>
          </nav>

          <div className="flex items-center gap-2 shrink-0" ref={menuRef}>
            {!authReady ? (
              <span className="text-xs font-mono text-[#a69278] whitespace-nowrap shrink-0">
                Loading...
              </span>
            ) : user ? (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setMenuOpen((prev) => !prev)}
                  className="flex items-center gap-2 px-3 py-2 bg-[#2d1e14] border border-[#5a3d28] text-[#f5ebd8] text-xs font-medium hover:bg-[#3a271a] transition-colors whitespace-nowrap shrink-0"
                >
                  {user.photoURL ? (
                    <img
                      src={user.photoURL}
                      alt={firstName}
                      referrerPolicy="no-referrer"
                      className="w-5 h-5 rounded-full object-cover"
                    />
                  ) : (
                    <UserIcon className="w-3.5 h-3.5 text-[#f0c784]" />
                  )}
                  <span className="max-w-[90px] truncate">{firstName}</span>
                </button>

                {menuOpen && (
                  <div className="absolute right-0 mt-2 w-56 bg-[#241911] border border-[#4c3423] shadow-xl py-2 z-50">
                    <div className="px-4 py-2 border-b border-[#3a2719]">
                      <p className="text-xs font-medium text-[#f5ebd8] truncate">
                        {profile?.displayName || user.displayName}
                      </p>
                      <p className="text-[11px] font-mono text-[#ab987d] truncate">
                        {user.email}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onJumpHistory();
                      }}
                      className="w-full text-left px-4 py-2.5 text-xs text-[#e8dac2] hover:bg-[#342419] transition-colors"
                    >
                      View my stuck song history
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        void signOutUser();
                      }}
                      className="w-full flex items-center gap-2 text-left px-4 py-2.5 text-xs text-[#f28a5f] hover:bg-[#342419] transition-colors"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      Sign out
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={onOpenAuth}
                className="px-4 py-2 bg-[#e86228] text-[#fff8ef] text-xs font-semibold tracking-wide hover:bg-[#f0733d] transition-colors whitespace-nowrap shrink-0"
              >
                Sign in
              </button>
            )}

            {/* Compact mobile navigation toggle */}
            <button
              type="button"
              onClick={() => setMobileNavOpen((prev) => !prev)}
              aria-label={mobileNavOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileNavOpen}
              className="md:hidden p-2 bg-[#2a1c13] border border-[#5a3d28] text-[#f5ead4] hover:text-[#ffd588] transition-colors shrink-0"
            >
              {mobileNavOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Mobile dropdown jump menu */}
        {mobileNavOpen && (
          <nav
            aria-label="Mobile navigation"
            className="md:hidden border-t border-[#3f2c1f] bg-[#18100a]/98 px-4 py-3 grid grid-cols-2 gap-2 font-mono text-xs uppercase tracking-[0.14em]"
          >
            <button
              type="button"
              onClick={() => handleMobileLink('science')}
              className="text-left px-3 py-2.5 text-[#f5ead4] hover:bg-[#2a1c13] hover:text-[#ffd588] transition-colors"
            >
              Science
            </button>
            <button
              type="button"
              onClick={() => handleMobileLink('cures')}
              className="text-left px-3 py-2.5 text-[#f5ead4] hover:bg-[#2a1c13] hover:text-[#ffd588] transition-colors"
            >
              Cures
            </button>
            <button
              type="button"
              onClick={() => handleMobileLink('archive')}
              className="text-left px-3 py-2.5 text-[#f5ead4] hover:bg-[#2a1c13] hover:text-[#ffd588] transition-colors"
            >
              Archive
            </button>
            <button
              type="button"
              onClick={() => handleMobileLink('wall')}
              className="text-left px-3 py-2.5 text-[#f5ead4] hover:bg-[#2a1c13] hover:text-[#ffd588] transition-colors"
            >
              Wall
            </button>
            <button
              type="button"
              onClick={() => handleMobileLink()}
              className="col-span-2 text-left px-3 py-2.5 text-[#ffd588] border-t border-[#332318] hover:bg-[#2a1c13] transition-colors"
            >
              My Stuck Song History →
            </button>
          </nav>
        )}
      </header>
    </>
  );
}
