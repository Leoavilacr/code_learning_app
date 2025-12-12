import { useNavigate } from "react-router-dom";

const menuOptions = [
  { key: "sequence", label: "Secuencias", description: "Empieza ordenando pasos. Lleva al juego de laberinto.", action: "jugar" },
  { key: "condition", label: "Condicionales", description: "Aprende if / else con la máquina de dulces.", action: "condicionales" },
  { key: "loop", label: "Bucles", description: "Próximamente.", action: "soon" },
  { key: "variable", label: "Variables", description: "Próximamente.", action: "soon" },
  { key: "function", label: "Funciones (básico)", description: "Próximamente.", action: "soon" },
];

function LessonMenu({ user, setUser }) {
  const navigate = useNavigate();

  const handleClick = (option) => {
    if (option.action === "jugar") {
      navigate("/jugar");
    } else if (option.action === "condicionales") {
      navigate("/condicionales");
    }
  };

  const handleLogout = () => {
    setUser(null);
    navigate("/");
  };

  return (
    <div className="app">
      <div className="hero-header">
        <div>
          <div className="badge">Menú</div>
          <h1 className="app-title">Elige qué practicar</h1>
        </div>
        <div className="header-actions">
          {user && (
            <span className="user-chip">
              Hola <strong>{user.username}</strong>
            </span>
          )}
          <button className="ghost-button" onClick={handleLogout}>
            Cerrar sesión
          </button>
        </div>
      </div>

      <section className="panel">
        <h2>Lecciones</h2>
        <div className="menu-grid">
          {menuOptions.map((opt) => (
            <button
              key={opt.key}
              className={`menu-card ${opt.action === "soon" ? "disabled" : ""}`}
              onClick={() => handleClick(opt)}
              disabled={opt.action === "soon"}
            >
              <div className="menu-topic">{opt.label}</div>
              <div className="menu-title">{opt.description}</div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}

export default LessonMenu;
