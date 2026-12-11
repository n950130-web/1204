import { initializeApp } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-app.js";
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, setPersistence, browserLocalPersistence } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js";

// Firebase Console > Project settings > Your apps.
export const firebaseConfig = {
  apiKey: "AIzaSyCbTAglKMbJYVnLmRND5B4XjXceQxAt2DQ",
  authDomain: "project-b-949af.firebaseapp.com",
  projectId: "project-b-949af",
  storageBucket: "project-b-949af.firebasestorage.app",
  messagingSenderId: "157133551374",
  appId: "1:157133551374:web:760734a6e73b61bb99c95f",
  measurementId: "G-607RMSEZNL",
};

export const isFirebaseConfigured = Object.values(firebaseConfig).every((value) => value && !value.startsWith("YOUR_"));
export const auth = isFirebaseConfigured ? getAuth(initializeApp(firebaseConfig)) : null;
const googleProvider = new GoogleAuthProvider();

export async function restoreFirebaseSession() {
  if (!auth) return null;
  await auth.authStateReady();
  return auth.currentUser;
}

export async function signInWithGoogle() {
  if (!auth) throw new Error("尚未設定 Firebase。請先在 js/services/firebase-auth.js 填入 Firebase Web App 設定值。");
  await setPersistence(auth, browserLocalPersistence);
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutFirebase() {
  if (auth) await signOut(auth);
}
