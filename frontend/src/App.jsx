import { useState } from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import "./App.css";
import MazeGame from "./components/MazeGame";
import SplashScreen from "./components/SplashScreen"; // asegúrate de tener este componente
import LessonMenu from "./pages/LessonMenu";
import CandyMachine from "./components/CandyMachine";

// Ruta protegida: solo deja pasar si hay usuario
function ProtectedRoute({ user, children }) {
  if (!user) {
    return <Navigate to="/" replace />;
  }
  return children;
}

// Pantalla de secuencias: solo el juego de laberinto
function LessonMazePage({ user }) {
  return (
    <div className="app">
      <div className="hero-header">
        <div>
          <div className="badge">Secuencias</div>
          <h1 className="app-title">Juego de laberinto</h1>
        </div>
        <div className="header-actions">
          <button className="ghost-button" onClick={() => window.history.back()}>
            ← Atrás
          </button>
          {user && (
            <span className="user-chip">
              Jugando como <strong>{user.username}</strong>
            </span>
          )}
        </div>
      </div>

      <div className="panel">
        <h2>Secuencias – Laberinto</h2>
        <div className="prompt-box">
          Explora el laberinto creando tus propios movimientos. Solo tienes 3
          vidas. Cada 5 laberintos ganados sube la dificultad.
        </div>
        <div className="maze-panel">
          <MazeGame user={user} />
        </div>
      </div>
    </div>
  );
}

function App() {
  const [user, setUser] = useState(null);

  return (
    <Router>
      <Routes>
        {/* Pantalla de inicio: crear usuario / login */}
        <Route
          path="/"
          element={<SplashScreen user={user} setUser={setUser} />}
        />

        {/* Menú principal de lecciones */}
        <Route
          path="/menu"
          element={
            <ProtectedRoute user={user}>
              <LessonMenu user={user} setUser={setUser} />
            </ProtectedRoute>
          }
        />

        {/* Pantalla de lecciones + laberinto, protegida por login */}
        <Route
          path="/jugar"
          element={
            <ProtectedRoute user={user}>
              <LessonMazePage user={user} />
            </ProtectedRoute>
          }
        />

        {/* Juego de condicionales */}
        <Route
          path="/condicionales"
          element={
            <ProtectedRoute user={user}>
              <div className="app">
                <div className="hero-header">
                  <div>
                    <div className="badge">Condicionales</div>
                    <h1 className="app-title">La Máquina de Dulces Inteligente</h1>
                  </div>
                  <div className="header-actions">
                    <button className="ghost-button" onClick={() => window.history.back()}>
                      ← Atrás
                    </button>
                    {user && (
                      <span className="user-chip">
                        Hola <strong>{user.username}</strong>
                      </span>
                    )}
                  </div>
                </div>
                <CandyMachine />
              </div>
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}

export default App;
