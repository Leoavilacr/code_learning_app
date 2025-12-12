const express = require("express");
const { getDb } = require("../db/db");

const router = express.Router();

// POST /api/attempts -> valida respuesta, guarda intento y actualiza progreso
router.post("/", (req, res) => {
  const { userId, challengeId, answerData } = req.body || {};

  if (!userId || !challengeId) {
    return res.status(400).json({ error: "userId y challengeId son requeridos" });
  }

  const db = getDb();
  const parsedUserId = Number(userId);
  const parsedChallengeId = Number(challengeId);

  // Validar usuario existe
  db.get("SELECT id FROM Users WHERE id = ?", [parsedUserId], (userErr, userRow) => {
    if (userErr) {
      console.error("Error al validar usuario:", userErr.message);
      return res.status(500).json({ error: "No se pudo validar el usuario" });
    }
    if (!userRow) {
      return res.status(404).json({ error: "Usuario no encontrado" });
    }

    // Obtener challenge
    db.get(
      "SELECT id, lessonId, type, data FROM Challenges WHERE id = ?",
      [parsedChallengeId],
      (challengeErr, challengeRow) => {
        if (challengeErr) {
          console.error("Error al obtener reto:", challengeErr.message);
          return res.status(500).json({ error: "No se pudo obtener el reto" });
        }

        if (!challengeRow) {
          return res.status(404).json({ error: "Reto no encontrado" });
        }

        let challengeData;
        try {
          challengeData = JSON.parse(challengeRow.data);
        } catch (parseErr) {
          console.error("Error al parsear datos de reto:", parseErr.message);
          return res.status(500).json({ error: "Reto inválido" });
        }

        const isCorrect = evaluateAttempt(challengeRow.type, challengeData, answerData);
        const feedback = isCorrect
          ? "¡Correcto! Buen trabajo."
          : "Sigue intentando, revisa el orden.";

        const attemptPayload = JSON.stringify(answerData || {});
        const createdAt = new Date().toISOString();

        // Guardar intento
        db.run(
          "INSERT INTO UserAttempts (userId, challengeId, isCorrect, attemptData, createdAt) VALUES (?, ?, ?, ?, ?)",
          [parsedUserId, parsedChallengeId, isCorrect ? 1 : 0, attemptPayload, createdAt],
          function (attemptErr) {
            if (attemptErr) {
              console.error("Error al guardar intento:", attemptErr.message);
              return res.status(500).json({ error: "No se pudo guardar el intento" });
            }

            // Actualizar progreso
            const status = isCorrect ? "completed" : "in_progress";
            const updatedAt = new Date().toISOString();
            const score = isCorrect ? 100 : 0;

            db.get(
              "SELECT id FROM UserProgress WHERE userId = ? AND lessonId = ?",
              [parsedUserId, challengeRow.lessonId],
              (progressErr, progressRow) => {
                if (progressErr) {
                  console.error("Error al buscar progreso:", progressErr.message);
                  return res.status(500).json({ error: "No se pudo actualizar el progreso" });
                }

                if (progressRow) {
                  db.run(
                    "UPDATE UserProgress SET status = ?, score = ?, updatedAt = ? WHERE id = ?",
                    [status, score, updatedAt, progressRow.id],
                    (updateErr) => {
                      if (updateErr) {
                        console.error("Error al actualizar progreso:", updateErr.message);
                        return res.status(500).json({ error: "No se pudo actualizar el progreso" });
                      }
                      res.json({ isCorrect, feedback });
                    }
                  );
                } else {
                  db.run(
                    "INSERT INTO UserProgress (userId, lessonId, status, score, updatedAt) VALUES (?, ?, ?, ?, ?)",
                    [parsedUserId, challengeRow.lessonId, status, score, updatedAt],
                    (insertErr) => {
                      if (insertErr) {
                        console.error("Error al crear progreso:", insertErr.message);
                        return res
                          .status(500)
                          .json({ error: "No se pudo crear el progreso" });
                      }
                      res.json({ isCorrect, feedback });
                    }
                  );
                }
              }
            );
          }
        );
      }
    );
  });
});

function evaluateAttempt(type, challengeData, answerData) {
  if (type === "order_steps") {
    const provided = Array.isArray(answerData?.order) ? answerData.order : [];

    // Solución basada en texto
    if (Array.isArray(challengeData.solution) && challengeData.solution.length) {
      if (challengeData.solution.length !== provided.length) {
        return false;
      }
      return challengeData.solution.every((step, idx) => step === provided[idx]);
    }

    // Solución basada en ids numéricos (compatibilidad con datos antiguos)
    if (
      Array.isArray(challengeData.correctOrder) &&
      challengeData.correctOrder.length
    ) {
      const idToText = new Map(
        (challengeData.steps || []).map((step) => {
          if (typeof step === "object") {
            return [String(step.id), step.text || String(step.id)];
          }
          return [String(step), String(step)];
        })
      );

      const expectedTextOrder = challengeData.correctOrder.map((id) =>
        idToText.get(String(id))
      );

      if (expectedTextOrder.length !== provided.length) {
        return false;
      }

      return expectedTextOrder.every((text, idx) => text === provided[idx]);
    }

    return false;
  }

  // Otros tipos de retos podrían implementarse aquí
  return false;
}

module.exports = router;
