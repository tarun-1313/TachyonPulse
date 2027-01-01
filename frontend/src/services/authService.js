import {
  browserLocalPersistence,
  browserSessionPersistence,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  updateProfile,
} from "firebase/auth";
import { auth, firebaseConfigError, googleProvider, isFirebaseConfigured } from "../firebase";

const ERROR_MESSAGES = {
  "auth/invalid-email": "Please enter a valid email address.",
  "auth/weak-password": "Password must be at least 6 characters long.",
  "auth/wrong-password": "Incorrect email or password. Please try again.",
  "auth/invalid-credential": "Incorrect email or password. Please try again.",
  "auth/user-not-found": "No account found with that email address.",
  "auth/email-already-in-use": "An account with this email is already registered.",
  "auth/too-many-requests": "Too many attempts. Please wait a moment and try again.",
  "auth/network-request-failed": "Network error. Check your internet connection and try again.",
  "auth/popup-closed-by-user": "Google sign-in was cancelled before completion.",
  "auth/cancelled-popup-request": "Sign-in popup was superseded by another request.",
  "auth/popup-blocked": "Sign-in popup was blocked by your browser. Redirecting instead...",
  "auth/unauthorized-domain":
    "This domain is not authorized for Firebase sign-in. Add it in Firebase Console -> Authentication -> Settings -> Authorized domains.",
  "auth/user-disabled": "This account has been disabled. Contact support.",
};

export function mapFirebaseAuthError(err) {
  if (!err) return "Authentication failed. Please try again.";
  const code = err.code || "";
  if (ERROR_MESSAGES[code]) return ERROR_MESSAGES[code];
  if (err.message && !err.message.includes("Firebase:")) return err.message;
  return "Authentication could not be completed. Please verify your details and try again.";
}

function ensureAuthReady() {
  if (!isFirebaseConfigured || !auth) {
    throw new Error(firebaseConfigError || "Firebase Authentication is not configured.");
  }
}

export async function registerWithEmail({ fullName, email, password }) {
  ensureAuthReady();
  const credential = await createUserWithEmailAndPassword(auth, email.trim(), password);
  if (fullName && fullName.trim()) {
    await updateProfile(credential.user, { displayName: fullName.trim() });
  }
  try {
    await sendEmailVerification(credential.user);
  } catch {
    // Non-fatal if verification email rate-limits or fails
  }
  return credential.user;
}

export async function loginWithEmail({ email, password, rememberMe = true }) {
  ensureAuthReady();
  await setPersistence(
    auth,
    rememberMe ? browserLocalPersistence : browserSessionPersistence
  );
  const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
  return credential.user;
}

export async function loginWithGoogle() {
  ensureAuthReady();
  try {
    const credential = await signInWithPopup(auth, googleProvider);
    return credential.user;
  } catch (err) {
    if (
      err?.code === "auth/popup-blocked" ||
      err?.code === "auth/operation-not-supported-in-this-environment"
    ) {
      await signInWithRedirect(auth, googleProvider);
      return null;
    }
    throw err;
  }
}

export async function resetPassword(email) {
  ensureAuthReady();
  await sendPasswordResetEmail(auth, email.trim());
}

export async function resendVerificationEmail() {
  ensureAuthReady();
  if (auth.currentUser) {
    await sendEmailVerification(auth.currentUser);
  }
}

export async function logoutUser() {
  if (!auth) return;
  await signOut(auth);
}
