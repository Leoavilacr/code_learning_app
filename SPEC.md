/*
PROYECTO: Web app para aprender bases de programación mediante juegos.
CORRE EN: Raspberry Pi, backend Node.js + Express + SQLite, frontend Vite + React.

OBJETIVO:
- Niños/adolescentes, nivel cero de programación.
- Aprenden: secuencias, condicionales, bucles, variables y funciones básicas.
- Usarán la app desde el navegador del teléfono, en la misma red WiFi.

STACK:
- Backend: Node.js, Express, SQLite (archivo local).
- Frontend: Vite + React, mobile-first, interfaz sencilla y clara.

BASE DE DATOS (SQLite):
Tablas:
- Users(id, name, createdAt)
- Lessons(id, title, topic, orderIndex)
- Challenges(id, lessonId, type, data JSON)
- UserProgress(id, userId, lessonId, status, score, updatedAt)
- UserAttempts(id, userId, challengeId, isCorrect, attemptData JSON, createdAt)

BACKEND – REQUISITOS:
1. Usar CommonJS (require/module.exports).
2. Exportar una función getDb() para acceder a SQLite.
3. Rutas API:
   - GET /api/lessons
     -> devuelve todas las lecciones ordenadas por orderIndex.
   - GET /api/lessons/:id/challenges
     -> devuelve los retos de la lección (parseando el JSON de data).
   - POST /api/users { name }
     -> crea usuario y lo devuelve.
   - GET /api/users/:id/progress
     -> devuelve progreso de ese usuario por lección.
   - POST /api/attempts
     -> body: { userId, challengeId, answerData }
     -> valida contra la solución en data, guarda en UserAttempts, actualiza UserProgress y devuelve { isCorrect, feedback }.
4. Al iniciar el servidor:
   - Crear tablas si no existen.
   - Insertar lecciones iniciales de “Secuencias – Nivel 1, 2, 3” si Lessons está vacío.
   - Insertar al menos 1 challenge inicial de tipo "order_steps" asociado a la lección 1.

FRONTEND – REQUISITOS:
1. Vite + React, componentes funcionales.
2. Diseño mobile-first.
3. Páginas:
   - HomePage:
     * Pide nombre del usuario.
     * Llama a POST /api/users.
     * Guarda userId en estado global (por ejemplo context o estado en App).
     * Botón "Comenzar".
   - SelectPathPage:
     * Llama a GET /api/lessons.
     * Muestra las lecciones agrupadas por topic (sequence, condition, loop, etc.).
     * Para cada lección, botón "Jugar".
   - LessonPage:
     * Llama a GET /api/lessons/:id/challenges.
     * Para un challenge de tipo "order_steps":
       - Muestra el prompt.
       - Muestra los pasos en tarjetas que se puedan reordenar (por ahora, botones con orden arriba/abajo).
       - Botón "Comprobar".
       - Enviar respuesta a POST /api/attempts.
       - Mostrar feedback simple: correcto / incorrecto.
   - ProgressPage:
     * Llama a GET /api/users/:id/progress.
     * Muestra porcentaje de lecciones completadas y estado por lección.
4. Crear un pequeño servicio de API en frontend (src/services/api.js) que tenga funciones:
   - createUser(name)
   - getLessons()
   - getLessonChallenges(lessonId)
   - sendAttempt(payload)
   - getUserProgress(userId)

ESTILO:
- Código claro y simple.
- Nombres descriptivos.
- Sin cosas innecesariamente complejas.
- Comentarios breves explicando cada ruta y cada componente principal.

Por favor, genera e implementa el código faltante en este proyecto siguiendo estas especificaciones.
*/
