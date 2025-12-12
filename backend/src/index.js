const express = require("express");
const cors = require("cors");
const { initDb } = require("./db/db");
const lessonsRouter = require("./routes/lessons");
const usersRouter = require("./routes/users");
const attemptsRouter = require("./routes/attempts");
const localAuthRouter = require("./routes/localAuth");
const gameProgressRouter = require("./routes/gameProgress");

const app = express();
const PORT = process.env.PORT || 3000;

// Middlewares
const corsOptions = {
  origin: process.env.FRONTEND_ORIGIN || "http://localhost:5176",
  optionsSuccessStatus: 200,
};
app.use(cors(corsOptions));
app.use(express.json());

// Ruta raíz de prueba
app.get("/", (req, res) => {
  res.send("Backend activo ✅");
});

// Ruta de prueba API
app.get("/api/test", (req, res) => {
  res.json({ message: "Backend funcionando correctamente 🎉" });
});

// Rutas principales de la API
app.use("/api/lessons", lessonsRouter);
app.use("/api/users", usersRouter);
app.use("/api/attempts", attemptsRouter);
app.use("/api/game", gameProgressRouter);
app.use("/auth", localAuthRouter);

// Inicializar base de datos
initDb();

// Iniciar servidor
app.listen(PORT, () => {
  console.log(`Servidor backend corriendo en http://localhost:${PORT}`);
});
