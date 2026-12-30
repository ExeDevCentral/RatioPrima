# RatioPrima

**Plataforma adaptativa de estudio interactivo para Matemática e Ingeniería (Pre-Universitario y Universitario).**

Subís tu cuadernillo, programa de cátedra o guía de TP (PDF, foto o texto) y el sistema compila un **CoursePack** vivo respetando el orden exacto de tus unidades: traduce fórmulas en lenguaje humano, instancia laboratorios visuales 2D/3D y genera ejercicios verificados determinísticamente con `mathjs` (cero alucinaciones).

![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=0f172a)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![Express](https://img.shields.io/badge/Express-4-111827?logo=express&logoColor=white)
![MathJS](https://img.shields.io/badge/Verificaci%C3%B3n-mathjs%20%2B%20Zod-10B981)
![Tests](https://img.shields.io/badge/Tests-85%2F85%20passing-22C55E)

---

## Qué resuelve (en 30 segundos)

| Problema típico al estudiar solo | Solución en RatioPrima |
| :--- | :--- |
| Cada facultad/cátedra usa otro orden de temas y otro apunte | **Compilador `CoursePack`:** subís tu PDF/programa, editás el índice y estudiás en tu orden exacto |
| Fórmulas y símbolos raros (`∈, ∀, ∫, ∇, ω, jX`) nadie los explica en palabras | **FormulaStoryDecoder + Modo Cuento Visual:** desglose símbolo por símbolo, lectura hablada y analogías |
| Las IA genéricas alucinan cuentas o regalan la respuesta sin enseñar | **Motor híbrido (`mathjs` + Gemini):** verificación simbólica/numérica exacta + Tutor Socrático paso a paso |
| Estudiar solo en casa frustra y genera bloqueos | **Kit de Auto-Ayuda (`¿Te trabaste? Ayuda`):** protocolo SOS, 6 trampas clásicas, machete, Pomodoro y checklist |
| Estudiar hoy y olvidarse antes del parcial | **Repaso espaciado FSRS (`ts-fsrs`)** + cola automática de repaso de errores + Sprint PC (10–100 ejercicios) |

---

## Catálogo incluido (Pre-Uni + Ingeniería)

- **Pre-Universitario / Ingreso:** *Matemática · Ingreso Terciario UNR 2027* (`pp. 3–49`, 8 mundos, 32 misiones, 120+ preguntas y simulacros).
- **Ciclo Básico de Ingeniería:**
  - *Análisis Matemático I* (Límites, Derivadas con tangente viva, Integrales y Barrow)
  - *Álgebra y Geometría Analítica* (Vectores en $\mathbb{R}^3$, producto escalar, matrices y determinantes)
  - *Física I* (Dinámica de Newton con validación de unidades SI, Movimiento Armónico y Ondas)
- **Ciclo Superior:** *Circuitos Eléctricos y Señales* (Números complejos `i`/`j`, impedancia $Z = R + jX$, fasores y senoidales).
- **Tu propia cátedra:** importá PDF/foto/texto en **Materias / PDF** (`#/courses`) y exportá el `.ratioprima.json` para compartir con tu comisión.

---

## Arquitectura del sistema

```mermaid
flowchart LR
  M["Material de estudio\n(PDF / Foto / Programa)"] --> I["POST /api/courses/ingest\n(Gemini Multimodal + Fallback Local)"]
  I --> CP["CoursePack JSON\n(Validado con Zod)"]
  CP --> UI["Mapa, Lecciones y\nFormulaStoryDecoder"]
  CP --> VIS["ParametricVisualLab\n(plot2d · space3d · phasor · story · symbolic)"]
  CP --> ENG["mathEngine + universityMathEngine\n(mathjs: álgebra, derivadas, complejos, SI)"]
  ENG --> SPRINT["Sprint PC 10–100\n+ Cola de Errores + FSRS"]
```

### Estructura del repositorio

```text
RatioPrima/
├── server.ts                         # Express API (Gemini, /api/courses/ingest, Helmet, Rate Limit, Vite/dist)
├── src/
│   ├── data/
│   │   ├── coursePackSchema.ts       # Contrato Zod de CoursePack + import/export JSON + adaptador a World[]
│   │   ├── coursePresets.ts          # 5 cursos base (Pre-Uni, Análisis I, Álgebra, Física I, Circuitos)
│   │   ├── curriculum.ts & worlds/   # Currículo completo UNR 2027 (pp. 3–49)
│   │   └── selfHelpGuide.ts          # Protocolo SOS, 6 trampas clásicas, machete, Pomodoro, checklist
│   ├── lib/
│   │   ├── mathEngine.ts             # Motor verificable Pre-Uni (normalización AR, equivalencias, auditor local)
│   │   ├── universityMathEngine.ts   # Derivadas simbólicas, complejos i/j, matrices/vectores, unidades SI
│   │   ├── courseCompiler.ts         # Compilador determinístico offline + prompt multimodal Gemini
│   │   ├── spacedRepetition.ts       # Repaso espaciado ts-fsrs
│   │   └── cloudSync.ts / reportPdf.ts
│   ├── state/
│   │   ├── CourseContext.tsx         # Biblioteca multi-materia, curso activo y persistencia local
│   │   └── LearningContext.tsx       # Rutas hash, XP, rachas, logros, FSRS y toasts
│   ├── components/
│   │   ├── labs/                     # ParametricVisualLab, AiExerciseLab, Mafs 2D, Three.js 3D
│   │   └── ui/                       # FormulaStoryDecoder, SelfHelpModal, DiagnosticModal, SymbolsDrawer
│   └── views/                        # WelcomeView, CourseStudioView, MapView, LessonView, ExamView, Dashboard
├── supabase/                         # Esquema SQL para sincronización opcional en la nube
└── tests/                            # 85 tests unitarios con node:test
```

---

## Arranque rápido (local)

**Requisitos:** Node.js 22+ y npm.

```bash
git clone https://github.com/ExeDevCentral/RatioPrima.git
cd RatioPrima
npm install
cp .env.example .env.local
npm run dev
```

Abrí `http://localhost:3000`.
> **Modo offline / sin API key:** la plataforma funciona completa sin `GEMINI_API_KEY` usando el motor matemático determinístico (`mathjs`) y el compilador local de programas/apuntes. Configurar `GEMINI_API_KEY` habilita ingesta multimodal de PDFs/fotos de pizarrón, lectura de cuaderno manuscrito y tutor IA enriquecido.

### Variables de entorno (`.env.local`)

| Variable | Obligatoria | Uso |
| :--- | :---: | :--- |
| `GEMINI_API_KEY` | Opcional | Habilita ingesta de PDF/imágenes, auditoría manuscrita y tutor IA en `server.ts`. |
| `GEMINI_MODEL` | Opcional | Modelo Gemini (default: `gemini-3.5-flash-lite`). |
| `PORT` | Opcional | Puerto HTTP del servidor Express (default: `3000`). |
| `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` | Opcional | Sincronización cloud de progreso multi-dispositivo. |

---

## API Backend (`server.ts`)

| Endpoint | Método | Función |
| :--- | :---: | :--- |
| `/api/health` | `GET` | Estado del servidor y disponibilidad de Gemini. |
| `/api/courses/ingest` | `POST` | Compila PDF, imagen o texto de cátedra en un `CoursePack` validado con Zod (límite `12 MB`). |
| `/api/exercise/generate` | `POST` | Genera ejercicios verificados por tema y dificultad. |
| `/api/exercise/audit` | `POST` | Audita pasos y respuesta final (teclado o foto de cuaderno) contra solución autoritativa. |
| `/api/tutor` | `POST` | Tutor Socrático exclusivo de matemática (con calculadora segura y barrera de dominio). |

---

## Scripts y verificación

```bash
npm run dev       # Servidor Express + Vite HMR en :3000
npm test          # 85 tests unitarios (node --test tests/*.test.ts)
npm run lint      # Chequeo estricto de tipos (tsc --noEmit)
npm run build     # Build de producción con code-splitting (dist/)
npm run verify    # Pipeline completo: test + lint + build
```

### Atajos de teclado en PC
- `Ctrl + K` — Paleta de búsqueda global (temas, símbolos, diccionario)
- `Enter` — Avanzar de paso / auditar / siguiente ejercicio en Sprint
- `Alt + H` — Pista del paso actual
- `Alt + K` — Marcar `"No sé"` y enviar a la cola de repaso de errores
- `Alt + N` — Nuevo ejercicio verificado en `0 ms`
- `Alt + →` / `Alt + ←` — Navegar unidades respetando el orden del cuadernillo

---

## Despliegue con Docker

```bash
docker build -t ratioprima .
docker run -p 3000:3000 --env-file .env.local ratioprima
```
