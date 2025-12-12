const express = require("express");
const bcrypt = require("bcrypt");
const { getDb } = require("../db/db");

const router = express.Router();

// POST /auth/local/register
router.post("/local/register", async (req, res) => {
  try {
    const { username, password } = req.body || {};
    if (!username || !password) {
      return res
        .status(400)
        .json({ error: "Username y password son requeridos" });
    }

    const db = getDb();

    db.get(
      "SELECT id FROM Users WHERE username = ?",
      [username],
      async (findErr, row) => {
        if (findErr) {
          console.error("Error buscando usuario:", findErr.message);
          return res.status(500).json({ error: "Error en el servidor" });
        }
        if (row) {
          return res
            .status(409)
            .json({ error: "Ese nombre de usuario ya existe" });
        }

        const passwordHash = await bcrypt.hash(password, 10);
        const createdAt = new Date().toISOString();

        db.run(
          "INSERT INTO Users (username, passwordHash, createdAt, name) VALUES (?, ?, ?, ?)",
          [username, passwordHash, createdAt, username],
          function (insertErr) {
            if (insertErr) {
              console.error("Error creando usuario:", insertErr.message);
              return res.status(500).json({ error: "Error en el servidor" });
            }

            // Progreso inicial del juego principal (maze) se puede guardar en UserProgress
            db.run(
              "INSERT INTO UserProgress (userId, lessonId, status, score, updatedAt) VALUES (?, ?, ?, ?, ?)",
              [this.lastID, 1, "not_started", 0, createdAt],
              (progressErr) => {
                if (progressErr) {
                  console.error(
                    "Error creando progreso inicial:",
                    progressErr.message
                  );
                }
                return res.status(201).json({
                  ok: true,
                  message: "Usuario creado correctamente",
                  user: { id: this.lastID, username },
                });
              }
            );
          }
        );
      }
    );
  } catch (err) {
    console.error("Error en /auth/local/register:", err);
    return res.status(500).json({ error: "Error en el servidor" });
  }
});

// POST /auth/local/login
router.post("/local/login", async (req, res) => {
  try {
    const { username, password } = req.body || {};

    if (!username || !password) {
      return res
        .status(400)
        .json({ error: "Username y password son requeridos" });
    }

    const db = getDb();
    db.get(
      "SELECT id, passwordHash FROM Users WHERE username = ?",
      [username],
      async (findErr, row) => {
        if (findErr) {
          console.error("Error buscando usuario:", findErr.message);
          return res.status(500).json({ error: "Error en el servidor" });
        }
        if (!row || !row.passwordHash) {
          return res
            .status(401)
            .json({ error: "Usuario o contraseña inválidos" });
        }

        const isValid = await bcrypt.compare(password, row.passwordHash);
        if (!isValid) {
          return res
            .status(401)
            .json({ error: "Usuario o contraseña inválidos" });
        }

        return res.json({
          ok: true,
          message: "Login correcto",
          user: { id: row.id, username },
        });
      }
    );
  } catch (err) {
    console.error("Error en /auth/local/login:", err);
    return res.status(500).json({ error: "Error en el servidor" });
  }
});

module.exports = router;
