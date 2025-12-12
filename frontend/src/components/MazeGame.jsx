import { useEffect, useRef, useState } from "react";
import { getMazeProgress, saveMazeProgress } from "../services/api";

const MAX_ATTEMPTS = 3;

// Configuración según el nivel de dificultad
function getConfigForDifficulty(level) {
  const safeLevel = Math.max(1, Math.min(level, 10));
  const size = Math.min(5 + (safeLevel - 1), 10); // Nivel 1 => 5x5, luego va subiendo hasta 10x10
  const basePathChance = 0.38;
  const pathChance = Math.max(0.16, basePathChance - (safeLevel - 1) * 0.03);

  return { size, pathChance };
}

// Generar un laberinto aleatorio simple con un camino garantizado de S a E
function generateRandomMaze(difficultyLevel = 1) {
  const { size, pathChance } = getConfigForDifficulty(difficultyLevel);

  // 1 = pared, 0 = camino
  const maze = Array.from({ length: size }, () => Array(size).fill(1));

  // Crear un camino garantizado desde (0, 0) hasta (size-1, size-1)
  let row = 0;
  let col = 0;
  const pathCells = [[row, col]];

  while (row !== size - 1 || col !== size - 1) {
    if (row === size - 1) {
      col++;
    } else if (col === size - 1) {
      row++;
    } else {
      if (Math.random() < 0.5) {
        row++;
      } else {
        col++;
      }
    }
    pathCells.push([row, col]);
  }

  // Marcar el camino principal
  pathCells.forEach(([r, c]) => {
    maze[r][c] = 0;
  });

  // Rellenar el resto con paredes/caminos aleatorios
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (maze[r][c] === 1) {
        maze[r][c] = Math.random() < pathChance ? 0 : 1;
      }
    }
  }

  // Colocar inicio y final
  maze[0][0] = "S";
  maze[size - 1][size - 1] = "E";

  const startPos = { row: 0, col: 0 };
  return { maze, startPos };
}

// Direcciones: Up, Down, Left, Right
const DIRECTIONS = {
  U: [-1, 0],
  D: [1, 0],
  L: [0, -1],
  R: [0, 1],
};

function MazeGame({ externalCommands = [], runSignal, user }) {
  const [difficulty, setDifficulty] = useState(1);
  const [mazesCompleted, setMazesCompleted] = useState(0);
  const [totalAttempts, setTotalAttempts] = useState(0);
  const [attemptsLeft, setAttemptsLeft] = useState(MAX_ATTEMPTS);

  const [mazeState, setMazeState] = useState(() => generateRandomMaze(1));
  const { maze, startPos } = mazeState;

  const [position, setPosition] = useState(mazeState.startPos);
  const [commands, setCommands] = useState([]); // ["R","R","D",...]
  const [isRunning, setIsRunning] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [message, setMessage] = useState("");

  // Controles de interfaz
  const [stepCountInput, setStepCountInput] = useState(1); // nº de pasos
  const [directionInput, setDirectionInput] = useState("R"); // dirección elegida

  // Intentos y estado de resultado
  const [lastResult, setLastResult] = useState("idle"); // "idle" | "fail" | "success"
  const [hasWon, setHasWon] = useState(false);
  const [showNextMaze, setShowNextMaze] = useState(false);

  const intervalRef = useRef(null);
  const prevRunSignalRef = useRef(runSignal);
  const loadedProgressRef = useRef(false);

  const consumeAttempt = () => {
    setAttemptsLeft((prev) => {
      const next = prev - 1;
      const updatedTotal = totalAttempts + 1;
      setTotalAttempts(updatedTotal);

      if (next <= 0) {
        createNewMazeWithProgress("fail", {
          attemptsTotalOverride: updatedTotal,
        });
        return MAX_ATTEMPTS;
      }
      setMessage(`Te quedan ${next} intentos.`);
      return next;
    });
  };

  // Cargar progreso guardado si existe
  useEffect(() => {
    if (!user || loadedProgressRef.current) return;
    loadedProgressRef.current = true;
    getMazeProgress(user.id)
      .then((data) => {
        const loadedDifficulty = data.level || 1;
        const loadedMazes = data.completedStages || 0;
        const loadedAttempts = data.totalAttempts || 0;

        setDifficulty(loadedDifficulty);
        setMazesCompleted(loadedMazes);
        setTotalAttempts(loadedAttempts);
        setAttemptsLeft(MAX_ATTEMPTS);

        const nextMaze = generateRandomMaze(loadedDifficulty);
        setMazeState(nextMaze);
        setPosition(nextMaze.startPos);
        setMessage("Progreso cargado.");
      })
      .catch((err) => {
        console.error("No se pudo cargar progreso de maze:", err);
      });
  }, [user]);

  // 🔁 Helper para crear nuevo laberinto y manejar progreso/dificultad
  const createNewMazeWithProgress = (reason, options = {}) => {
    const attemptsTotal = options.attemptsTotalOverride ?? totalAttempts;
    // Sólo aumenta mazesCompleted si se ganó el laberinto
    const newMazesCompleted =
      reason === "success" ? mazesCompleted + 1 : mazesCompleted;

    // Sólo sube de nivel cada 5 laberintos GANADOS
    const shouldLevelUp =
      reason === "success" && newMazesCompleted > 0 && newMazesCompleted % 5 === 0;

    const newDifficulty = shouldLevelUp ? difficulty + 1 : difficulty;

    const nextMaze = generateRandomMaze(newDifficulty);
    setMazeState(nextMaze);
    setPosition(nextMaze.startPos);
    setCommands([]); // 👈 siempre limpiar secuencia al cambiar de laberinto
    setStepIndex(0);
    setIsRunning(false);
    setAttemptsLeft(MAX_ATTEMPTS);
    setHasWon(false);
    setLastResult("idle");
    setShowNextMaze(false);
    setMazesCompleted(newMazesCompleted);
    setDifficulty(newDifficulty);

    // Guardar progreso en backend si hay usuario
    if (user) {
      saveMazeProgress({
        userId: user.id,
        level: newDifficulty,
        completedStages: newMazesCompleted,
        totalAttempts: attemptsTotal,
      }).catch((err) => {
        console.error("No se pudo guardar progreso de maze:", err);
      });
    }

    if (reason === "success") {
      if (shouldLevelUp) {
        setMessage(
          `¡Genial! Completaste el laberinto y subiste al nivel ${newDifficulty}.`
        );
      } else {
        setMessage("¡Nuevo laberinto desbloqueado! Crea una nueva secuencia.");
      }
    } else {
      // Cambio de laberinto por fallar los intentos
      setMessage("Has usado tus 3 oportunidades. Nuevo laberinto generado.");
    }
  };

  // Manejar secuencia externa (desde App.jsx) si en algún momento la usas
  useEffect(() => {
    if (runSignal === undefined) return;
    if (prevRunSignalRef.current === runSignal) return;
    prevRunSignalRef.current = runSignal;

    if (externalCommands && externalCommands.length > 0) {
      setCommands(externalCommands);
      setPosition(startPos);
      setStepIndex(0);
      setMessage("Ejecutando secuencia desde la lección...");
      setHasWon(false);
      setLastResult("idle");
      setIsRunning(true);
    }
  }, [runSignal, externalCommands, startPos]);

  // Lógica de animación del movimiento
  useEffect(() => {
    if (!isRunning) return;

    intervalRef.current = setInterval(() => {
      setStepIndex((prevIndex) => {
        if (prevIndex >= commands.length) {
          setIsRunning(false);
          if (!hasWon) {
            setLastResult("fail");
            setMessage("Fin de la secuencia. No llegaste a la meta.");
            consumeAttempt();
          } else {
            setMessage("Fin de la secuencia.");
          }
          if (intervalRef.current) clearInterval(intervalRef.current);
          return prevIndex;
        }

        const cmd = commands[prevIndex];
        const dir = DIRECTIONS[cmd];

          if (!dir) {
            setIsRunning(false);
            setLastResult("fail");
            setMessage(`Comando inválido: "${cmd}". Deteniendo ejecución.`);
            if (intervalRef.current) clearInterval(intervalRef.current);
            consumeAttempt();
            return prevIndex;
          }

        setPosition((prevPos) => {
          const newRow = prevPos.row + dir[0];
          const newCol = prevPos.col + dir[1];

          // Fuera del laberinto
          if (
            newRow < 0 ||
            newRow >= maze.length ||
            newCol < 0 ||
            newCol >= maze[0].length
          ) {
            setIsRunning(false);
            setLastResult("fail");
            setMessage("Te saliste del laberinto. ❌");
            if (intervalRef.current) clearInterval(intervalRef.current);
            consumeAttempt();
            return prevPos;
          }

          const cell = maze[newRow][newCol];

          // Pared
          if (cell === 1) {
            setIsRunning(false);
            setLastResult("fail");
            setMessage("Te estrellaste contra una pared. 🧱");
            if (intervalRef.current) clearInterval(intervalRef.current);
            consumeAttempt();
            return prevPos;
          }

          // Meta
          if (cell === "E") {
            setIsRunning(false);
            setHasWon(true);
            setLastResult("success");
            setShowNextMaze(true);
            setMessage("¡Llegaste a la meta! 🏁");
            if (intervalRef.current) clearInterval(intervalRef.current);
            // Registrar intento usado
            setTotalAttempts((prev) => prev + 1);
            setAttemptsLeft(MAX_ATTEMPTS);
            return { row: newRow, col: newCol };
          }

          // Camino normal
          return { row: newRow, col: newCol };
        });

        return prevIndex + 1;
      });
    }, 500);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isRunning, commands, maze, hasWon]);

  // Agregar pasos a la secuencia según el selector
  const handleAddSteps = () => {
    const count = Number(stepCountInput);

    if (!["U", "D", "L", "R"].includes(directionInput)) {
      setMessage("Selecciona una dirección válida.");
      return;
    }

    if (!Number.isInteger(count) || count <= 0) {
      setMessage("El número de pasos debe ser mayor que 0.");
      return;
    }

    if (count > 20) {
      setMessage("Máximo 20 pasos a la vez para este juego.");
      return;
    }

    const newCommands = [...commands, ...Array(count).fill(directionInput)];
    setCommands(newCommands);
    setMessage(
      `Secuencia actual: ${newCommands.length ? newCommands.join(", ") : "vacía"}`
    );
  };

  // Ejecutar la secuencia creada por el usuario
  const handleExecute = () => {
    if (!commands.length) {
      setMessage("Primero crea una secuencia de pasos.");
      return;
    }

    if (intervalRef.current) clearInterval(intervalRef.current);
    setPosition(startPos);
    setStepIndex(0);
    setHasWon(false);
    setLastResult("idle");
    setShowNextMaze(false);
    setMessage("Ejecutando tu secuencia...");
    setIsRunning(true);
  };

  // Reset para el mismo laberinto
  const handleReset = () => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    setIsRunning(false);
    setPosition(startPos);
    setStepIndex(0);
    setHasWon(false);
    setCommands([]); // 👈 limpiar secuencia SIEMPRE al resetear

    setMessage("Juego reseteado. Crea una nueva secuencia.");
  };

  // Ir al siguiente laberinto tras ganar
  const handleNextMaze = () => {
    if (!hasWon) return;
    // Ya contamos el intento en el momento del éxito
    createNewMazeWithProgress("success", {
      attemptsTotalOverride: totalAttempts,
    });
  };

  const readableSequence = commands.length ? commands.join(" ") : "Vacía";

  return (
    <div className="maze-wrapper">
      {/* MARCADOR SUPERIOR */}
      <div className="maze-scoreboard">
        <div className="score-card">
          <span className="score-label">Nivel: </span>
          <span className="score-value">{difficulty}</span>
        </div>

        <div className="score-card">
          <span className="score-label">Laberintos: </span>
          <span className="score-value">{mazesCompleted}</span>
        </div>

        <div className="score-card">
          <span className="score-label">Intentos: </span>
          <div className="attempt-lights">
            {Array.from({ length: MAX_ATTEMPTS }).map((_, i) => {
              const isActive = i < attemptsLeft;
              return (
                <span
                  key={i}
                  className={`attempt-light ${isActive ? "on" : "off"}`}
                  aria-label={isActive ? "vida activa" : "vida perdida"}
                />
              );
            })}
          </div>
        </div>
      </div>

      <h2>Mini Laberinto</h2>
      <p className="maze-subtitle">
        Construye tu secuencia con pasos y dirección, luego ejecútala.  
        Cada 5 laberintos ganados la dificultad sube y el mapa se hace más grande.
      </p>

      {/* Laberinto visual */}
      <div className="maze-grid">
        {maze.map((row, rowIndex) =>
          row.map((cell, colIndex) => {
            const isPlayer =
              position.row === rowIndex && position.col === colIndex;

            let cellClass = "cell";
            if (cell === 1) cellClass += " cell-wall";
            if (cell === 0) cellClass += " cell-path";
            if (cell === "S") cellClass += " cell-start";
            if (cell === "E") cellClass += " cell-end";

            return (
              <div key={`${rowIndex}-${colIndex}`} className={cellClass}>
                {isPlayer && <div className="player-dot" />}
              </div>
            );
          })
        )}
      </div>

      {/* Controles para construir la secuencia */}
      <div className="command-builder">
        <div className="command-row">
          <div className="field">
            <label>Número de pasos</label>
            <select
              value={stepCountInput}
              onChange={(e) => setStepCountInput(e.target.value)}
            >
              {Array.from({ length: 20 }).map((_, idx) => {
                const val = idx + 1;
                return (
                  <option key={val} value={val}>
                    {val}
                  </option>
                );
              })}
            </select>
          </div>

          <div className="field">
            <label>Dirección</label>
            <div className="dir-pad">
              <button
                type="button"
                className={`dir-btn ${directionInput === "U" ? "active" : ""}`}
                onClick={() => setDirectionInput("U")}
                aria-label="Arriba"
              >
                ↑
              </button>
              <div className="dir-row">
                <button
                  type="button"
                  className={`dir-btn ${directionInput === "L" ? "active" : ""}`}
                  onClick={() => setDirectionInput("L")}
                  aria-label="Izquierda"
                >
                  ←
                </button>
                <button
                  type="button"
                  className={`dir-btn ${directionInput === "D" ? "active" : ""}`}
                  onClick={() => setDirectionInput("D")}
                  aria-label="Abajo"
                >
                  ↓
                </button>
                <button
                  type="button"
                  className={`dir-btn ${directionInput === "R" ? "active" : ""}`}
                  onClick={() => setDirectionInput("R")}
                  aria-label="Derecha"
                >
                  →
                </button>
              </div>
            </div>
          </div>
        </div>
        <button
          className="add-seq-btn"
          onClick={handleAddSteps}
          disabled={isRunning}
        >
          Agregar a la secuencia
        </button>

        <div className="sequence-preview">
          <strong>Secuencia:</strong> {readableSequence}
        </div>
      </div>

      {/* Botones de acción */}
      <div className="buttons">
        <button
          className="action-btn primary"
          onClick={handleExecute}
          disabled={isRunning || !commands.length}
        >
          Ejecutar
        </button>
        <button className="action-btn ghost" onClick={handleReset}>
          Resetear juego
        </button>
      </div>

      {/* Botón para pasar al siguiente laberinto cuando gana */}
      {showNextMaze && (
        <div style={{ marginTop: "0.5rem" }}>
          <button className="action-btn" onClick={handleNextMaze}>
            Siguiente laberinto ▶
          </button>
        </div>
      )}

      {/* Debajo solo mostramos mensajes y paso actual, SIN info explícita de intentos */}
      <p className="status">
        {message && <span>{message}</span>}
        {isRunning && <span> | Paso #{stepIndex + 1}</span>}
      </p>
    </div>
  );
}

export default MazeGame;
