import React, { useEffect, useState } from "react";
import Login from "./pages/login";
import AdminDashboard from "./pages/AdminDashboard";
import CoachDashboard from "./pages/CoachDashboard";
import PlayerDashboard from "./pages/PlayerDashboard";
import { Toaster } from "sonner";

export default function App() {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    try {
      const stored = localStorage.getItem("morabi_session");
      if (stored) {
        setSession(JSON.parse(stored));
      }
    } catch (err) {
      console.error("خطا در خواندن session:", err);
      localStorage.removeItem("morabi_session");
    } finally {
      setLoading(false);
    }
  }, []);

  const handleLogin = (user) => {
    localStorage.setItem("morabi_session", JSON.stringify(user));
    setSession(user);
  };

  const handleLogout = () => {
    localStorage.removeItem("morabi_session");
    setSession(null);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        در حال بارگذاری...
        {/* Toast باید همیشه رندر بشه */}
        <Toaster position="top-center" richColors />
      </div>
    );
  }

  if (!session) {
    return (
      <>
        <Login onLogin={handleLogin} />
        <Toaster position="top-center" richColors />
      </>
    );
  }

  return (
    <>
      {session.role === "admin" && (
        <AdminDashboard session={session} onLogout={handleLogout} />
      )}
      {session.role === "coach" && (
        <CoachDashboard session={session} onLogout={handleLogout} />
      )}
      {session.role === "player" && (
        <PlayerDashboard session={session} onLogout={handleLogout} />
      )}
      {/* 🔹 Toaster اینجاست و همه جا کار میکنه */}
      <Toaster position="top-center" richColors />
    </>
  );
}
