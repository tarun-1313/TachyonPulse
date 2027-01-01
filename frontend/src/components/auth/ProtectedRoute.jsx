import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

export default function ProtectedRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#080D18] text-[#E5ECF5]">
        <div className="flex flex-col items-center gap-3 rounded-xl border border-white/[0.08] bg-[#111C2D] px-8 py-6 shadow-xl">
          <div className="h-7 w-7 animate-spin rounded-full border-2 border-[#45D6C5] border-t-transparent" />
          <p className="text-xs font-medium text-[#8E9FB8]">
            Verifying TachyonPulse session...
          </p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children;
}
