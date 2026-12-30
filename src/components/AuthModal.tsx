import { Disc3, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
}

export function AuthModal({ open, onClose }: AuthModalProps) {
  const { signInWithGoogle, signingIn, authError, clearAuthError } = useAuth();

  if (!open) return null;

  const handleGoogleClick = async () => {
    const ok = await signInWithGoogle();
    if (ok) {
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onClick={() => {
        clearAuthError();
        onClose();
      }}
    >
      <div
        className="max-w-md w-full bg-[#241912] border border-[#6c4f35] p-7 sm:p-8 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 mb-6">
          <div>
            <p className="font-mono text-[11px] tracking-[0.16em] uppercase text-[#e69f4c] mb-1.5">
              Membership Card
            </p>
            <h2
              id="auth-modal-title"
              className="font-display font-bold text-2xl sm:text-3xl text-[#f4ead5]"
            >
              Sign in to Earworm Records
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              clearAuthError();
              onClose();
            }}
            aria-label="Close sign in dialog"
            className="p-1.5 text-[#cbb89e] hover:text-[#fff1d6]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-sm text-[#cfc0a8] leading-relaxed mb-6">
          Create your listener log or jump right back in. Your pinned stuck songs, cure history, trigger patterns, and game high scores are saved securely to your private account.
        </p>

        {authError && (
          <div className="mb-5 p-3 bg-[#3d1c12] border border-[#8f3f27] text-xs text-[#ffd2be]">
            {authError}
          </div>
        )}

        <button
          type="button"
          onClick={() => void handleGoogleClick()}
          disabled={signingIn}
          className="w-full flex items-center justify-center gap-3 px-5 py-3.5 bg-[#f4ead5] text-[#1c130d] font-semibold text-sm hover:bg-[#fff6e6] disabled:opacity-65 transition-colors"
        >
          <Disc3 className={`w-4 h-4 text-[#e86228] ${signingIn ? 'animate-spin' : ''}`} />
          {signingIn ? 'Connecting account...' : 'Continue with Google'}
        </button>

        <p className="mt-4 text-center font-mono text-[11px] text-[#9e8b70] leading-relaxed">
          Google sign-in handles both sign up and login automatically. Your email stays private and is never shown on the community wall.
        </p>
      </div>
    </div>
  );
}
