# RatioPrima v2

Plataforma interactiva de matemática diseñada para la preparación de ingreso universitario (cuadernillo UNR), combinando visualización 2D/3D, práctica guiada paso a paso, un motor híbrido de verificación (determinístico + IA con Gemini), gamificación y repaso espaciado con FSRS.

## Características principales

- **Currículo estructurado en 8 mundos:** Números reales, operaciones y potencias, trigonometría, álgebra, ecuaciones, inecuaciones, sistemas de ecuaciones y simulacros de examen, más un plan de estudio de 60 días y un Workbench simbólico (`#/workbench`).
- **Laboratorios interactivos 2D y 3D:** Escenas Three.js guiadas paso a paso con trazado láser sincronizado con fórmulas KaTeX y gráficas interactivas con Mafs.
- **Motor híbrido de ejercicios y tutoría IA:**
  - **Verificación determinística:** evaluación algebraica/numérica con `mathjs` y análisis de errores frecuentes (signo, dominio, despeje).
  - **Generación y auditoría asistida por Gemini (`@google/genai`):** creación de ejercicios por tema y dificultad (`facil`, `medio`, `examen`) y auditoría paso a paso con resolución modelo en LaTeX.
- **Gamificación integrada:** sistema de XP, niveles, monedas, racha diaria, meta diaria y logros desbloqueables persistidos en el navegador.
- **Repaso espaciado (FSRS):** programación adaptativa de tarjetas de memoria (`ts-fsrs`) sobre anclas conceptuales y ejercicios de refuerzo cuando una auditoría requiere revisión.

## Arquitectura

```text
RatioPrima/
├── server.ts                 # Servidor Express (API IA, rate limiting, helmet, Vite middleware / estáticos)
├── src/
│   ├── state/                # LearningContext (rutas hash, XP, racha, logros, integración FSRS)
│   ├── components/
│   │   ├── labs/             # Escenas 3D, Mafs 2D y AiExerciseLab
│   │   └── ...               # Vistas del currículo, práctica, simulacros, workbench y tutor
│   ├── data/                 # Currículo UNR, anclas de memoria, ejercicios paso a paso, símbolos
│   └── lib/                  # Gamificación, FSRS, motor de ejercicios IA, REPL y utilidades matemáticas
├── tests/                    # Suite de tests unitarios (node:test)
└── vite.config.ts            # Configuración de build y desarrollo con Vite + React + Tailwind
```

## Requisitos previos

- **Node.js** 22+ (con soporte nativo para `node --test` sobre archivos `.ts`)
- **npm**

## Instalación y ejecución local

1. Instalar dependencias:
   ```bash
   npm install
   ```
2. Configurar variables de entorno copiando `.env.example` a `.env.local` (o `.env`):
   ```bash
   cp .env.example .env.local
   ```
3. Iniciar el entorno de desarrollo (backend Express + frontend Vite integrados):
   ```bash
   npm run dev
   ```

## Variables de entorno

| Variable | Obligatoria | Descripción |
| --- | --- | --- |
| `GEMINI_API_KEY` | Sí (para funciones IA) | Clave de API de Google Gemini usada por los endpoints `/api/tutor`, `/api/exercise/generate` y `/api/exercise/audit`. |
| `PORT` | No | Puerto del servidor Express (por defecto `3000`). |
| `NODE_ENV` | No | Entorno de ejecución (`development` o `production`). En producción sirve los assets compilados desde `dist/`. |
| `APP_URL` | No | URL pública de despliegue de la aplicación. |

## Scripts disponibles

| Comando | Descripción |
| --- | --- |
| `npm run dev` | Inicia el servidor de desarrollo (`tsx server.ts`) con Vite integrado. |
| `npm run build` | Compila el frontend para producción en `dist/`. |
| `npm start` | Ejecuta `server.ts` con Node. |
| `npm run preview` | Previsualiza el build estático con Vite. |
| `npm test` | Ejecuta toda la suite de tests unitarios (`node --test tests/*.test.ts`). |
| `npm run lint` | Verifica tipos TypeScript sin emitir archivos (`tsc --noEmit`). |
| `npm run verify` | Corre la verificación completa: `npm test && npm run lint && npm run build`. |
| `npm run clean` | Elimina artefactos de compilación (`dist`, `server.js`). |

## Motor híbrido y ciclo FSRS

1. **Práctica en `AiExerciseLab`:** el alumno genera un ejercicio por tema y dificultad, completa pasos intermedios y respuesta final con vista previa KaTeX en vivo, o marca `"no sé"` para recibir guía desde cero.
2. **Auditoría y XP:** al enviar la solución a `POST /api/exercise/audit` (con `exerciseId`), el veredicto (`correcto`, `casi`, `revisar`) otorga XP (`+30`, `+15`, `+5`), actualiza racha/meta diaria y verifica logros y subidas de nivel.
3. **Refuerzo FSRS:** cada intento registra el repaso del ancla conceptual correspondiente (`good`, `hard` o `again`) y, si el veredicto no es `correcto`, programa además una tarjeta de refuerzo específica para ese ejercicio en el mazo `ts-fsrs`.
