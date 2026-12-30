import {
  Check,
  Clock,
  Heart,
  Pin,
  Receipt,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { useAuth } from '../context/AuthContext';
import {
  CLASSIC_DEMO_SONGS,
  CommunitySong,
  CURE_OPTIONS,
  EarwormCure,
  EarwormTrigger,
  FIELD_LIMITS,
  formatDurationMinutes,
  StuckSong,
  TRIGGER_OPTIONS,
} from '../lib/constants';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { ReceiptModal } from './ReceiptModal';

export type WallTab = 'wall' | 'history' | 'community';

interface StuckSongsWallProps {
  activeTab: WallTab;
  onTabChange: (tab: WallTab) => void;
  onOpenAuth: () => void;
}

const CARD_TILTS = ['-rotate-2', 'rotate-1', '-rotate-1', 'rotate-2'];
const CARD_PAPERS = ['bg-[#f2e8d4]', 'bg-[#c5a77b]', 'bg-[#f4ebd8]', 'bg-[#e7dcc4]'];
const LOCAL_VOTES_KEY = 'earworm_metoo_votes_v1';

const FILTER_TAGS = ['All', ...TRIGGER_OPTIONS] as const;

function readLocalVotes(): Record<string, number> {
  try {
    const raw = window.localStorage.getItem(LOCAL_VOTES_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') return parsed as Record<string, number>;
  } catch {
    // ignore storage errors
  }
  return {};
}

function toMillis(ts: unknown): number {
  if (ts instanceof Timestamp) return ts.toMillis();
  if (ts && typeof ts === 'object' && 'seconds' in ts) {
    return Number((ts as { seconds: number }).seconds) * 1000;
  }
  return Date.now();
}

export function StuckSongsWall({
  activeTab,
  onTabChange,
  onOpenAuth,
}: StuckSongsWallProps) {
  const { user, profile, authReady } = useAuth();

  // Form state
  const [title, setTitle] = useState('');
  const [artist, setArtist] = useState('');
  const [trigger, setTrigger] = useState<EarwormTrigger>('Reels / TikTok');
  const [note, setNote] = useState('');
  const [shareCommunity, setShareCommunity] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [formMsg, setFormMsg] = useState<{ type: 'idle' | 'ok' | 'err'; text: string }>({
    type: 'idle',
    text: '',
  });

  // Trigger filter state for the wall
  const [triggerFilter, setTriggerFilter] = useState<string>('All');

  // LocalStorage-persisted "Me too!" upvotes across all pinned cards
  const [localVotes, setLocalVotes] = useState<Record<string, number>>(() => readLocalVotes());

  useEffect(() => {
    try {
      window.localStorage.setItem(LOCAL_VOTES_KEY, JSON.stringify(localVotes));
    } catch {
      // ignore storage quota errors
    }
  }, [localVotes]);

  // Firestore data state
  const [mySongs, setMySongs] = useState<StuckSong[]>([]);
  const [loadingMySongs, setLoadingMySongs] = useState(false);
  const [communitySongs, setCommunitySongs] = useState<CommunitySong[]>([]);
  const [loadingCommunity, setLoadingCommunity] = useState(false);
  const [votedIds, setVotedIds] = useState<Record<string, boolean>>({});
  const [communityMsg, setCommunityMsg] = useState('');

  // History filters & inline cure picker
  const [historyFilter, setHistoryFilter] = useState<'all' | 'active' | 'cured'>('all');
  const [curingSongId, setCuringSongId] = useState<string | null>(null);
  const [selectedCure, setSelectedCure] = useState<EarwormCure>('Played full song');
  const [receiptSong, setReceiptSong] = useState<StuckSong | null>(null);

  // Live minute ticker for active stuck durations
  const [nowMs, setNowMs] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 60000);
    return () => window.clearInterval(id);
  }, []);

  // Subscribe to signed-in user's personal stuck songs
  const uid = user?.uid;
  useEffect(() => {
    if (!authReady || !uid || !profile) {
      setMySongs([]);
      setLoadingMySongs(false);
      return;
    }

    setLoadingMySongs(true);
    const path = `users/${uid}/stuckSongs`;
    const q = query(
      collection(db, path),
      where('ownerId', '==', uid),
      limit(60),
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const rows: StuckSong[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            ownerId: String(data.ownerId || uid),
            title: String(data.title || ''),
            artist: String(data.artist || ''),
            trigger: (data.trigger as EarwormTrigger) || 'Other',
            status: data.status === 'cured' ? 'cured' : 'active',
            cureUsed: (data.cureUsed as '' | EarwormCure) || '',
            note: String(data.note || ''),
            durationMinutes: Number(data.durationMinutes || 0),
            meTooCount: Math.max(1, Number(data.meTooCount || 1)),
            pinnedAtMs: toMillis(data.pinnedAt),
            curedAtMs: data.curedAt ? toMillis(data.curedAt) : null,
          };
        });
        rows.sort((a, b) => b.pinnedAtMs - a.pinnedAtMs);
        setMySongs(rows);
        setLoadingMySongs(false);
      },
      (error) => {
        setLoadingMySongs(false);
        handleFirestoreError(error, OperationType.LIST, path);
      },
    );

    return unsubscribe;
  }, [authReady, uid, profile]);

  // Load community wall via one-time getDocs when viewing Community tab
  const loadCommunity = async () => {
    setLoadingCommunity(true);
    const path = 'communitySongs';
    try {
      const q = query(
        collection(db, path),
        where('meTooCount', '>=', 1),
        orderBy('meTooCount', 'desc'),
        limit(24),
      );
      const snap = await getDocs(q);
      const rows: CommunitySong[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          authorId: String(data.authorId || ''),
          authorLabel: String(data.authorLabel || 'Anonymous'),
          title: String(data.title || ''),
          artist: String(data.artist || ''),
          trigger: (data.trigger as EarwormTrigger) || 'Other',
          meTooCount: Number(data.meTooCount || 1),
          createdAtMs: toMillis(data.createdAt),
        };
      });
      setCommunitySongs(rows);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    } finally {
      setLoadingCommunity(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'community') {
      void loadCommunity();
    }
  }, [activeTab]);

  const activeSongs = useMemo(
    () => mySongs.filter((s) => s.status === 'active'),
    [mySongs],
  );
  const curedSongs = useMemo(
    () => mySongs.filter((s) => s.status === 'cured'),
    [mySongs],
  );

  // Filtered views by trigger tag
  const filteredDemos = useMemo(() => {
    if (triggerFilter === 'All') return CLASSIC_DEMO_SONGS;
    return CLASSIC_DEMO_SONGS.filter((s) => s.trigger === triggerFilter);
  }, [triggerFilter]);

  const filteredActiveSongs = useMemo(() => {
    if (triggerFilter === 'All') return activeSongs;
    return activeSongs.filter((s) => s.trigger === triggerFilter);
  }, [activeSongs, triggerFilter]);

  const filteredCommunitySongs = useMemo(() => {
    if (triggerFilter === 'All') return communitySongs;
    return communitySongs.filter((s) => s.trigger === triggerFilter);
  }, [communitySongs, triggerFilter]);

  const filteredHistory = useMemo(() => {
    if (historyFilter === 'active') return activeSongs;
    if (historyFilter === 'cured') return curedSongs;
    return mySongs;
  }, [mySongs, activeSongs, curedSongs, historyFilter]);

  const stats = useMemo(() => {
    const triggerCounts = new Map<string, number>();
    const cureCounts = new Map<string, number>();
    let totalDuration = 0;

    for (const song of mySongs) {
      triggerCounts.set(song.trigger, (triggerCounts.get(song.trigger) || 0) + 1);
      if (song.status === 'cured') {
        totalDuration += song.durationMinutes;
        if (song.cureUsed) {
          cureCounts.set(song.cureUsed, (cureCounts.get(song.cureUsed) || 0) + 1);
        }
      }
    }

    let topTrigger = '—';
    let maxTrigger = 0;
    triggerCounts.forEach((count, key) => {
      if (count > maxTrigger) {
        maxTrigger = count;
        topTrigger = key;
      }
    });

    let topCure = '—';
    let maxCure = 0;
    cureCounts.forEach((count, key) => {
      if (count > maxCure) {
        maxCure = count;
        topCure = key;
      }
    });

    const avgMinutes =
      curedSongs.length > 0 ? Math.round(totalDuration / curedSongs.length) : 0;

    return {
      total: mySongs.length,
      active: activeSongs.length,
      cured: curedSongs.length,
      avgMinutes,
      topTrigger,
      topCure,
      triggerBreakdown: Array.from(triggerCounts.entries()).sort((a, b) => b[1] - a[1]),
    };
  }, [mySongs, activeSongs.length, curedSongs.length]);

  const bumpLocalVote = (cardId: string) => {
    setLocalVotes((prev) => ({
      ...prev,
      [cardId]: (prev[cardId] || 0) + 1,
    }));
  };

  const handlePinSong = async (e: FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim().slice(0, FIELD_LIMITS.SONG_TITLE_MAX);
    const cleanArtist = artist.trim().slice(0, FIELD_LIMITS.ARTIST_MAX);
    const cleanNote = note.trim().slice(0, FIELD_LIMITS.NOTE_MAX);

    if (!cleanTitle || !cleanArtist) {
      setFormMsg({ type: 'err', text: 'Please enter both a song title and artist.' });
      return;
    }

    if (!user || !profile) {
      setFormMsg({
        type: 'err',
        text: 'Sign in with Google to save stuck songs and track your cure history.',
      });
      onOpenAuth();
      return;
    }

    setSubmitting(true);
    setFormMsg({ type: 'idle', text: '' });

    const personalPath = `users/${user.uid}/stuckSongs`;
    try {
      await addDoc(collection(db, personalPath), {
        ownerId: user.uid,
        title: cleanTitle,
        artist: cleanArtist,
        trigger,
        status: 'active',
        cureUsed: '',
        note: cleanNote,
        durationMinutes: 0,
        meTooCount: 1,
        pinnedAt: serverTimestamp(),
        curedAt: null,
        updatedAt: serverTimestamp(),
      });

      if (shareCommunity) {
        const firstName = (profile.displayName || 'Listener')
          .split(' ')[0]
          .slice(0, FIELD_LIMITS.AUTHOR_LABEL_MAX);
        const communityPath = 'communitySongs';
        try {
          await addDoc(collection(db, communityPath), {
            authorId: user.uid,
            authorLabel: firstName || 'Listener',
            title: cleanTitle,
            artist: cleanArtist,
            trigger,
            meTooCount: 1,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          if (activeTab === 'community') {
            void loadCommunity();
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, communityPath);
        }
      }

      setTitle('');
      setArtist('');
      setNote('');
      setFormMsg({
        type: 'ok',
        text: shareCommunity
          ? 'Pinned to your wall and shared anonymously on the community board.'
          : 'Pinned to your private wall.',
      });
      if (activeTab === 'history') {
        onTabChange('wall');
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, personalPath);
    } finally {
      setSubmitting(false);
    }
  };

  const handleMarkCured = async (song: StuckSong, cure: EarwormCure) => {
    if (!user) return;
    const path = `users/${user.uid}/stuckSongs/${song.id}`;
    const durationMinutes = Math.max(
      0,
      Math.min(
        FIELD_LIMITS.DURATION_MINUTES_MAX,
        Math.floor((Date.now() - song.pinnedAtMs) / 60000),
      ),
    );

    try {
      await updateDoc(doc(db, 'users', user.uid, 'stuckSongs', song.id), {
        status: 'cured',
        cureUsed: cure,
        curedAt: serverTimestamp(),
        durationMinutes,
        updatedAt: serverTimestamp(),
      });
      setCuringSongId(null);
      setReceiptSong({
        ...song,
        status: 'cured',
        cureUsed: cure,
        durationMinutes,
        curedAtMs: Date.now(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  const handleRelapse = async (song: StuckSong) => {
    if (!user) return;
    const path = `users/${user.uid}/stuckSongs`;
    try {
      await addDoc(collection(db, path), {
        ownerId: user.uid,
        title: song.title.slice(0, FIELD_LIMITS.SONG_TITLE_MAX),
        artist: song.artist.slice(0, FIELD_LIMITS.ARTIST_MAX),
        trigger: song.trigger,
        status: 'active',
        cureUsed: '',
        note: `Back again (${song.note || 'repeat earworm'})`.slice(0, FIELD_LIMITS.NOTE_MAX),
        durationMinutes: 0,
        meTooCount: 1,
        pinnedAt: serverTimestamp(),
        curedAt: null,
        updatedAt: serverTimestamp(),
      });
      onTabChange('wall');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  };

  const handleBumpPersonalSong = async (song: StuckSong) => {
    if (!user) {
      bumpLocalVote(song.id);
      return;
    }
    const nextCount = Math.min(1000000, Math.max(1, song.meTooCount || 1) + 1);
    const path = `users/${user.uid}/stuckSongs/${song.id}`;
    try {
      await updateDoc(doc(db, 'users', user.uid, 'stuckSongs', song.id), {
        meTooCount: nextCount,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  const handleDeleteSong = async (song: StuckSong) => {
    if (!user) return;
    const path = `users/${user.uid}/stuckSongs/${song.id}`;
    try {
      await deleteDoc(doc(db, 'users', user.uid, 'stuckSongs', song.id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  };

  const handleMeToo = async (song: CommunitySong) => {
    if (!user) {
      bumpLocalVote(`comm-${song.id}`);
      setCommunityMsg(`Saved your "Me too!" locally for ${song.title}. Sign in to count it globally.`);
      return;
    }
    if (votedIds[song.id]) {
      setCommunityMsg('You already bumped this track.');
      return;
    }

    setCommunityMsg('');
    const songRef = doc(db, 'communitySongs', song.id);
    const voteRef = doc(db, 'communitySongs', song.id, 'votes', user.uid);

    try {
      const batch = writeBatch(db);
      batch.set(voteRef, {
        voterUid: user.uid,
        createdAt: serverTimestamp(),
      });
      batch.update(songRef, {
        meTooCount: song.meTooCount + 1,
        updatedAt: serverTimestamp(),
      });
      await batch.commit();

      setVotedIds((prev) => ({ ...prev, [song.id]: true }));
      setCommunitySongs((prev) =>
        prev.map((item) =>
          item.id === song.id ? { ...item, meTooCount: item.meTooCount + 1 } : item,
        ),
      );
      setCommunityMsg(`Stamped "Me too!" on ${song.title}.`);
    } catch {
      setVotedIds((prev) => ({ ...prev, [song.id]: true }));
      setCommunityMsg(`You already stamped "Me too!" on ${song.title}.`);
    }
  };

  const handleQuickPinClassic = (
    songTitle: string,
    songArtist: string,
    songTrigger: EarwormTrigger,
  ) => {
    setTitle(songTitle);
    setArtist(songArtist);
    setTrigger(songTrigger);
    setFormMsg({
      type: 'idle',
      text: '',
    });
  };

  return (
    <section id="wall" className="surface-wood-dark pt-20 lg:pt-24">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-10 pb-20">
        {/* Section folder tab header */}
        <div className="flex items-center border-b border-[#8e744e]/55 mb-8">
          <span className="bg-[#967f58] text-[#1d140c] font-mono text-[11px] font-semibold tracking-[0.16em] uppercase px-4 py-2 whitespace-nowrap shrink-0">
            The Wall
          </span>
          <span className="pl-4 font-mono text-[11px] tracking-[0.16em] uppercase text-[#a99474]">
            By the door · Help yourself
          </span>
        </div>

        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-6">
          <div className="max-w-2xl">
            <h2 className="font-display font-bold text-[clamp(2rem,3.6vw,3.1rem)] text-[#f4ead5] leading-tight text-balance">
              Wall of Stuck Songs
            </h2>
            <p className="mt-3 text-[#c9b89c] text-base leading-relaxed">
              Naming it helps. Pin the song that is looping right now, tag where it struck, bump others with &ldquo;Me too!&rdquo;, and log what cured it.
            </p>
          </div>

          {/* Segmented view control */}
          <div className="inline-flex flex-wrap items-center gap-1 bg-[#140e09] p-1 border border-[#443122] self-start lg:self-auto">
            <button
              type="button"
              onClick={() => onTabChange('wall')}
              className={`px-3.5 sm:px-4 py-2 text-xs font-mono tracking-wider uppercase transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'wall'
                  ? 'bg-[#e86228] text-[#fff8ef]'
                  : 'text-[#bfa88b] hover:text-[#f4ead5]'
              }`}
            >
              My Wall{user ? ` (${activeSongs.length})` : ''}
            </button>
            <button
              type="button"
              onClick={() => onTabChange('history')}
              className={`px-3.5 sm:px-4 py-2 text-xs font-mono tracking-wider uppercase transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'history'
                  ? 'bg-[#e86228] text-[#fff8ef]'
                  : 'text-[#bfa88b] hover:text-[#f4ead5]'
              }`}
            >
              History{user ? ` (${mySongs.length})` : ''}
            </button>
            <button
              type="button"
              onClick={() => onTabChange('community')}
              className={`px-3.5 sm:px-4 py-2 text-xs font-mono tracking-wider uppercase transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'community'
                  ? 'bg-[#e86228] text-[#fff8ef]'
                  : 'text-[#bfa88b] hover:text-[#f4ead5]'
              }`}
            >
              Community
            </button>
          </div>
        </div>

        {/* Clickable Trigger Tag filter bar above the wall */}
        {activeTab !== 'history' && (
          <div
            className="flex flex-wrap items-center gap-2 mb-8 pb-4 border-b border-[#342519]"
            role="group"
            aria-label="Filter songs by trigger tag"
          >
            <span className="font-mono text-[10px] tracking-[0.16em] uppercase text-[#a89477] mr-1">
              Filter:
            </span>
            {FILTER_TAGS.map((tag) => {
              const isActive = triggerFilter === tag;
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setTriggerFilter(tag)}
                  aria-pressed={isActive}
                  className={`px-3 py-1.5 font-mono text-[11px] rounded-full border transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-[#f2be4c] border-[#f2be4c] text-[#1c130c] font-semibold'
                      : 'bg-[#1d140e] border-[#4b3626] text-[#d5c3a7] hover:border-[#9e7a52] hover:text-[#fff2da]'
                  }`}
                >
                  {tag}
                </button>
              );
            })}
          </div>
        )}

        {/* Main 2-column corkboard + Pin Yours form */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* Left Kraft Paper Form */}
          <div className="lg:col-span-4">
            <form
              onSubmit={handlePinSong}
              className="surface-kraft text-[#1f150c] p-6 sm:p-7 -rotate-[0.8deg] shadow-[0_22px_48px_rgba(0,0,0,0.55)] border border-[#a98b5d]"
            >
              <h3 className="font-display font-black text-2xl tracking-tight mb-1">
                PIN YOURS
              </h3>
              <p className="text-xs text-[#4b3825] leading-relaxed mb-5">
                What is looping right now? Write it down and stick it up.
              </p>

              <div className="space-y-4">
                <div>
                  <label
                    htmlFor="song-title-input"
                    className="block font-mono text-[10px] font-semibold tracking-[0.16em] uppercase text-[#4d3924] mb-1.5"
                  >
                    Song title
                  </label>
                  <input
                    id="song-title-input"
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    maxLength={FIELD_LIMITS.SONG_TITLE_MAX}
                    placeholder="Dancing Queen"
                    className="w-full bg-[#f4edd9] border border-[#8e744e] px-3.5 py-2.5 text-sm font-display italic text-[#1e140c] placeholder:text-[#968368] focus:outline-none focus:border-[#e86228]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="song-artist-input"
                    className="block font-mono text-[10px] font-semibold tracking-[0.16em] uppercase text-[#4d3924] mb-1.5"
                  >
                    Artist
                  </label>
                  <input
                    id="song-artist-input"
                    type="text"
                    value={artist}
                    onChange={(e) => setArtist(e.target.value)}
                    maxLength={FIELD_LIMITS.ARTIST_MAX}
                    placeholder="ABBA"
                    className="w-full bg-[#f4edd9] border border-[#8e744e] px-3.5 py-2.5 text-sm font-display italic text-[#1e140c] placeholder:text-[#968368] focus:outline-none focus:border-[#e86228]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="song-trigger-select"
                    className="block font-mono text-[10px] font-semibold tracking-[0.16em] uppercase text-[#4d3924] mb-1.5"
                  >
                    Trigger tag
                  </label>
                  <select
                    id="song-trigger-select"
                    value={trigger}
                    onChange={(e) => setTrigger(e.target.value as EarwormTrigger)}
                    className="w-full bg-[#f4edd9] border border-[#8e744e] px-3.5 py-2.5 text-xs font-mono text-[#1e140c] focus:outline-none focus:border-[#e86228]"
                  >
                    {TRIGGER_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="song-note-input"
                    className="block font-mono text-[10px] font-semibold tracking-[0.16em] uppercase text-[#4d3924] mb-1.5"
                  >
                    Lyric or note (optional)
                  </label>
                  <input
                    id="song-note-input"
                    type="text"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    maxLength={FIELD_LIMITS.NOTE_MAX}
                    placeholder="Only the chorus won't stop..."
                    className="w-full bg-[#f4edd9] border border-[#8e744e] px-3.5 py-2 text-xs text-[#1e140c] placeholder:text-[#968368] focus:outline-none focus:border-[#e86228]"
                  />
                </div>

                <label className="flex items-start gap-2.5 text-xs text-[#3b2a19] cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={shareCommunity}
                    onChange={(e) => setShareCommunity(e.target.checked)}
                    className="mt-0.5 accent-[#e86228]"
                  />
                  <span>Also pin anonymously to the Community Wall (first name only)</span>
                </label>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 bg-[#e86228] text-[#fff8ef] font-mono text-xs font-semibold tracking-[0.14em] uppercase hover:bg-[#f0733d] disabled:opacity-65 transition-colors shadow-sm"
                >
                  <Pin className="w-3.5 h-3.5" />
                  {submitting ? 'Pinning...' : 'Pin to the wall'}
                </button>

                {formMsg.text && (
                  <p
                    className={`font-mono text-[11px] leading-snug ${
                      formMsg.type === 'ok' ? 'text-[#2c4412]' : 'text-[#7c2309]'
                    }`}
                  >
                    {formMsg.text}
                  </p>
                )}

                {!user && (
                  <p className="font-mono text-[10px] text-[#4d3924] pt-2 border-t border-[#9a7f56]/50">
                    Sign in required to save your pins and view history across devices.
                  </p>
                )}
              </div>
            </form>
          </div>

          {/* Right Corkboard / History / Community View */}
          <div className="lg:col-span-8">
            {activeTab === 'wall' && (
              <div className="surface-cork border-[10px] sm:border-[12px] border-[#4b311e] p-5 sm:p-8 shadow-[inset_0_4px_24px_rgba(0,0,0,0.45),0_22px_50px_rgba(0,0,0,0.55)] min-h-[420px]">
                {!user ? (
                  <div>
                    <div className="bg-[#231811]/90 border border-[#5f432b] px-5 py-4 mb-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#f2be4c] mb-1">
                          Classic sample board
                        </p>
                        <p className="text-xs text-[#e2d3bc]">
                          Sign in with Google to save your own pins &amp; history. Upvotes below are saved locally.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={onOpenAuth}
                        className="px-4 py-2 bg-[#e86228] text-[#fff8ef] font-mono text-xs font-semibold uppercase tracking-wider hover:bg-[#f0733d] transition-colors whitespace-nowrap shrink-0"
                      >
                        Sign in
                      </button>
                    </div>

                    {filteredDemos.length === 0 ? (
                      <div className="py-16 text-center bg-[#231811]/75 border border-[#5f432b] px-4">
                        <p className="font-display italic text-xl text-[#f4ebd8] mb-2">
                          No sample songs under &ldquo;{triggerFilter}&rdquo;.
                        </p>
                        <button
                          type="button"
                          onClick={() => setTriggerFilter('All')}
                          className="font-mono text-xs uppercase tracking-wider text-[#f2be4c] border-b border-[#f2be4c] pb-0.5"
                        >
                          Show all tags
                        </button>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                        {filteredDemos.map((demo) => {
                          const totalVotes = demo.baseVotes + (localVotes[demo.id] || 0);
                          return (
                            <div
                              key={demo.id}
                              className={`relative ${demo.paper} ${demo.tilt} text-[#1d140e] p-5 pt-7 shadow-[0_10px_20px_rgba(0,0,0,0.38)] hover:rotate-0 transition-transform`}
                            >
                              <div
                                aria-hidden="true"
                                className="masking-tape absolute -top-3 left-1/2 -translate-x-1/2 w-16 h-6 rotate-1"
                              />
                              <h4 className="font-display italic font-bold text-lg leading-snug mb-1">
                                {demo.title}
                              </h4>
                              <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#5e4b36] mb-1">
                                {demo.artist}
                              </p>
                              <p className="font-mono text-[10px] text-[#705b43] mb-4">
                                {demo.trigger}
                              </p>
                              <div className="flex flex-wrap items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleQuickPinClassic(demo.title, demo.artist, demo.trigger)
                                  }
                                  className="px-2.5 py-1 border border-[#3e2f20] text-[10px] font-mono uppercase tracking-wider hover:bg-[#1d140e] hover:text-[#f4ebd8] transition-colors"
                                >
                                  Pin mine
                                </button>
                                <button
                                  type="button"
                                  onClick={() => bumpLocalVote(demo.id)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#1d140e]/10 border border-[#5e4b36] text-[10px] font-mono font-semibold hover:bg-[#e86228] hover:border-[#e86228] hover:text-[#fff8ef] transition-colors tabular-nums"
                                >
                                  <Heart className="w-3 h-3" />
                                  Me too! {totalVotes}
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                ) : loadingMySongs ? (
                  <div className="h-72 flex items-center justify-center font-mono text-xs uppercase tracking-widest text-[#f5e7cb]">
                    Loading your corkboard...
                  </div>
                ) : activeSongs.length === 0 ? (
                  <div className="h-72 flex flex-col items-center justify-center text-center bg-[#231811]/75 p-8 border border-[#5f432b]">
                    <p className="font-display italic font-bold text-2xl text-[#f4ebd8] mb-2">
                      Blessed silence — nothing stuck right now.
                    </p>
                    <p className="text-sm text-[#d4c3a8] max-w-sm mb-5">
                      Use the kraft note on the left to pin the next melody that refuses to leave your head.
                    </p>
                    {curedSongs.length > 0 && (
                      <button
                        type="button"
                        onClick={() => onTabChange('history')}
                        className="px-4 py-2 bg-[#f2be4c] text-[#1c130c] font-mono text-xs font-semibold uppercase tracking-wider hover:bg-[#f7cd6d]"
                      >
                        View {curedSongs.length} cured {curedSongs.length === 1 ? 'song' : 'songs'} in history
                      </button>
                    )}
                  </div>
                ) : filteredActiveSongs.length === 0 ? (
                  <div className="py-16 text-center bg-[#231811]/75 border border-[#5f432b] px-4">
                    <p className="font-display italic text-xl text-[#f4ebd8] mb-2">
                      No pinned songs tagged &ldquo;{triggerFilter}&rdquo;.
                    </p>
                    <button
                      type="button"
                      onClick={() => setTriggerFilter('All')}
                      className="font-mono text-xs uppercase tracking-wider text-[#f2be4c] border-b border-[#f2be4c] pb-0.5"
                    >
                      Show all pins
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredActiveSongs.map((song, idx) => {
                      const elapsedMin = Math.max(
                        0,
                        Math.floor((nowMs - song.pinnedAtMs) / 60000),
                      );
                      const isPickingCure = curingSongId === song.id;
                      const voteCount = Math.max(1, song.meTooCount || 1);

                      return (
                        <div
                          key={song.id}
                          className={`relative ${CARD_PAPERS[idx % CARD_PAPERS.length]} ${CARD_TILTS[idx % CARD_TILTS.length]} text-[#1d140e] p-5 pt-7 shadow-[0_12px_24px_rgba(0,0,0,0.42)] transition-transform hover:rotate-0`}
                        >
                          <div
                            aria-hidden="true"
                            className="masking-tape absolute -top-3 left-1/2 -translate-x-1/2 w-16 h-6 -rotate-1"
                          />
                          <div className="flex items-start justify-between gap-2 mb-1">
                            <h4 className="font-display italic font-bold text-lg leading-snug break-words">
                              {song.title}
                            </h4>
                            <button
                              type="button"
                              onClick={() => void handleDeleteSong(song)}
                              aria-label={`Remove ${song.title}`}
                              className="text-[#7d664a] hover:text-[#9c2f14] p-0.5 shrink-0"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#5c4935] mb-2">
                            {song.artist}
                          </p>
                          <p className="font-mono text-[10px] text-[#6d5840] mb-3 tabular-nums flex items-center gap-1.5">
                            <Clock className="w-3 h-3 shrink-0" />
                            <span>
                              {song.trigger} · {formatDurationMinutes(elapsedMin)}
                            </span>
                          </p>

                          {song.note && (
                            <p className="text-xs italic text-[#423221] mb-3 leading-snug">
                              &ldquo;{song.note}&rdquo;
                            </p>
                          )}

                          {isPickingCure ? (
                            <div className="space-y-2 pt-2 border-t border-[#9a8364]/60">
                              <select
                                value={selectedCure}
                                onChange={(e) => setSelectedCure(e.target.value as EarwormCure)}
                                className="w-full bg-[#fffaf0] border border-[#6e563b] px-2 py-1.5 font-mono text-[10px] text-[#1d140e]"
                              >
                                {CURE_OPTIONS.map((cure) => (
                                  <option key={cure} value={cure}>
                                    {cure}
                                  </option>
                                ))}
                              </select>
                              <div className="flex gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => void handleMarkCured(song, selectedCure)}
                                  className="flex-1 px-2.5 py-1.5 bg-[#1d140e] text-[#f4ebd8] font-mono text-[10px] uppercase tracking-wider hover:bg-[#352418]"
                                >
                                  Confirm
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setCuringSongId(null)}
                                  className="px-2.5 py-1.5 border border-[#6e563b] font-mono text-[10px] uppercase"
                                >
                                  Cancel
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedCure('Played full song');
                                  setCuringSongId(song.id);
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-[#3a2b1d] text-[10px] font-mono font-semibold uppercase tracking-wider hover:bg-[#1d140e] hover:text-[#f4ebd8] transition-colors"
                              >
                                Cured
                                <Check className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleBumpPersonalSong(song)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-[#1d140e]/10 border border-[#5e4b36] text-[10px] font-mono font-semibold hover:bg-[#e86228] hover:border-[#e86228] hover:text-[#fff8ef] transition-colors tabular-nums"
                              >
                                <Heart className="w-3 h-3" />
                                Me too! {voteCount}
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'history' && (
              <div className="bg-[#211710] border border-[#4f3928] p-5 sm:p-7 shadow-[0_18px_40px_rgba(0,0,0,0.45)] min-h-[420px]">
                {!user ? (
                  <div className="h-80 flex flex-col items-center justify-center text-center px-6">
                    <h3 className="font-display font-bold text-2xl text-[#f4ebd8] mb-2">
                      Your personal earworm archive
                    </h3>
                    <p className="text-sm text-[#c9b89c] max-w-md mb-6 leading-relaxed">
                      Sign in with Google to track every song that gets stuck, see your average time to cure, uncover your top triggers, and pull printable cure receipts.
                    </p>
                    <button
                      type="button"
                      onClick={onOpenAuth}
                      className="px-5 py-2.5 bg-[#e86228] text-[#fff8ef] font-mono text-xs font-semibold uppercase tracking-wider hover:bg-[#f0733d] transition-colors"
                    >
                      Sign in to view history
                    </button>
                  </div>
                ) : (
                  <div>
                    {/* Personal insight strip */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pb-6 mb-6 border-b border-[#3f2e21]">
                      <div>
                        <p className="font-mono text-[10px] uppercase tracking-wider text-[#ab977a] mb-1">
                          Total pinned
                        </p>
                        <p className="font-display font-bold text-2xl text-[#f4ebd8] tabular-nums">
                          {stats.total}
                        </p>
                      </div>
                      <div>
                        <p className="font-mono text-[10px] uppercase tracking-wider text-[#ab977a] mb-1">
                          Cured songs
                        </p>
                        <p className="font-display font-bold text-2xl text-[#b9c65b] tabular-nums">
                          {stats.cured}
                        </p>
                      </div>
                      <div>
                        <p className="font-mono text-[10px] uppercase tracking-wider text-[#ab977a] mb-1">
                          Avg time stuck
                        </p>
                        <p className="font-display font-bold text-2xl text-[#f2be4c] tabular-nums">
                          {stats.cured > 0 ? formatDurationMinutes(stats.avgMinutes) : '—'}
                        </p>
                      </div>
                      <div>
                        <p className="font-mono text-[10px] uppercase tracking-wider text-[#ab977a] mb-1">
                          Top trigger
                        </p>
                        <p className="font-display font-bold text-xl text-[#f4ead5] truncate">
                          {stats.topTrigger}
                        </p>
                      </div>
                    </div>

                    {/* Trigger breakdown bars */}
                    {stats.triggerBreakdown.length > 0 && (
                      <div className="mb-6 pb-6 border-b border-[#3f2e21]">
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                          <p className="font-mono text-[11px] uppercase tracking-wider text-[#d8b16a]">
                            Where earworms strike you most
                          </p>
                          <p className="font-mono text-[11px] text-[#ab977a]">
                            Top remedy: {stats.topCure}
                          </p>
                        </div>
                        <div className="space-y-2">
                          {stats.triggerBreakdown.slice(0, 4).map(([label, count]) => {
                            const pct = Math.round((count / stats.total) * 100);
                            return (
                              <div key={label} className="grid grid-cols-12 gap-3 items-center text-xs">
                                <span className="col-span-4 sm:col-span-3 font-mono text-[#e2d3bc] truncate">
                                  {label}
                                </span>
                                <div className="col-span-6 sm:col-span-7 h-2.5 bg-[#140e09] overflow-hidden">
                                  <div
                                    className="h-full bg-[#e86228]"
                                    style={{ width: `${pct}%` }}
                                  />
                                </div>
                                <span className="col-span-2 text-right font-mono text-[#ab977a] tabular-nums">
                                  {count} ({pct}%)
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Filter buttons */}
                    <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                      <div className="flex items-center gap-1 bg-[#140e09] p-1 border border-[#3a281b]">
                        {(['all', 'active', 'cured'] as const).map((mode) => (
                          <button
                            key={mode}
                            type="button"
                            onClick={() => setHistoryFilter(mode)}
                            className={`px-3 py-1 text-[11px] font-mono uppercase tracking-wider transition-colors ${
                              historyFilter === mode
                                ? 'bg-[#967f58] text-[#1a110a] font-semibold'
                                : 'text-[#b7a386] hover:text-[#f4ebd8]'
                            }`}
                          >
                            {mode}
                          </button>
                        ))}
                      </div>
                      <span className="font-mono text-[11px] text-[#a69275] tabular-nums">
                        Showing {filteredHistory.length}{' '}
                        {filteredHistory.length === 1 ? 'record' : 'records'}
                      </span>
                    </div>

                    {filteredHistory.length === 0 ? (
                      <p className="py-10 text-center font-mono text-xs text-[#a69275]">
                        No stuck songs match this filter yet.
                      </p>
                    ) : (
                      <div className="divide-y divide-[#3a2a1e]">
                        {filteredHistory.map((song) => (
                          <div
                            key={song.id}
                            className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                          >
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-baseline gap-2">
                                <span className="font-display italic font-bold text-lg text-[#f4ead5]">
                                  {song.title}
                                </span>
                                <span className="font-mono text-xs text-[#b5a082]">
                                  by {song.artist}
                                </span>
                              </div>
                              <p className="font-mono text-[11px] text-[#a49174] mt-1 tabular-nums">
                                {song.status === 'cured' ? 'Cured' : 'Still stuck'} · {song.trigger}
                                {song.cureUsed ? ` · ${song.cureUsed}` : ''}
                                {song.status === 'cured'
                                  ? ` · ${formatDurationMinutes(song.durationMinutes)}`
                                  : ` · ${new Date(song.pinnedAtMs).toLocaleDateString()}`}
                              </p>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              {song.status === 'cured' && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => setReceiptSong(song)}
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#2e2117] border border-[#5a422e] text-[10px] font-mono uppercase tracking-wider text-[#f2be4c] hover:bg-[#3c2b1e]"
                                  >
                                    <Receipt className="w-3 h-3" />
                                    Receipt
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => void handleRelapse(song)}
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#4a3525] text-[10px] font-mono uppercase tracking-wider text-[#d2c0a5] hover:text-[#fff1d6]"
                                  >
                                    <RotateCcw className="w-3 h-3" />
                                    Stuck again
                                  </button>
                                </>
                              )}
                              <button
                                type="button"
                                onClick={() => void handleDeleteSong(song)}
                                aria-label={`Delete ${song.title}`}
                                className="p-1.5 text-[#8f795e] hover:text-[#f07c4f]"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'community' && (
              <div className="surface-cork border-[10px] sm:border-[12px] border-[#4b311e] p-5 sm:p-8 shadow-[inset_0_4px_24px_rgba(0,0,0,0.45),0_22px_50px_rgba(0,0,0,0.55)] min-h-[420px]">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-6 bg-[#231811]/90 border border-[#5f432b] px-4 py-3">
                  <div>
                    <p className="font-mono text-[11px] uppercase tracking-wider text-[#f2be4c]">
                      Shared Corkboard
                    </p>
                    <p className="text-xs text-[#dfd0b8]">
                      Songs currently haunting other listeners. Click &ldquo;Me too!&rdquo; to bump a track up the chart.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void loadCommunity()}
                    className="px-3 py-1.5 border border-[#7c5c3e] font-mono text-[10px] uppercase tracking-wider text-[#f4ead5] hover:bg-[#3a281a]"
                  >
                    Refresh
                  </button>
                </div>

                {communityMsg && (
                  <p className="mb-4 font-mono text-xs bg-[#1c130d]/90 text-[#f2be4c] px-4 py-2 border border-[#5f432b]">
                    {communityMsg}
                  </p>
                )}

                {loadingCommunity ? (
                  <div className="h-64 flex items-center justify-center font-mono text-xs uppercase tracking-widest text-[#f5e7cb]">
                    Reading the community board...
                  </div>
                ) : filteredCommunitySongs.length === 0 ? (
                  <div className="h-64 flex flex-col items-center justify-center text-center bg-[#231811]/75 border border-[#5f432b] p-6">
                    <p className="font-display italic font-bold text-xl text-[#f4ebd8] mb-2">
                      {triggerFilter === 'All'
                        ? 'Be the first to pin a song here.'
                        : `No community songs tagged "${triggerFilter}".`}
                    </p>
                    <p className="text-xs text-[#d1c0a6] max-w-sm">
                      {triggerFilter === 'All'
                        ? 'Check "Also pin anonymously to the Community Wall" on the left form after signing in.'
                        : 'Try another trigger tag or view all community songs.'}
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredCommunitySongs.map((song, idx) => {
                      const displayCount =
                        song.meTooCount + (user ? 0 : localVotes[`comm-${song.id}`] || 0);
                      return (
                        <div
                          key={song.id}
                          className={`relative ${CARD_PAPERS[idx % CARD_PAPERS.length]} ${CARD_TILTS[idx % CARD_TILTS.length]} text-[#1d140e] p-5 pt-7 shadow-[0_12px_24px_rgba(0,0,0,0.42)]`}
                        >
                          <div
                            aria-hidden="true"
                            className="masking-tape absolute -top-3 left-1/2 -translate-x-1/2 w-16 h-6 rotate-1"
                          />
                          <h4 className="font-display italic font-bold text-lg leading-snug mb-1">
                            {song.title}
                          </h4>
                          <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#5e4b36] mb-1">
                            {song.artist}
                          </p>
                          <p className="font-mono text-[10px] text-[#705b43] mb-4">
                            {song.trigger} · via {song.authorLabel}
                          </p>
                          <button
                            type="button"
                            onClick={() => void handleMeToo(song)}
                            disabled={Boolean(votedIds[song.id])}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#3a2b1d] text-[10px] font-mono font-semibold uppercase tracking-wider hover:bg-[#e86228] hover:border-[#e86228] hover:text-[#fff8ef] disabled:bg-[#1d140e] disabled:text-[#f2be4c] transition-colors tabular-nums"
                          >
                            <Heart className="w-3 h-3" />
                            Me too! {displayCount}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Classic Checkerboard Diner / Record Shop Floor Strip */}
      <div className="w-full h-24 surface-checkerboard" aria-hidden="true" />

      <ReceiptModal song={receiptSong} onClose={() => setReceiptSong(null)} />
    </section>
  );
}
