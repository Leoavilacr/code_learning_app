import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import retaloLogo from "../assets/retalo-logo.png";

// AJUSTADO: usa el mismo puerto que tu backend (probablemente 3000)
const API_BASE = "http://localhost:3000";

const SplashScreen = ({ user, setUser }) => {
  const navigate = useNavigate();

  const [registerUsername, setRegisterUsername] = useState("");
  const [registerPassword, setRegisterPassword] = useState("");
  const [loginUsername, setLoginUsername] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [statusMessage, setStatusMessage] = useState(null);

  const handleRegister = async (e) => {
    e.preventDefault();
    setStatusMessage("Creando usuario...");

    try {
      const res = await fetch(`${API_BASE}/auth/local/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: registerUsername,
          password: registerPassword,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setStatusMessage(data.error || "No se pudo registrar");
        return;
      }

      setUser(data.user);
      setStatusMessage("Usuario creado. Entrando al menú...");
      navigate("/menu");
    } catch (err) {
      console.error(err);
      setStatusMessage("Error de conexión con el servidor");
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setStatusMessage("Iniciando sesión...");

    try {
      const res = await fetch(`${API_BASE}/auth/local/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: loginUsername,
          password: loginPassword,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setStatusMessage(data.error || "No se pudo iniciar sesión");
        return;
      }

      setUser(data.user);
      setStatusMessage("Sesión iniciada. Entrando al menú...");
      navigate("/menu");
    } catch (err) {
      console.error(err);
      setStatusMessage("Error de conexión con el servidor");
    }
  };

  if (user) {
    // Pantalla cuando ya está logueado
    return (
      <div className="splash-root">
        <div className="splash-card splash-card-small">
          <h1 className="splash-title">Hola, {user.username}</h1>
          <p className="splash-text">
            Tu sesión está activa. Puedes ir directo al juego.
          </p>
          <button
            className="btn btn-primary"
            onClick={() => navigate("/menu")}
          >
            Ir al menú
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="splash-root">
      <div className="splash-card">
        <div className="splash-info">
          <h1 className="splash-title">
            Aprende programación jugando.
          </h1>
          <p className="splash-text">
            Crea tu usuario para guardar tu progreso, niveles e intentos en los
            juegos.
          </p>
          <ul className="splash-list">
            <li>Progreso por usuario</li>
            <li>Nivel de dificultad creciente</li>
            <li>Estadísticas e intentos</li>
          </ul>
          <div className="splash-logo">
            <img src={retaloLogo} alt="Logo Retalo" />
          </div>
        </div>

        <div className="auth-panel">
          <h2 className="auth-title">Tu cuenta</h2>

          <div className="auth-section">
            <h3 className="auth-subtitle">Crear usuario</h3>
            <form className="auth-form" onSubmit={handleRegister}>
              <label className="auth-label">
                Usuario
                <input
                  type="text"
                  className="auth-input"
                  value={registerUsername}
                  onChange={(e) => setRegisterUsername(e.target.value)}
                  required
                />
              </label>

              <label className="auth-label">
                Password
                <input
                  type="password"
                  className="auth-input"
                  value={registerPassword}
                  onChange={(e) => setRegisterPassword(e.target.value)}
                  required
                  minLength={6}
                />
              </label>

              <button type="submit" className="btn btn-primary">
                Crear cuenta
              </button>
            </form>
          </div>

          <div className="auth-divider" />

          <div className="auth-section">
            <h3 className="auth-subtitle">Ya tengo usuario</h3>
            <form className="auth-form" onSubmit={handleLogin}>
              <label className="auth-label">
                Usuario
                <input
                  type="text"
                  className="auth-input"
                  value={loginUsername}
                  onChange={(e) => setLoginUsername(e.target.value)}
                  required
                />
              </label>

              <label className="auth-label">
                Password
                <input
                  type="password"
                  className="auth-input"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  required
                />
              </label>

              <button type="submit" className="btn btn-secondary">
                Iniciar sesión
              </button>
            </form>
          </div>

          {statusMessage && (
            <p className="auth-status">{statusMessage}</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default SplashScreen;
