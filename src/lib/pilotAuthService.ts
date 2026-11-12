import { doc, getDoc, setDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { db } from './firebase';

export interface PilotUser {
  uid: string;
  username: string;
  displayName: string;
  createdAt?: number;
}

const PILOT_SESSION_KEY = 'neonrider_pilot_session';
const PILOT_ACCOUNTS_COLLECTION = 'pilot_accounts';
const USERS_COLLECTION = 'users';

type AuthListener = (user: PilotUser | null) => void;
const listeners = new Set<AuthListener>();

// Current in-memory session
let currentPilot: PilotUser | null = (() => {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(PILOT_SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
})();

function notifyListeners(user: PilotUser | null) {
  currentPilot = user;
  listeners.forEach((listener) => {
    try {
      listener(user);
    } catch (err) {
      console.error('Error in auth listener:', err);
    }
  });
}

/**
 * Generate cryptographic SHA-256 hash using native Web Crypto API
 */
async function hashPassword(password: string, salt: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(password + salt + '_NEON_RIDER_CRYPTO_V1_');
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Generate a random cryptographic salt
 */
function generateSalt(): string {
  const array = new Uint8Array(16);
  crypto.getRandomValues(array);
  return Array.from(array).map((b) => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Get currently authenticated pilot
 */
export function getCurrentPilot(): PilotUser | null {
  return currentPilot;
}

/**
 * Listen to pilot auth state changes
 */
export function onPilotAuthStateChanged(callback: AuthListener): () => void {
  listeners.add(callback);
  // Immediately emit current state
  callback(currentPilot);
  return () => {
    listeners.delete(callback);
  };
}

/**
 * Register a new pilot with a username and password
 */
export async function registerPilot(username: string, password: string): Promise<PilotUser> {
  const cleanUsername = username.trim();
  const usernameKey = cleanUsername.toLowerCase();

  if (!cleanUsername) {
    throw new Error('Please enter a pilot username.');
  }

  if (cleanUsername.length < 3) {
    throw new Error('Pilot username must be at least 3 characters.');
  }

  if (cleanUsername.length > 20) {
    throw new Error('Pilot username cannot exceed 20 characters.');
  }

  if (!/^[a-zA-Z0-9_.-]+$/.test(cleanUsername)) {
    throw new Error('Username can only contain letters, numbers, underscores, dashes, and dots.');
  }

  if (password.length < 6) {
    throw new Error('Password must be at least 6 characters.');
  }

  // Check if callsign already exists in Firestore
  const accountDocRef = doc(db, PILOT_ACCOUNTS_COLLECTION, usernameKey);
  const existingDoc = await getDoc(accountDocRef);

  if (existingDoc.exists()) {
    throw new Error(`The callsign '${cleanUsername}' is already taken. Please choose another username or log in.`);
  }

  // Generate unique pilot ID and salt/hash password
  const pilotId = `pilot_${Date.now().toString(36)}_${Math.random().toString(36).substring(2, 8)}`;
  const salt = generateSalt();
  const passwordHash = await hashPassword(password, salt);

  const accountData = {
    uid: pilotId,
    username: cleanUsername,
    usernameLower: usernameKey,
    passwordHash,
    salt,
    createdAt: serverTimestamp(),
    lastLogin: serverTimestamp(),
  };

  // Save account credentials in Firestore
  await setDoc(accountDocRef, accountData);

  // Save public user profile
  await setDoc(
    doc(db, USERS_COLLECTION, pilotId),
    {
      uid: pilotId,
      username: cleanUsername,
      displayName: cleanUsername,
      createdAt: serverTimestamp(),
      lastLogin: serverTimestamp(),
    },
    { merge: true }
  );

  const pilotUser: PilotUser = {
    uid: pilotId,
    username: cleanUsername,
    displayName: cleanUsername,
    createdAt: Date.now(),
  };

  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(PILOT_SESSION_KEY, JSON.stringify(pilotUser));
    } catch {
      // Ignore local storage quota errors
    }
  }

  notifyListeners(pilotUser);
  return pilotUser;
}

/**
 * Log in an existing pilot with username and password
 */
export async function loginPilot(username: string, password: string): Promise<PilotUser> {
  const cleanUsername = username.trim();
  const usernameKey = cleanUsername.toLowerCase();

  if (!cleanUsername) {
    throw new Error('Please enter your pilot username.');
  }

  if (!password) {
    throw new Error('Please enter your password.');
  }

  const accountDocRef = doc(db, PILOT_ACCOUNTS_COLLECTION, usernameKey);
  const docSnap = await getDoc(accountDocRef);

  if (!docSnap.exists()) {
    throw new Error(`Pilot callsign '${cleanUsername}' was not found. Please check your username or register.`);
  }

  const data = docSnap.data();
  const storedHash = data.passwordHash;
  const storedSalt = data.salt;

  if (!storedHash || !storedSalt) {
    throw new Error('Corrupted pilot profile credentials. Please contact support or register a new callsign.');
  }

  // Verify password hash
  const computedHash = await hashPassword(password, storedSalt);
  if (computedHash !== storedHash) {
    throw new Error(`Incorrect password for pilot '${cleanUsername}'. Please try again.`);
  }

  // Update last login timestamp in background
  updateDoc(accountDocRef, {
    lastLogin: serverTimestamp(),
  }).catch(() => {});

  const pilotId = data.uid || `pilot_${usernameKey}`;
  const displayName = data.username || cleanUsername;

  const pilotUser: PilotUser = {
    uid: pilotId,
    username: displayName,
    displayName,
    createdAt: data.createdAt?.toMillis ? data.createdAt.toMillis() : Date.now(),
  };

  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(PILOT_SESSION_KEY, JSON.stringify(pilotUser));
    } catch {
      // Ignore
    }
  }

  notifyListeners(pilotUser);
  return pilotUser;
}

/**
 * Sign out current pilot session
 */
export function signOutPilot(): void {
  if (typeof window !== 'undefined') {
    try {
      localStorage.removeItem(PILOT_SESSION_KEY);
    } catch {
      // Ignore
    }
  }
  notifyListeners(null);
}
