const express = require("express");
const { getDb } = require("../db/db");

const router = express.Router();

// GET /api/lessons → lista todas las lecciones
router.get("/", (req, res) => {
  const db = getDb();

  db.all(
    "SELECT id, title, topic, orderIndex FROM Lessons ORDER BY orderIndex ASC",
    [],
    (err, rows) => {
      if (err) {
        console.error("Error al obtener lecciones:", err.message);
        return res.status(500).json({ error: "Error al obtener lecciones" });
      }

      res.json(rows);
    }
  );
});

// GET /api/lessons/:id/challenges → lista retos de una lección
router.get("/:id/challenges", (req, res) => {
  const db = getDb();
  const { id } = req.params;

  db.all(
    "SELECT id, type, data FROM Challenges WHERE lessonId = ?",
    [id],
    (err, rows) => {
      if (err) {
        console.error("Error al obtener retos:", err.message);
        return res.status(500).json({ error: "Error al obtener retos" });
      }

      const challenges = rows.map((row) => ({
        id: row.id,
        type: row.type,
        data: (() => {
          try {
            return JSON.parse(row.data);
          } catch {
            return null;
          }
        })(),
      }));

      res.json(challenges);
    }
  );
});

module.exports = router;
