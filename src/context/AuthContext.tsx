import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import { FIELD_LIMITS, UserProfile } from '../lib/constants';

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  authReady: boolean;
  authError: string | null;
  signingIn: boolean;
  signInWithGoogle: () => Promise<boolean>;
  signOutUser: () => Promise<void>;
  clearAuthError: () => void;
  recordGameStats: (update: {
    puzzleSolvedDelta?: number;
    puzzleStreakCandidate?: number;
    rhythmScoreCandidate?: number;
  }) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

async function ensureUserProfile(firebaseUser: User): Promise<UserProfile | null> {
  const path = `users/${firebaseUser.uid}`;
  const ref = doc(db, 'users', firebaseUser.uid);

  let snap;
  try {
    snap = await getDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  if (snap.exists()) {
    const data = snap.data() as UserProfile;
    return {
      uid: data.uid,
      displayName: data.displayName,
      email: data.email,
      photoURL: data.photoURL || '',
      puzzleSolved: Number(data.puzzleSolved ?? 0),
      puzzleStreak: Number(data.puzzleStreak ?? 0),
      bestRhythmScore: Number(data.bestRhythmScore ?? 0),
    };
  }

  const email = (firebaseUser.email || '').trim().slice(0, 160);
  if (!email) {
    return null;
  }

  const displayName = (firebaseUser.displayName || email.split('@')[0] || 'Listener')
    .trim()
    .slice(0, FIELD_LIMITS.DISPLAY_NAME_MAX);
  const photoURL = (firebaseUser.photoURL || '').slice(0, 500);

  const payload = {
    uid: firebaseUser.uid,
    displayName,
    email,
    photoURL,
    puzzleSolved: 0,
    puzzleStreak: 0,
    bestRhythmScore: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(ref, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }

  return {
    uid: firebaseUser.uid,
    displayName,
    email,
    photoURL,
    puzzleSolved: 0,
    puzzleStreak: 0,
    bestRhythmScore: 0,
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        try {
          const loaded = await ensureUserProfile(firebaseUser);
          setProfile(loaded);
          setAuthError(null);
        } catch (err) {
          console.error('Failed to load profile:', err);
          setAuthError('Could not load your saved profile right now.');
          setProfile(null);
        }
      } else {
        setProfile(null);
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  const signInWithGoogle = useCallback(async () => {
    setSigningIn(true);
    setAuthError(null);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      if (cred.user) {
        const loaded = await ensureUserProfile(cred.user);
        setProfile(loaded);
      }
      return true;
    } catch (error: unknown) {
      const code =
        typeof error === 'object' && error && 'code' in error
          ? String((error as { code: unknown }).code)
          : '';
      if (code === 'auth/popup-closed-by-user') {
        setAuthError(null);
      } else if (code === 'auth/popup-blocked') {
        setAuthError('Sign-in popup was blocked by your browser. Please allow popups and try again.');
      } else {
        setAuthError('Sign-in did not complete. Please try again.');
      }
      return false;
    } finally {
      setSigningIn(false);
    }
  }, []);

  const signOutUser = useCallback(async () => {
    try {
      await signOut(auth);
      setProfile(null);
      setAuthError(null);
    } catch {
      setAuthError('Could not sign out cleanly. Please refresh and try again.');
    }
  }, []);

  const clearAuthError = useCallback(() => setAuthError(null), []);

  const recordGameStats = useCallback(
    async ({
      puzzleSolvedDelta = 0,
      puzzleStreakCandidate = 0,
      rhythmScoreCandidate = 0,
    }: {
      puzzleSolvedDelta?: number;
      puzzleStreakCandidate?: number;
      rhythmScoreCandidate?: number;
    }) => {
      if (!user || !profile) return;

      const nextSolved = Math.min(100000, profile.puzzleSolved + Math.max(0, puzzleSolvedDelta));
      const nextStreak = Math.min(10000, Math.max(profile.puzzleStreak, puzzleStreakCandidate));
      const nextRhythm = Math.min(100000, Math.max(profile.bestRhythmScore, rhythmScoreCandidate));

      if (
        nextSolved === profile.puzzleSolved &&
        nextStreak === profile.puzzleStreak &&
        nextRhythm === profile.bestRhythmScore
      ) {
        return;
      }

      const path = `users/${user.uid}`;
      const ref = doc(db, 'users', user.uid);
      try {
        await updateDoc(ref, {
          puzzleSolved: nextSolved,
          puzzleStreak: nextStreak,
          bestRhythmScore: nextRhythm,
          updatedAt: serverTimestamp(),
        });
        setProfile((prev) =>
          prev
            ? {
                ...prev,
                puzzleSolved: nextSolved,
                puzzleStreak: nextStreak,
                bestRhythmScore: nextRhythm,
              }
            : prev,
        );
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    },
    [user, profile],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      profile,
      authReady,
      authError,
      signingIn,
      signInWithGoogle,
      signOutUser,
      clearAuthError,
      recordGameStats,
    }),
    [
      user,
      profile,
      authReady,
      authError,
      signingIn,
      signInWithGoogle,
      signOutUser,
      clearAuthError,
      recordGameStats,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
