import {
  collection,
  doc,
  setDoc,
  getDoc,
  getDocs,
  query,
  orderBy,
  limit,
  serverTimestamp,
  where,
  Timestamp,
} from 'firebase/firestore';
import { db } from './firebase';
import { getCurrentPilot } from './pilotAuthService';
import { Difficulty } from '../store';

export interface LeaderboardEntry {
  id?: string;
  userId: string;
  userEmail?: string;
  username?: string;
  displayName: string;
  photoURL?: string;
  highScore: number;
  maxLevel: number;
  difficulty: Difficulty;
  totalRings: number;
  updatedAt?: Timestamp | null;
}

const LEADERBOARD_COLLECTION = 'leaderboard';
const USERS_COLLECTION = 'users';

/**
 * Submit or update the user's high score to the global Firestore leaderboard
 */
export async function submitScoreToLeaderboard(data: {
  score: number;
  level: number;
  difficulty: Difficulty;
  rings: number;
}): Promise<void> {
  const currentPilot = getCurrentPilot();
  if (!currentPilot) return; // Pilot must be authenticated with username & password

  try {
    const userId = currentPilot.uid;
    const displayName = currentPilot.displayName || currentPilot.username || 'Pilot';

    const userDocRef = doc(db, LEADERBOARD_COLLECTION, userId);
    const existingSnap = await getDoc(userDocRef);

    let shouldUpdate = true;
    let currentBest = data.score;
    let maxLvl = data.level;
    let ringsSum = data.rings;

    if (existingSnap.exists()) {
      const existingData = existingSnap.data() as LeaderboardEntry;
      currentBest = Math.max(existingData.highScore || 0, data.score);
      maxLvl = Math.max(existingData.maxLevel || 1, data.level);
      ringsSum = (existingData.totalRings || 0) + data.rings;

      // Only update if score is better or progress increased
      if (existingData.highScore >= currentBest && existingData.maxLevel >= maxLvl) {
        shouldUpdate = false;
      }
    }

    if (shouldUpdate) {
      await setDoc(
        userDocRef,
        {
          userId,
          username: displayName,
          displayName,
          highScore: currentBest,
          maxLevel: maxLvl,
          difficulty: data.difficulty,
          totalRings: ringsSum,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    }

    // Also update user profile doc
    const profileRef = doc(db, USERS_COLLECTION, userId);
    await setDoc(
      profileRef,
      {
        username: displayName,
        displayName,
        lastPlayed: serverTimestamp(),
      },
      { merge: true }
    );
  } catch (err) {
    console.error('Error submitting score to leaderboard:', err);
  }
}

/**
 * Fetch top pilot rankings from the global Firestore collection
 */
export async function fetchTopLeaderboard(
  selectedDifficulty?: Difficulty | 'all',
  maxResults = 50
): Promise<LeaderboardEntry[]> {
  try {
    const colRef = collection(db, LEADERBOARD_COLLECTION);
    let q;

    if (selectedDifficulty && selectedDifficulty !== 'all') {
      q = query(
        colRef,
        where('difficulty', '==', selectedDifficulty),
        orderBy('highScore', 'desc'),
        limit(maxResults)
      );
    } else {
      q = query(colRef, orderBy('highScore', 'desc'), limit(maxResults));
    }

    const snapshot = await getDocs(q);
    const results: LeaderboardEntry[] = [];
    snapshot.forEach((docSnap) => {
      results.push({
        id: docSnap.id,
        ...(docSnap.data() as LeaderboardEntry),
      });
    });

    return results;
  } catch (err) {
    console.error('Error fetching global leaderboard:', err);
    return [];
  }
}
