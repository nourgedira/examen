import { Navigate, NavLink, Route, Routes } from "react-router-dom";
import { ReactNode } from "react";
import { useAuth } from "./auth";
import Login from "./pages/Login";
import Documents from "./pages/Documents";
import Chat from "./pages/Chat";
import History from "./pages/History";
import Admin from "./pages/Admin";

function Protected({ children, admin = false }: { children: ReactNode; admin?: boolean }) {
  const { user, loading } = useAuth();
  if (loading) return <p className="center">Chargement…</p>;
  if (!user) return <Navigate to="/login" replace />;
  if (admin && user.role !== "admin") return <Navigate to="/" replace />;
  return <>{children}</>;
}

export default function App() {
  const { user, logout } = useAuth();
  return (
    <>
      {user && (
        <header className="nav">
          <strong>MediDoc AI</strong>
          <NavLink to="/">Documents</NavLink>
          <NavLink to="/chat">Chat</NavLink>
          <NavLink to="/history">Historique</NavLink>
          {user.role === "admin" && <NavLink to="/admin">Administration</NavLink>}
          <span className="spacer" />
          <span className="muted">{user.full_name}</span>
          <button onClick={logout}>Déconnexion</button>
        </header>
      )}
      <main>
        <Routes>
          <Route path="/login" element={user ? <Navigate to="/" replace /> : <Login />} />
          <Route path="/" element={<Protected><Documents /></Protected>} />
          <Route path="/chat" element={<Protected><Chat /></Protected>} />
          <Route path="/history" element={<Protected><History /></Protected>} />
          <Route path="/admin" element={<Protected admin><Admin /></Protected>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </>
  );
}
