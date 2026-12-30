import { Check, Copy, X } from 'lucide-react';
import { useState } from 'react';
import { formatDurationMinutes, StuckSong } from '../lib/constants';

interface ReceiptModalProps {
  song: StuckSong | null;
  onClose: () => void;
}

export function ReceiptModal({ song, onClose }: ReceiptModalProps) {
  const [copied, setCopied] = useState(false);

  if (!song) return null;

  const receiptDate = song.curedAtMs
    ? new Date(song.curedAtMs).toLocaleString([], {
        dateStyle: 'medium',
        timeStyle: 'short',
      })
    : 'Just now';

  const durationLabel = formatDurationMinutes(song.durationMinutes);

  const handleCopy = async () => {
    const text = [
      'EARWORM RECORDS — CURE PRESCRIPTION',
      `Track: ${song.title}`,
      `Artist: ${song.artist}`,
      `Trigger: ${song.trigger}`,
      `Remedy: ${song.cureUsed || 'Faded naturally'}`,
      `Time stuck: ${durationLabel}`,
      `Resolved: ${receiptDate}`,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="max-w-sm w-full bg-[#f4ebd8] text-[#1d140e] p-7 shadow-2xl border-t-8 border-b-8 border-dashed border-[#c7b392]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between mb-4 pb-4 border-b border-dashed border-[#8a7558]">
          <div>
            <p className="font-mono text-[10px] tracking-[0.2em] uppercase text-[#6e5a42]">
              Earworm Records · Counter Receipt
            </p>
            <h3 className="font-display font-bold text-2xl mt-1">
              Loop Cleared
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close receipt"
            className="p-1 text-[#5c4832] hover:text-[#1d140e]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <dl className="space-y-3 font-mono text-xs mb-6">
          <div className="flex justify-between gap-4">
            <dt className="text-[#6e5a42] uppercase">Song</dt>
            <dd className="text-right font-semibold text-[#1b120b]">{song.title}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-[#6e5a42] uppercase">Artist</dt>
            <dd className="text-right">{song.artist}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-[#6e5a42] uppercase">Trigger</dt>
            <dd className="text-right">{song.trigger}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-[#6e5a42] uppercase">Cure used</dt>
            <dd className="text-right font-semibold text-[#4e5f1a]">
              {song.cureUsed || 'Faded naturally'}
            </dd>
          </div>
          <div className="flex justify-between gap-4 pt-3 border-t border-dashed border-[#8a7558]">
            <dt className="text-[#6e5a42] uppercase">Time stuck</dt>
            <dd className="text-right font-bold tabular-nums">{durationLabel}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-[#6e5a42] uppercase">Cleared on</dt>
            <dd className="text-right tabular-nums">{receiptDate}</dd>
          </div>
        </dl>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => void handleCopy()}
            className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#1d140e] text-[#f4ebd8] font-mono text-xs uppercase tracking-wider hover:bg-[#322319] transition-colors"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copied' : 'Copy receipt'}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 border border-[#8a7558] text-[#1d140e] font-mono text-xs uppercase tracking-wider hover:bg-[#e5d9bf] transition-colors"
          >
            Done
          </button>
        </div>

        <p className="mt-5 text-center font-mono text-[10px] tracking-[0.16em] uppercase text-[#7b664b]">
          Thank you for shopping silence
        </p>
      </div>
    </div>
  );
}
