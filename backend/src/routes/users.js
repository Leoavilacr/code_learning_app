const express = require("express");
const { getDb } = require("../db/db");

const router = express.Router();

// POST /api/users -> crea usuario nuevo
router.post("/", (req, res) => {
  const { name } = req.body || {};
  if (!name || typeof name !== "string") {
    return res.status(400).json({ error: "El nombre es requerido" });
  }

  const db = getDb();
  const createdAt = new Date().toISOString();

  db.run(
    "INSERT INTO Users (name, createdAt) VALUES (?, ?)",
    [name.trim(), createdAt],
    function (err) {
      if (err) {
        console.error("Error al crear usuario:", err.message);
        return res.status(500).json({ error: "No se pudo crear el usuario" });
      }

      res.status(201).json({ id: this.lastID, name: name.trim(), createdAt });
    }
  );
});

// GET /api/users/:id/progress -> progreso por lección para un usuario
router.get("/:id/progress", (req, res) => {
  const userId = Number(req.params.id);
  if (!Number.isInteger(userId)) {
    return res.status(400).json({ error: "ID de usuario inválido" });
  }

  const db = getDb();

  db.get("SELECT id FROM Users WHERE id = ?", [userId], (userErr, userRow) => {
    if (userErr) {
      console.error("Error al buscar usuario:", userErr.message);
      return res.status(500).json({ error: "No se pudo obtener el usuario" });
    }

    if (!userRow) {
      return res.status(404).json({ error: "Usuario no encontrado" });
    }

    const query = `
      SELECT
        Lessons.id AS lessonId,
        Lessons.title,
        Lessons.topic,
        Lessons.orderIndex,
        COALESCE(UserProgress.status, 'not_started') AS status,
        COALESCE(UserProgress.score, 0) AS score,
        UserProgress.updatedAt
      FROM Lessons
      LEFT JOIN UserProgress
        ON Lessons.id = UserProgress.lessonId AND UserProgress.userId = ?
      ORDER BY Lessons.orderIndex ASC
    `;

    db.all(query, [userId], (err, rows) => {
      if (err) {
        console.error("Error al obtener progreso:", err.message);
        return res.status(500).json({ error: "No se pudo obtener el progreso" });
      }

      const total = rows.length;
      const completed = rows.filter((r) => r.status === "completed").length;
      const percentCompleted = total ? Math.round((completed / total) * 100) : 0;

      res.json({
        userId,
        percentCompleted,
        lessons: rows,
      });
    });
  });
});

module.exports = router;
