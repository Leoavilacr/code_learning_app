import { useEffect, useMemo, useRef, useState } from "react";

const COLORS = ["rojo", "azul", "verde", "amarillo", "morado", "rosa"];
const COLOR_META = {
  rojo: "#ef4444",
  azul: "#3b82f6",
  verde: "#22c55e",
  amarillo: "#eab308",
  morado: "#a855f7",
  rosa: "#ec4899",
};
const BUCKETS = ["A", "B", "C"];

function CandyMachine() {
  const [sequence, setSequence] = useState([]);
  const [pendingSequence, setPendingSequence] = useState([]);
  const [rules, setRules] = useState([
    { color: "rojo", bucket: "A" },
    { color: "azul", bucket: "B" },
    { color: "verde", bucket: "C" },
  ]);
  const [results, setResults] = useState([]);
  const [counts, setCounts] = useState({ A: 0, B: 0, C: 0, Descarte: 0 });
  const [bucketContents, setBucketContents] = useState({
    A: [],
    B: [],
    C: [],
    Descarte: [],
  });
  const [processing, setProcessing] = useState(false);
  const [eduMessage, setEduMessage] = useState("");
  const intervalRef = useRef(null);

  // Genera una secuencia inicial al cargar
  useEffect(() => {
    generarSecuencia();
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, []);

  // Crea una secuencia aleatoria de dulces (solo strings con nombres de color)
  const generarSecuencia = () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    const nueva = Array.from({ length: 20 }, () => {
      const idx = Math.floor(Math.random() * COLORS.length);
      return COLORS[idx];
    });
    setSequence(nueva);
    setPendingSequence(nueva);
    setResults([]);
    setCounts({ A: 0, B: 0, C: 0, Descarte: 0 });
    setBucketContents({ A: [], B: [], C: [], Descarte: [] });
    setProcessing(false);
    setEduMessage("");
  };

  // Maneja cambios en selects de reglas
  const handleRuleChange = (index, field, value) => {
    setRules((prev) =>
      prev.map((rule, i) => (i === index ? { ...rule, [field]: value } : rule))
    );
  };

  // Evalúa un dulce con las reglas en orden (if / else if / else)
  const evaluarDulce = (dulce) => {
    let destino = "Descarte";
    let reglaAplicada = "else (ninguna condición)";

    // 👇 Ejemplo explícito de if / else if / else
    if (dulce === rules[0].color) {
      // if: se ejecuta si la condición es verdadera
      destino = rules[0].bucket;
      reglaAplicada = `Regla 1: si es ${rules[0].color}`;
    } else if (dulce === rules[1].color) {
      // else if: solo se evalúa si el if anterior fue falso
      destino = rules[1].bucket;
      reglaAplicada = `Regla 2: si es ${rules[1].color}`;
    } else if (dulce === rules[2].color) {
      // else if: se evalúa si ninguna condición previa se cumplió
      destino = rules[2].bucket;
      reglaAplicada = `Regla 3: si es ${rules[2].color}`;
    } else {
      // else: se ejecuta únicamente cuando todos los if/else if anteriores son falsos
      destino = "Descarte";
      reglaAplicada = "Else: ningún color coincidió";
    }

    return { destino, reglaAplicada };
  };

  // Ejecuta la máquina paso a paso mostrando cada dulce que cae
  const ejecutarMaquina = () => {
    if (processing) return;
    if (!pendingSequence.length) {
      setEduMessage("No hay dulces en la cola. Regenera la secuencia.");
      return;
    }

    setProcessing(true);
    setResults([]);
    setCounts({ A: 0, B: 0, C: 0, Descarte: 0 });
    setBucketContents({ A: [], B: [], C: [], Descarte: [] });

    if (intervalRef.current) clearInterval(intervalRef.current);
    intervalRef.current = setInterval(() => {
      let finished = false;
      setPendingSequence((prev) => {
        if (!prev.length) {
          finished = true;
          return prev;
        }
        const [dulce, ...rest] = prev;
        const { destino, reglaAplicada } = evaluarDulce(dulce);

        setCounts((c) => ({
          ...c,
          [destino]: (c[destino] || 0) + 1,
        }));
        setBucketContents((b) => ({
          ...b,
          [destino]: [...(b[destino] || []), dulce],
        }));
        setResults((r) => [
          ...r,
          { dulce, destino, reglaAplicada },
        ]);

        if (rest.length === 0) {
          finished = true;
        }
        return rest;
      });

      if (finished) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
        setProcessing(false);
        setEduMessage(
          "Observa que si un dulce cumple la primera regla, las demás ya no se revisan. El 'else' atrapó todos los dulces sin coincidencia."
        );
      }
    }, 800);
  };

  const sequenceBadges = useMemo(() => {
    // Mostrar bolitas de la cola restante cuando está corriendo; si no, oculto
    return pendingSequence.map((color, idx) => (
      <span
        key={`${color}-${idx}`}
        className="candy-dot"
        style={{ backgroundColor: COLOR_META[color] || "#cbd5e1" }}
        title={color}
      />
    ));
  }, [pendingSequence]);

  return (
    <div className="panel">
      <h2>La Máquina de Dulces Inteligente</h2>
      <p className="text">
        Configura reglas con condicionales if / else if / else. El orden importa:
        la primera regla que se cumple se ejecuta y las demás se saltan.
      </p>

      {/* Reglas */}
      <div className="candy-rules">
        {[0, 1, 2].map((i) => (
          <div key={i} className="rule-row">
            <div className="pill">Regla {i + 1}</div>
            <select
              value={rules[i].color}
              onChange={(e) => handleRuleChange(i, "color", e.target.value)}
            >
              {COLORS.map((c) => (
                <option key={c} value={c}>
                  Si es {c}
                </option>
              ))}
            </select>
            <select
              value={rules[i].bucket}
              onChange={(e) => handleRuleChange(i, "bucket", e.target.value)}
            >
              {BUCKETS.map((b) => (
                <option key={b} value={b}>
                  Enviar al cubo {b}
                </option>
              ))}
            </select>
          </div>
        ))}

        <div className="rule-row else-row">
          <div className="pill">Else</div>
          <div className="else-label">Si nada coincide → Cubo de descarte</div>
        </div>
      </div>

      {/* Secuencia y acciones */}
      <div className="candy-actions">
        <div>
          <h3>Secuencia de dulces</h3>
          {processing ? (
            <>
              <div className="candy-sequence">{sequenceBadges}</div>
              <p className="text small">
                Quedan en la cola: {pendingSequence.length} dulces por procesar.
              </p>
            </>
          ) : (
            <p className="text small">
              Presiona "Ejecutar máquina" para empezar a procesar la secuencia.
            </p>
          )}
        </div>
        <div className="button-row">
          <button className="action-btn ghost" onClick={generarSecuencia}>
            Regenerar secuencia
          </button>
          <button className="action-btn primary" onClick={ejecutarMaquina}>
            Ejecutar máquina
          </button>
        </div>
      </div>

      {/* Resultado */}
      <div className="candy-results">
        <h3>Resultados</h3>
        <div className="bucket-grid">
          {["A", "B", "C", "Descarte"].map((bucket) => (
            <div key={bucket} className="bucket-card">
              <p className="bucket-title">
                Cubo {bucket === "Descarte" ? "Descarte" : bucket}
              </p>
              <p className="bucket-count">{counts[bucket] || 0} dulces</p>
              <div className="bucket-chips">
                {(bucketContents[bucket] || []).map((dulce, i) => (
                  <span
                    key={`${bucket}-${i}`}
                    className="mini-chip"
                    style={{ backgroundColor: COLOR_META[dulce] || "#94a3b8" }}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="result-table">
          <div className="result-header">
            <span>Dulce</span>
            <span>Regla aplicada</span>
            <span>Cubo</span>
          </div>
          {results.map((res, idx) => (
            <div key={idx} className="result-row">
              <span
                className="candy-badge"
                style={{
                  background: `linear-gradient(135deg, ${COLOR_META[res.dulce] || "#cbd5e1"} 0%, rgba(255,255,255,0.85) 120%)`,
                }}
              >
                {res.dulce}
              </span>
              <span>{res.reglaAplicada}</span>
              <span className="pill small">Cubo {res.destino}</span>
            </div>
          ))}
          {results.length === 0 && (
            <p className="text">Ejecuta la máquina para ver los resultados.</p>
          )}
        </div>
      </div>

      {eduMessage && <div className="edu-box">{eduMessage}</div>}
    </div>
  );
}

export default CandyMachine;
