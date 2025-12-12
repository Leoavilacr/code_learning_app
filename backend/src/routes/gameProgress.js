const express = require("express");
const { getDb } = require("../db/db");

const router = express.Router();
const GAME_KEY = "maze";

// GET /api/game/maze/progress/:userId -> obtiene progreso del laberinto
router.get("/maze/progress/:userId", (req, res) => {
  const userId = Number(req.params.userId);
  if (!Number.isInteger(userId)) {
    return res.status(400).json({ error: "userId inválido" });
  }

  const db = getDb();
  db.get(
    "SELECT userId, gameKey, level, completedStages, totalAttempts, updatedAt FROM GameProgress WHERE userId = ? AND gameKey = ?",
    [userId, GAME_KEY],
    (err, row) => {
      if (err) {
        console.error("Error obteniendo progreso:", err.message);
        return res.status(500).json({ error: "No se pudo obtener el progreso" });
      }
      if (!row) {
        return res.json({
          userId,
          gameKey: GAME_KEY,
          level: 1,
          completedStages: 0,
          totalAttempts: 0,
          updatedAt: null,
        });
      }
      return res.json(row);
    }
  );
});

// POST /api/game/maze/progress -> guarda/actualiza progreso del laberinto
router.post("/maze/progress", (req, res) => {
  const { userId, level = 1, completedStages = 0, totalAttempts = 0 } = req.body || {};
  const parsedUserId = Number(userId);
  if (!Number.isInteger(parsedUserId)) {
    return res.status(400).json({ error: "userId inválido" });
  }

  const db = getDb();
  const now = new Date().toISOString();

  db.run(
    `
    INSERT INTO GameProgress (userId, gameKey, level, completedStages, totalAttempts, updatedAt)
    VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(userId, gameKey) DO UPDATE SET
      level = excluded.level,
      completedStages = excluded.completedStages,
      totalAttempts = excluded.totalAttempts,
      updatedAt = excluded.updatedAt;
  `,
    [parsedUserId, GAME_KEY, level, completedStages, totalAttempts, now],
    function (err) {
      if (err) {
        console.error("Error guardando progreso:", err.message);
        return res.status(500).json({ error: "No se pudo guardar el progreso" });
      }
      return res.status(201).json({
        ok: true,
        userId: parsedUserId,
        gameKey: GAME_KEY,
        level,
        completedStages,
        totalAttempts,
        updatedAt: now,
      });
    }
  );
});

module.exports = router;
