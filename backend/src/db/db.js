const sqlite3 = require("sqlite3").verbose();
const path = require("path");

let db = null;

// Inicializa la conexión, crea tablas y siembra datos básicos
function initDb() {
  const dbPath = path.join(__dirname, "code_learning.db");

  db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
      console.error("Error al conectar con SQLite:", err.message);
    } else {
      console.log("SQLite conectado:", dbPath);
    }
  });

  db.serialize(() => {
    createTables();
    seedData();
  });
}

function getDb() {
  return db;
}

function createTables() {
  db.run(`
    CREATE TABLE IF NOT EXISTS Users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT,
      username TEXT UNIQUE,
      passwordHash TEXT,
      createdAt TEXT NOT NULL
    );
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS Lessons (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      topic TEXT NOT NULL,
      orderIndex INTEGER NOT NULL
    );
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS Challenges (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      lessonId INTEGER NOT NULL,
      type TEXT NOT NULL,
      data TEXT NOT NULL,
      FOREIGN KEY (lessonId) REFERENCES Lessons(id)
    );
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS UserProgress (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      userId INTEGER NOT NULL,
      lessonId INTEGER NOT NULL,
      status TEXT NOT NULL,
      score INTEGER DEFAULT 0,
      updatedAt TEXT NOT NULL,
      FOREIGN KEY (userId) REFERENCES Users(id),
      FOREIGN KEY (lessonId) REFERENCES Lessons(id)
    );
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS UserAttempts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      userId INTEGER NOT NULL,
      challengeId INTEGER NOT NULL,
      isCorrect INTEGER NOT NULL,
      attemptData TEXT,
      createdAt TEXT NOT NULL,
      FOREIGN KEY (userId) REFERENCES Users(id),
      FOREIGN KEY (challengeId) REFERENCES Challenges(id)
    );
  `);

  // Asegurar columnas nuevas en Users si la tabla ya existía sin ellas
  ensureUserColumns();

  db.run(`
    CREATE TABLE IF NOT EXISTS GameProgress (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      userId INTEGER NOT NULL,
      gameKey TEXT NOT NULL,
      level INTEGER NOT NULL DEFAULT 1,
      completedStages INTEGER NOT NULL DEFAULT 0,
      totalAttempts INTEGER NOT NULL DEFAULT 0,
      updatedAt TEXT NOT NULL,
      UNIQUE(userId, gameKey),
      FOREIGN KEY (userId) REFERENCES Users(id)
    );
  `);
}

// Inserta lecciones y un reto inicial si la tabla está vacía
function seedData() {
  db.get("SELECT COUNT(*) AS count FROM Lessons", (err, row) => {
    if (err) {
      console.error("Error al contar Lessons:", err.message);
      return;
    }

    if (row.count > 0) {
      return;
    }

    const lessons = [
      { title: "Secuencias – Nivel 1", topic: "sequence", orderIndex: 1 },
      { title: "Secuencias – Nivel 2", topic: "sequence", orderIndex: 2 },
      { title: "Secuencias – Nivel 3", topic: "sequence", orderIndex: 3 },
    ];

    const insertLessonStmt = db.prepare(
      "INSERT INTO Lessons (title, topic, orderIndex) VALUES (?, ?, ?)"
    );
    lessons.forEach((lesson) => {
      insertLessonStmt.run(lesson.title, lesson.topic, lesson.orderIndex);
    });
    insertLessonStmt.finalize();

    db.get(
      "SELECT id FROM Lessons WHERE title = ? LIMIT 1",
      ["Secuencias – Nivel 1"],
      (findErr, lessonRow) => {
        if (findErr || !lessonRow) {
          console.error("No se pudo crear el reto inicial:", findErr?.message);
          return;
        }

        const sampleChallenge = {
          prompt: "Ordena los pasos para prepararte antes de programar.",
          steps: [
            "Encender la computadora",
            "Abrir el editor de código",
            "Pensar la solución",
            "Probar el programa",
          ],
          // Solución en el orden correcto de los pasos
          solution: [
            "Encender la computadora",
            "Abrir el editor de código",
            "Pensar la solución",
            "Probar el programa",
          ],
        };

        db.run(
          "INSERT INTO Challenges (lessonId, type, data) VALUES (?, ?, ?)",
          [lessonRow.id, "order_steps", JSON.stringify(sampleChallenge)],
          (challengeErr) => {
            if (challengeErr) {
              console.error(
                "Error al insertar reto inicial:",
                challengeErr.message
              );
            } else {
              console.log("Reto inicial creado");
            }
          }
        );
      }
    );
  });
}

// Añade columnas username y passwordHash si la tabla Users ya existía sin ellas
function ensureUserColumns() {
  db.all("PRAGMA table_info(Users);", (err, rows) => {
    if (err) {
      console.error("No se pudo inspeccionar tabla Users:", err.message);
      return;
    }
    const cols = rows.map((r) => r.name);
    const statements = [];
    // Nota: SQLite no permite agregar una columna UNIQUE con ALTER TABLE,
    // así que la creamos sin restricción y luego añadimos índice único.
    if (!cols.includes("username")) {
      statements.push("ALTER TABLE Users ADD COLUMN username TEXT;");
    }
    if (!cols.includes("passwordHash")) {
      statements.push("ALTER TABLE Users ADD COLUMN passwordHash TEXT;");
    }
    if (!cols.includes("name")) {
      statements.push("ALTER TABLE Users ADD COLUMN name TEXT;");
    }

    statements.forEach((sql) => {
      db.run(sql, (alterErr) => {
        if (alterErr && !alterErr.message.includes("duplicate column")) {
          console.error("Error al alterar Users:", alterErr.message);
        }
      });
    });

    // Índice único para username (solo cuando no es NULL)
    db.run(
      "CREATE UNIQUE INDEX IF NOT EXISTS idx_users_username ON Users(username) WHERE username IS NOT NULL;"
    );
  });
}

module.exports = { initDb, getDb };
