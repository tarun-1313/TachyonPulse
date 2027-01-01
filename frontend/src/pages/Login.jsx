import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import LoginForm from "../components/auth/LoginForm";
import { useAuth } from "../context/AuthContext";

export default function Login() {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();
  const destination = location.state?.from?.pathname || "/dashboard";

  if (!loading && isAuthenticated) {
    return <Navigate to={destination} replace />;
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#080D18] px-4 py-12 text-[#E5ECF5]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 left-1/2 h-[420px] w-[720px] -translate-x-1/2 rounded-full bg-gradient-to-r from-[#45D6C5]/15 via-[#648CFF]/15 to-[#A78BFA]/15 blur-[130px]"
      />
      <div className="relative z-10 w-full max-w-md">
        <LoginForm />
      </div>
    </div>
  );
}
