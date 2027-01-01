import React, { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Eye, EyeOff, Lock, Mail } from "lucide-react";
import {
  loginWithEmail,
  loginWithGoogle,
  mapFirebaseAuthError,
  resetPassword,
} from "../../services/authService";
import { useAuth } from "../../context/AuthContext";

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
      />
    </svg>
  );
}

export default function LoginForm() {
  const { firebaseConfigured, configError } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const destination = location.state?.from?.pathname || "/dashboard";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setInfo("");
    if (!email.trim() || !password) {
      setError("Please enter both your email address and password.");
      return;
    }
    setSubmitting(true);
    try {
      await loginWithEmail({ email, password, rememberMe });
      navigate(destination, { replace: true });
    } catch (err) {
      setError(mapFirebaseAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogle = async () => {
    setError("");
    setInfo("");
    setSubmitting(true);
    try {
      const user = await loginWithGoogle();
      if (user) {
        navigate(destination, { replace: true });
      }
    } catch (err) {
      setError(mapFirebaseAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotPassword = async () => {
    setError("");
    setInfo("");
    if (!email.trim()) {
      setError("Enter your email address above first, then click Forgot password.");
      return;
    }
    setSubmitting(true);
    try {
      await resetPassword(email);
      setInfo(`Password reset email sent to ${email.trim()}. Check your inbox.`);
    } catch (err) {
      setError(mapFirebaseAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="w-full max-w-md rounded-2xl border border-white/[0.08] bg-[#111C2D]/90 p-7 shadow-2xl shadow-black/60 backdrop-blur-xl">
      <div className="mb-6 text-center">
        <Link to="/" className="inline-flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#648CFF]/25 bg-gradient-to-br from-[#45D6C5]/15 to-[#648CFF]/10">
            <svg
              viewBox="0 0 24 24"
              className="h-5 w-5 text-[#45D6C5]"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M3 12h4l3-7 4 14 3-7h4" />
            </svg>
          </div>
          <span className="text-lg font-bold tracking-tight text-[#E5ECF5]">
            TachyonPulse
          </span>
        </Link>
        <h1 className="mt-4 text-xl font-bold text-[#E5ECF5]">Welcome back</h1>
        <p className="mt-1 text-xs text-[#8E9FB8]">
          Sign in to access your Python observability &amp; APM dashboard
        </p>
      </div>

      {!firebaseConfigured && (
        <div className="mb-4 rounded-xl border border-[#F5B85B]/30 bg-[#F5B85B]/10 p-3 text-xs text-[#F5B85B]">
          {configError}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mb-4 rounded-xl border border-[#F16D83]/30 bg-[#F16D83]/10 p-3 text-xs text-[#F16D83]"
        >
          {error}
        </div>
      )}

      {info && (
        <div className="mb-4 rounded-xl border border-[#45D6C5]/30 bg-[#45D6C5]/10 p-3 text-xs text-[#45D6C5]">
          {info}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div>
          <label
            htmlFor="login-email"
            className="mb-1.5 block text-xs font-medium text-[#C5D1E3]"
          >
            Email address
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#718096]" />
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="developer@company.com"
              className="w-full rounded-xl border border-white/[0.08] bg-[#080D18] py-2.5 pl-9 pr-3 text-sm text-[#E5ECF5] placeholder-[#6F829E] focus:border-[#648CFF] focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="login-password"
            className="mb-1.5 block text-xs font-medium text-[#C5D1E3]"
          >
            Password
          </label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#718096]" />
            <input
              id="login-password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="w-full rounded-xl border border-white/[0.08] bg-[#080D18] py-2.5 pl-9 pr-10 text-sm text-[#E5ECF5] placeholder-[#6F829E] focus:border-[#648CFF] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8E9FB8] hover:text-[#E5ECF5]"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs">
          <label className="inline-flex cursor-pointer items-center gap-2 text-[#8E9FB8]">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="h-3.5 w-3.5 rounded border-white/20 bg-[#080D18] accent-[#45D6C5]"
            />
            Remember me
          </label>
          <button
            type="button"
            onClick={handleForgotPassword}
            disabled={submitting}
            className="font-medium text-[#648CFF] hover:text-[#45D6C5]"
          >
            Forgot password?
          </button>
        </div>

        <button
          type="submit"
          disabled={submitting || !firebaseConfigured}
          className="w-full rounded-xl bg-[#45D6C5] py-2.5 text-sm font-semibold text-[#080D18] shadow-lg shadow-[#45D6C5]/15 transition hover:bg-[#5ce0d0] disabled:opacity-60"
        >
          {submitting ? "Signing in..." : "Sign In"}
        </button>
      </form>

      <div className="my-5 flex items-center gap-3">
        <div className="h-px flex-1 bg-white/[0.08]" />
        <span className="text-[11px] uppercase tracking-wider text-[#718096]">
          or continue with
        </span>
        <div className="h-px flex-1 bg-white/[0.08]" />
      </div>

      <button
        type="button"
        onClick={handleGoogle}
        disabled={submitting || !firebaseConfigured}
        className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-white/[0.1] bg-[#1D2B40] py-2.5 text-sm font-medium text-[#E5ECF5] transition hover:bg-[#243550] disabled:opacity-60"
      >
        <GoogleIcon />
        Continue with Google
      </button>

      <p className="mt-6 text-center text-xs text-[#8E9FB8]">
        Don&apos;t have an account?{" "}
        <Link to="/register" className="font-semibold text-[#45D6C5] hover:underline">
          Create an account
        </Link>
      </p>
    </div>
  );
}
