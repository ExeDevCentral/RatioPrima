import React from 'react';
import { useLearning } from '../state/LearningContext';
import { useCourse } from '../state/CourseContext';
import { UNR_COURSE_ID } from '../data/coursePresets';

interface WelcomeViewProps {
  onOpenDiagnostic: () => void;
  onOpenSelfHelp: () => void;
}

export default function WelcomeView({ onOpenDiagnostic, onOpenSelfHelp }: WelcomeViewProps) {
  const { navigate, pushToast } = useLearning();
  const { setActiveCourseId, courses } = useCourse();

  const enterPreUni = () => {
    setActiveCourseId(UNR_COURSE_ID);
    pushToast({
      title: 'Modo Pre-Uni activado',
      detail: 'Cuadernillo UNR 2027 en orden exacto con explicaciones tipo cuento.',
      tone: 'success'
    });
    navigate('map');
  };

  const enterEngineering = () => {
    setActiveCourseId('analisis-matematico-1');
    pushToast({
      title: 'Modo Ingeniería activado',
      detail: 'Análisis I listo. Podés cambiar a Álgebra, Física I o Circuitos en Materias.',
      tone: 'success'
    });
    navigate('courses');
  };

  const enterUploadPdf = () => {
    navigate('courses');
  };

  return (
    <section className="welcome-page">
      {/* Hero amigable */}
      <header className="welcome-hero">
        <div className="welcome-hero-copy">
          <span className="badge badge-cyan">RatioPrima · Plataforma de Auto-Aprendizaje</span>
          <h1>
            Entendé matemática e ingeniería <span className="gradient-text">de verdad</span>, a tu ritmo y con tu propio material
          </h1>
          <p className="welcome-lead">
            Sin apuros ni fórmulas mágicas que nadie explica. Subís tu cuadernillo o elegís tu carrera,
            ves cada tema como un cuento o gráfico vivo, y practicás hasta sentirte seguro.
          </p>
          <div className="welcome-hero-ctas">
            <button type="button" className="btn btn-primary" onClick={enterPreUni}>
              Empezar Ingreso / Pre-Uni →
            </button>
            <button type="button" className="btn btn-ghost" onClick={enterUploadPdf}>
              Subir mi PDF o Programa
            </button>
            <button type="button" className="btn btn-ghost" onClick={onOpenSelfHelp}>
              ¿Te trabaste? Kit de Auto-Ayuda
            </button>
          </div>
          <div className="welcome-trust-strip">
            <span>✓ {courses.length} materias listas (Pre-Uni + Ingeniería)</span>
            <span>✓ Respeta el orden exacto de tu cuadernillo</span>
            <span>✓ Cero alucinaciones: motor verificado con <code>mathjs</code></span>
          </div>
        </div>
      </header>

      {/* 3 puertas de entrada según quién sos */}
      <section className="welcome-section">
        <div className="welcome-section-head">
          <span className="eyebrow">Paso 1 · Elegí tu camino</span>
          <h2>¿Qué estás estudiando hoy?</h2>
        </div>
        <div className="welcome-paths-grid">
          <article className="welcome-path-card path-preuni">
            <span className="path-badge">12 a 18 años · Ingreso</span>
            <h3>Ingreso / Pre-Universitario</h3>
            <p>
              Explicaciones tipo cuento, juguetes visuales grandes y sin reloj que te apure.
              Ideal para aprender desde cero cómo se leen los símbolos y qué significa cada operación.
            </p>
            <ul>
              <li>Orden exacto del cuadernillo UNR 2027 (pp. 3–49)</li>
              <li>Fórmulas traducidas a lenguaje humano</li>
              <li>Sprint de 10 a 100 ejercicios con cola de errores</li>
            </ul>
            <div className="path-actions">
              <button type="button" className="btn btn-primary" onClick={enterPreUni}>
                Entrar a Pre-Uni →
              </button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={onOpenDiagnostic}>
                Hacer diagnóstico 3 min
              </button>
            </div>
          </article>

          <article className="welcome-path-card path-ing">
            <span className="path-badge">Facultad · Todas las Ingenierías</span>
            <h3>Ciclo Básico y Superior</h3>
            <p>
              Análisis Matemático I, Álgebra Lineal, Física I y Circuitos/Señales con gráficos 2D/3D vivos,
              derivadas simbólicas, vectores, complejos y verificación de unidades SI.
            </p>
            <ul>
              <li>Recta tangente, integrales, vectores ℝ³ y fasores</li>
              <li>Valida <code>1 kW = 1000 W</code> y <code>7 - 3j = 7 - 3i</code></li>
              <li>Mantiene claridad humana sin perder rigor de cátedra</li>
            </ul>
            <div className="path-actions">
              <button type="button" className="btn btn-primary" onClick={enterEngineering}>
                Ver materias de Ingeniería →
              </button>
            </div>
          </article>

          <article className="welcome-path-card path-custom">
            <span className="path-badge">Tu propia cátedra</span>
            <h3>Subí tu PDF, apunte o guía de TP</h3>
            <p>
              ¿Tu facultad o escuela usa otro cuadernillo? Pegá tu programa o subí el PDF:
              el compilador arma las unidades en tu orden exacto y genera ejercicios verificados.
            </p>
            <ul>
              <li>Editor de índice para ajustar páginas y orden</li>
              <li>Exportá tu curso en JSON para compartir con tu comisión</li>
              <li>Funciona online (IA multimodal) y offline (compilador local)</li>
            </ul>
            <div className="path-actions">
              <button type="button" className="btn btn-primary" onClick={enterUploadPdf}>
                Subir mi material →
              </button>
            </div>
          </article>
        </div>
      </section>

      {/* Cómo funciona en 3 pasos */}
      <section className="welcome-section">
        <div className="welcome-section-head">
          <span className="eyebrow">Cómo te ayuda a pensar</span>
          <h2>Un método simple en 3 pasos para estudiar solo</h2>
        </div>
        <div className="welcome-steps-grid">
          <div className="welcome-step-card">
            <span className="welcome-step-num">1</span>
            <h3>Primero entendés la historia</h3>
            <p>
              Antes de hacer cuentas mecánicas, mirás qué significa cada símbolo y movés los controles del laboratorio 2D/3D para ver qué pasa.
            </p>
          </div>
          <div className="welcome-step-card">
            <span className="welcome-step-num">2</span>
            <h3>Practicás a tu velocidad</h3>
            <p>
              Si no sabés un paso, apretás <strong>&quot;No sé&quot;</strong> sin penalización: te muestra la pista y guarda ese ejercicio para volver a intentarlo después.
            </p>
          </div>
          <div className="welcome-step-card">
            <span className="welcome-step-num">3</span>
            <h3>No te lo olvidás antes del parcial</h3>
            <p>
              El sistema FSRS te avisa justo antes de que olvides una fórmula, y el Kit de Auto-Ayuda tiene Pomodoro, machete y checklist pre-examen.
            </p>
          </div>
        </div>
      </section>

      {/* Kit de Auto-Ayuda integrado */}
      <section className="welcome-section welcome-selfhelp-banner">
        <div>
          <span className="eyebrow">Pensado para cuando estudiás solo en casa</span>
          <h2>Todo lo que necesitás para destrabarte sin frustrarte</h2>
          <div className="welcome-tools-pills">
            <span>🆘 Protocolo SOS si te trabás</span>
            <span>⚠️ Las 6 trampas clásicas de signo y unidades</span>
            <span>⏱️ Temporizador Pomodoro 15 / 25 / 5 min</span>
            <span>📖 Machete rápido Pre-Uni e Ingeniería</span>
            <span>✅ Checklist anti-nervios pre-examen</span>
            <span>⌨️ Atajos 100% teclado en PC</span>
          </div>
        </div>
        <div className="welcome-selfhelp-cta">
          <button type="button" className="btn btn-primary" onClick={onOpenSelfHelp}>
            Abrir Kit de Auto-Ayuda
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => navigate('dashboard')}>
            Ir directo a mi panel de Hoy →
          </button>
        </div>
      </section>
    </section>
  );
}
