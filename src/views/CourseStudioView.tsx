import React, { useMemo, useRef, useState } from 'react';
import { useCourse } from '../state/CourseContext';
import { useLearning } from '../state/LearningContext';
import type {
  CoursePack,
  EngineeringBranch,
  EngineeringLevel,
  PedagogyStyle
} from '../data/coursePackSchema';
import { compileMaterialHeuristically } from '../lib/courseCompiler';

const LEVEL_LABELS: Record<EngineeringLevel, string> = {
  'pre-uni': 'Pre-Universitario',
  'ciclo-basico': 'Ciclo Básico Ing.',
  'ciclo-superior': 'Ciclo Superior Ing.'
};

const BRANCH_OPTIONS: Array<{ value: EngineeringBranch; label: string }> = [
  { value: 'ingreso', label: 'Ingreso / Pre-Uni' },
  { value: 'basicas', label: 'Ciencias Básicas (Todas)' },
  { value: 'sistemas', label: 'Ing. en Sistemas / Computación' },
  { value: 'electronica', label: 'Ing. Electrónica / Eléctrica' },
  { value: 'mecanica', label: 'Ing. Mecánica' },
  { value: 'civil', label: 'Ing. Civil' },
  { value: 'quimica', label: 'Ing. Química' },
  { value: 'industrial', label: 'Ing. Industrial' },
  { value: 'general', label: 'General / Otra' }
];

const SAMPLE_SYLLABUS = `# Unidad 1: Límites y Continuidad (pp. 1-14)
- Límite finito e infinito en un punto
- Indeterminaciones 0/0 e ∞/∞
lim_{x->0} sin(x)/x = 1
Una función es continua en a cuando existe f(a), existe el límite y ambos coinciden.

# Unidad 2: Derivadas y Aplicaciones (pp. 15-32)
- Cociente incremental y recta tangente
- Regla de la cadena y optimización
f'(x) = lim_{h->0} (f(x+h) - f(x)) / h
La derivada mide la tasa de cambio instantánea y permite hallar máximos y mínimos.

# Unidad 3: Matrices y Determinantes (pp. 33-48)
- Operaciones matriciales y determinante 2x2 y 3x3
det(A) = a*d - b*c
Una matriz cuadrada es invertible si y solo si su determinante es distinto de cero.`;

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const res = typeof reader.result === 'string' ? reader.result : '';
      const comma = res.indexOf(',');
      resolve(comma >= 0 ? res.slice(comma + 1) : res);
    };
    reader.onerror = () => reject(new Error('No se pudo leer el archivo seleccionado.'));
    reader.readAsDataURL(file);
  });
}

export default function CourseStudioView() {
  const {
    courses,
    activeCourseId,
    setActiveCourseId,
    saveCustomCourse,
    deleteCustomCourse,
    importCourseFromJson,
    exportCourseToJson
  } = useCourse();
  const { navigate, pushToast } = useLearning();

  const [levelFilter, setLevelFilter] = useState<'all' | EngineeringLevel>('all');
  const [tab, setTab] = useState<'library' | 'ingest'>('library');

  // Estado del compilador de material
  const [title, setTitle] = useState('');
  const [institution, setInstitution] = useState('');
  const [career, setCareer] = useState('Ingeniería');
  const [branch, setBranch] = useState<EngineeringBranch>('basicas');
  const [level, setLevel] = useState<EngineeringLevel>('ciclo-basico');
  const [pedagogyStyle, setPedagogyStyle] = useState<PedagogyStyle>('intuitivo-formal');
  const [rawText, setRawText] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [compiling, setCompiling] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [draftPack, setDraftPack] = useState<CoursePack | null>(null);
  const [compileMode, setCompileMode] = useState<string>('');

  const importInputRef = useRef<HTMLInputElement | null>(null);

  const filteredCourses = useMemo(() => {
    if (levelFilter === 'all') return courses;
    return courses.filter((c) => c.level === levelFilter);
  }, [courses, levelFilter]);

  const handleActivate = (pack: CoursePack) => {
    setActiveCourseId(pack.id);
    pushToast({
      title: `Materia activa: ${pack.shortTitle}`,
      detail: `${pack.units.length} unidades cargadas en orden · ${LEVEL_LABELS[pack.level]}`,
      tone: 'success'
    });
    navigate('map');
  };

  const handleExport = (pack: CoursePack) => {
    const json = exportCourseToJson(pack.id);
    if (!json) return;
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${pack.id}.ratioprima.json`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast({
      title: 'CoursePack exportado',
      detail: `Compartí ${pack.id}.ratioprima.json con tu comisión.`,
      tone: 'info'
    });
  };

  const handleImportJsonFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const res = importCourseFromJson(text);
      if (!res.ok) {
        pushToast({ title: 'No se pudo importar', detail: res.error, tone: 'warning' });
      } else {
        pushToast({
          title: `Importado: ${res.pack.shortTitle}`,
          detail: `${res.pack.units.length} unidades listas para estudiar.`,
          tone: 'success'
        });
      }
    } finally {
      e.target.value = '';
    }
  };

  const handleCompileMaterial = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!rawText.trim() && !selectedFile) {
      setErrorMsg('Subí un PDF/foto o pegá el temario/apunte para compilar el curso.');
      return;
    }

    setCompiling(true);
    try {
      let filePayload: { name: string; mimeType: string; dataBase64: string } | undefined;
      if (selectedFile) {
        const base64 = await fileToBase64(selectedFile);
        filePayload = {
          name: selectedFile.name,
          mimeType: selectedFile.type || 'application/pdf',
          dataBase64: base64
        };
      }

      const res = await fetch('/api/courses/ingest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim() || undefined,
          institution: institution.trim() || undefined,
          career: career.trim() || undefined,
          branch,
          level,
          pedagogyStyle,
          rawText: rawText.trim() || undefined,
          file: filePayload
        })
      });

      const data = (await res.json().catch(() => ({}))) as {
        pack?: CoursePack;
        mode?: string;
        message?: string;
      };

      if (res.ok && data.pack) {
        setDraftPack(data.pack);
        setCompileMode(data.mode === 'gemini' ? 'Compilado con IA multimodal (Gemini)' : 'Compilado con motor local instantáneo');
        return;
      }

      // Si el backend no está disponible o falla pero hay texto, compilar localmente en cliente
      if (rawText.trim()) {
        const localPack = compileMaterialHeuristically({
          title: title.trim() || 'Curso desde apunte',
          institution: institution.trim() || 'Cátedra personalizada',
          career: career.trim() || 'Ingeniería',
          branch,
          level,
          pedagogyStyle,
          rawText
        });
        setDraftPack(localPack);
        setCompileMode('Compilado localmente en el navegador');
        return;
      }

      setErrorMsg(data.message || 'No se pudo compilar el archivo.');
    } catch {
      if (rawText.trim()) {
        const localPack = compileMaterialHeuristically({
          title: title.trim() || 'Curso desde apunte',
          institution: institution.trim() || 'Cátedra personalizada',
          career: career.trim() || 'Ingeniería',
          branch,
          level,
          pedagogyStyle,
          rawText
        });
        setDraftPack(localPack);
        setCompileMode('Compilado localmente en el navegador');
      } else {
        setErrorMsg('No se pudo conectar con el servidor para analizar el PDF.');
      }
    } finally {
      setCompiling(false);
    }
  };

  const moveDraftUnit = (idx: number, delta: -1 | 1) => {
    if (!draftPack) return;
    const target = idx + delta;
    if (target < 0 || target >= draftPack.units.length) return;
    const nextUnits = [...draftPack.units];
    const [moved] = nextUnits.splice(idx, 1);
    nextUnits.splice(target, 0, moved);
    setDraftPack({
      ...draftPack,
      units: nextUnits.map((u, i) => ({ ...u, order: i + 1 }))
    });
  };

  const updateDraftUnitTitle = (idx: number, newTitle: string) => {
    if (!draftPack) return;
    const nextUnits = draftPack.units.map((u, i) => (i === idx ? { ...u, title: newTitle } : u));
    setDraftPack({ ...draftPack, units: nextUnits });
  };

  const updateDraftUnitPages = (idx: number, pagesRange: string) => {
    if (!draftPack) return;
    const nextUnits = draftPack.units.map((u, i) => (i === idx ? { ...u, pagesRange } : u));
    setDraftPack({ ...draftPack, units: nextUnits });
  };

  const removeDraftUnit = (idx: number) => {
    if (!draftPack || draftPack.units.length <= 1) return;
    const nextUnits = draftPack.units
      .filter((_, i) => i !== idx)
      .map((u, i) => ({ ...u, order: i + 1 }));
    setDraftPack({ ...draftPack, units: nextUnits });
  };

  const handleSaveDraft = () => {
    if (!draftPack) return;
    const res = saveCustomCourse(draftPack);
    if (!res.ok) {
      setErrorMsg(res.error);
      return;
    }
    pushToast({
      title: `Curso listo: ${res.pack.shortTitle}`,
      detail: `${res.pack.units.length} unidades compiladas con laboratorios y práctica verificada.`,
      tone: 'success'
    });
    setDraftPack(null);
    setTab('library');
    navigate('map');
  };

  return (
    <section className="page-shell course-studio-page">
      <header className="course-studio-hero">
        <div>
          <span className="badge badge-cyan">RatioPrima Multi-Carrera · Pre-Uni + Ingeniería</span>
          <h1>Subí tu material y el sistema se adapta a tu cátedra</h1>
          <p>
            Cargá un cuadernillo, programa de cátedra o guía de TP (PDF, foto o texto). RatioPrima respeta el
            <strong> orden exacto de tus unidades</strong>, desarma las fórmulas en lenguaje humano, arma laboratorios
            interactivos 2D/3D y genera ejercicios verificados con <code>mathjs</code>.
          </p>
        </div>
        <div className="course-studio-actions">
          <button
            type="button"
            className={`btn ${tab === 'library' ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => setTab('library')}
          >
            Biblioteca ({courses.length})
          </button>
          <button
            type="button"
            className={`btn ${tab === 'ingest' ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => setTab('ingest')}
          >
            + Subir material / PDF
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => importInputRef.current?.click()}
          >
            Importar JSON
          </button>
          <input
            ref={importInputRef}
            type="file"
            accept=".json,application/json"
            style={{ display: 'none' }}
            onChange={handleImportJsonFile}
          />
        </div>
      </header>

      {tab === 'library' ? (
        <div className="course-library-panel">
          <div className="course-filter-bar">
            {(['all', 'pre-uni', 'ciclo-basico', 'ciclo-superior'] as const).map((lvl) => (
              <button
                key={lvl}
                type="button"
                className={`chip-btn ${levelFilter === lvl ? 'active' : ''}`}
                onClick={() => setLevelFilter(lvl)}
              >
                {lvl === 'all' ? 'Todas las carreras' : LEVEL_LABELS[lvl]}
              </button>
            ))}
          </div>

          <div className="course-cards-grid">
            {filteredCourses.map((pack) => {
              const isActive = pack.id === activeCourseId;
              return (
                <article key={pack.id} className={`course-card ${isActive ? 'is-active' : ''}`}>
                  <div className="course-card-top">
                    <span className="course-level-pill">{LEVEL_LABELS[pack.level]}</span>
                    <span className="course-style-pill">
                      {pack.pedagogyStyle === 'cuento-visual' ? 'Modo Cuento Visual' : 'Intuitivo + Formal'}
                    </span>
                  </div>
                  <h3>{pack.title}</h3>
                  <div className="course-card-meta">
                    <span>{pack.institution}</span>
                    <span>·</span>
                    <span>{pack.career}</span>
                  </div>
                  <p className="course-card-desc">{pack.description}</p>
                  <div className="course-card-stats">
                    <span><strong>{pack.units.length}</strong> unidades en orden</span>
                    <span>
                      <strong>
                        {pack.units.reduce((sum, u) => sum + u.exerciseTemplates.length, 0) || '∞'}
                      </strong>{' '}
                      plantillas mathjs
                    </span>
                  </div>
                  <div className="course-card-footer">
                    <button
                      type="button"
                      className={`btn ${isActive ? 'btn-ghost' : 'btn-primary'}`}
                      onClick={() => handleActivate(pack)}
                    >
                      {isActive ? 'Activa · Abrir mapa →' : 'Estudiar esta materia'}
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => handleExport(pack)}
                      title="Exportar CoursePack para compartir con compañeros"
                    >
                      Exportar
                    </button>
                    {!pack.builtIn ? (
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => deleteCustomCourse(pack.id)}
                        title="Eliminar curso personalizado"
                      >
                        Borrar
                      </button>
                    ) : null}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="course-ingest-panel">
          {!draftPack ? (
            <form className="course-ingest-form" onSubmit={handleCompileMaterial}>
              <div className="course-form-grid">
                <label>
                  <span>Nombre de la materia / cuadernillo</span>
                  <input
                    type="text"
                    placeholder="Ej: Análisis Matemático II · UTN"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                  />
                </label>
                <label>
                  <span>Universidad / Escuela</span>
                  <input
                    type="text"
                    placeholder="Ej: UNR / UTN / UBA"
                    value={institution}
                    onChange={(e) => setInstitution(e.target.value)}
                  />
                </label>
                <label>
                  <span>Rama de Ingeniería</span>
                  <select
                    value={branch}
                    onChange={(e) => {
                      const val = e.target.value as EngineeringBranch;
                      setBranch(val);
                      const found = BRANCH_OPTIONS.find((b) => b.value === val);
                      if (found) setCareer(found.label);
                    }}
                  >
                    {BRANCH_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  <span>Nivel académico</span>
                  <select
                    value={level}
                    onChange={(e) => {
                      const nextLevel = e.target.value as EngineeringLevel;
                      setLevel(nextLevel);
                      setPedagogyStyle(nextLevel === 'pre-uni' ? 'cuento-visual' : 'intuitivo-formal');
                    }}
                  >
                    <option value="pre-uni">Pre-Universitario / Ingreso</option>
                    <option value="ciclo-basico">Universitario — Ciclo Básico (1°–2° año)</option>
                    <option value="ciclo-superior">Universitario — Ciclo Superior (3°–5° año)</option>
                  </select>
                </label>
                <label>
                  <span>Estilo de explicación</span>
                  <select
                    value={pedagogyStyle}
                    onChange={(e) => setPedagogyStyle(e.target.value as PedagogyStyle)}
                  >
                    <option value="cuento-visual">Cuento visual simple (ideal 12–18 años / ingreso)</option>
                    <option value="intuitivo-formal">Intuitivo + rigor formal y unidades SI (facultad)</option>
                  </select>
                </label>
                <label>
                  <span>Subir archivo (PDF, foto de pizarrón, .txt / .md)</span>
                  <input
                    type="file"
                    accept=".pdf,.png,.jpg,.jpeg,.webp,.txt,.md"
                    onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
                  />
                </label>
              </div>

              <label className="course-textarea-field">
                <div className="course-textarea-head">
                  <span>O pegá el programa / índice / apuntes (respetamos el orden exacto)</span>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => {
                      setTitle('Análisis + Álgebra · Ejemplo Ingeniería');
                      setInstitution('Facultad de Ingeniería');
                      setRawText(SAMPLE_SYLLABUS);
                    }}
                  >
                    Cargar ejemplo de Ingeniería
                  </button>
                </div>
                <textarea
                  rows={9}
                  placeholder="# Unidad 1: Límites (pp. 1-14)&#10;Definición, indeterminaciones 0/0...&#10;&#10;# Unidad 2: Derivadas (pp. 15-30)&#10;..."
                  value={rawText}
                  onChange={(e) => setRawText(e.target.value)}
                />
              </label>

              {errorMsg ? <div className="course-error-banner">{errorMsg}</div> : null}

              <div className="course-form-actions">
                <button type="submit" className="btn btn-primary" disabled={compiling}>
                  {compiling ? 'Compilando material...' : 'Compilar curso respetando el orden →'}
                </button>
              </div>
            </form>
          ) : (
            <div className="course-draft-editor">
              <div className="course-draft-head">
                <div>
                  <span className="badge badge-cyan">{compileMode}</span>
                  <h2>Revisá el orden de unidades antes de guardar</h2>
                  <p>
                    Podés renombrar unidades, ajustar páginas, reordenarlas o borrar lo que no entra en tu próximo parcial.
                  </p>
                </div>
                <div className="course-draft-actions">
                  <button type="button" className="btn btn-ghost" onClick={() => setDraftPack(null)}>
                    ← Volver a editar entrada
                  </button>
                  <button type="button" className="btn btn-primary" onClick={handleSaveDraft}>
                    Guardar y abrir materia ({draftPack.units.length} unidades)
                  </button>
                </div>
              </div>

              <div className="course-draft-units">
                {draftPack.units.map((unit, idx) => (
                  <div key={unit.id} className="course-draft-unit-row">
                    <span className="course-draft-order">#{unit.order}</span>
                    <input
                      type="text"
                      value={unit.title}
                      onChange={(e) => updateDraftUnitTitle(idx, e.target.value)}
                      aria-label={`Título unidad ${unit.order}`}
                    />
                    <input
                      type="text"
                      className="course-draft-pages"
                      placeholder="pp. 1-12"
                      value={unit.pagesRange}
                      onChange={(e) => updateDraftUnitPages(idx, e.target.value)}
                      aria-label={`Páginas unidad ${unit.order}`}
                    />
                    <span className="course-draft-badge">
                      {unit.visualBinding?.primitive || 'symbolic_steps'}
                    </span>
                    <div className="course-draft-btns">
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => moveDraftUnit(idx, -1)}>
                        ↑
                      </button>
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => moveDraftUnit(idx, 1)}>
                        ↓
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => removeDraftUnit(idx)}
                        disabled={draftPack.units.length <= 1}
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
