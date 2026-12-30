import test from 'node:test';
import assert from 'node:assert/strict';
import {
  coursePackToWorlds,
  exportCoursePackJson,
  importCoursePackJson
} from '../src/data/coursePackSchema.ts';
import {
  ALGEBRA_LINEAL_PACK,
  ANALISIS_1_PACK,
  CIRCUITOS_SENALES_PACK,
  FISICA_1_PACK,
  getBuiltInCoursePacks
} from '../src/data/coursePresets.ts';
import { compileMaterialHeuristically } from '../src/lib/courseCompiler.ts';
import {
  computeMatrixDeterminant,
  computeVectorDot,
  instantiateParametricTemplate,
  isUniversityAnswerEquivalent,
  verifyComplexAnswer,
  verifyDerivativeAnswer,
  verifyPhysicalQuantity
} from '../src/lib/universityMathEngine.ts';

test('built-in course catalog covers pre-uni, ciclo basico and ciclo superior engineering', () => {
  const packs = getBuiltInCoursePacks();
  assert.equal(packs.length, 5);
  assert.ok(packs.some((p) => p.level === 'pre-uni'));
  assert.ok(packs.some((p) => p.level === 'ciclo-basico'));
  assert.ok(packs.some((p) => p.level === 'ciclo-superior'));

  const json = exportCoursePackJson(ANALISIS_1_PACK);
  const reimported = importCoursePackJson(json);
  assert.equal(reimported.ok, true);
  if (reimported.ok) {
    assert.equal(reimported.pack.id, ANALISIS_1_PACK.id);
    assert.equal(reimported.pack.units.length, ANALISIS_1_PACK.units.length);
  }
});

test('coursePackToWorlds preserves exact unit ordering from the study material', () => {
  const worlds = coursePackToWorlds(ANALISIS_1_PACK);
  assert.deepEqual(
    worlds.map((w) => w.order),
    [1, 2, 3]
  );
  assert.equal(worlds[0].name, 'Límites y Continuidad');
  assert.equal(worlds[1].name, 'Derivadas y Recta Tangente');
  assert.equal(worlds[2].name, 'Integrales y Área Bajo la Curva');
});

test('compileMaterialHeuristically respects exact order, page ranges and binds right visual primitives', () => {
  const material = `
# Unidad 1: Derivadas y Recta Tangente (pp. 1-18)
- Regla de la potencia y regla de la cadena
f'(x) = 2x + 3

# Unidad 2: Vectores y Matrices en R3 (pp. 19-35)
- Producto escalar y determinante 2x2
det(A) = a*d - b*c

# Unidad 3: Fasores y Ondas Senoidales en CA (pp. 36-50)
- Impedancia compleja Z = R + jX
y(t) = A*sin(w*t + phi)
`;

  const pack = compileMaterialHeuristically({
    title: 'Matemática Aplicada Ing.',
    institution: 'UTN',
    career: 'Ing. Electrónica',
    level: 'ciclo-basico',
    rawText: material
  });

  assert.equal(pack.units.length, 3);
  assert.equal(pack.units[0].order, 1);
  assert.equal(pack.units[0].pagesRange, 'pp. 1-18');
  assert.equal(pack.units[0].visualBinding?.primitive, 'plot2d');

  assert.equal(pack.units[1].order, 2);
  assert.equal(pack.units[1].pagesRange, 'pp. 19-35');
  assert.equal(pack.units[1].visualBinding?.primitive, 'space3d');

  assert.equal(pack.units[2].order, 3);
  assert.equal(pack.units[2].pagesRange, 'pp. 36-50');
  assert.equal(pack.units[2].visualBinding?.primitive, 'phasor_wave');
});

test('universityMathEngine verifies symbolic derivatives, complex numbers, matrices, vectors and SI units', () => {
  const derivCheck = verifyDerivativeAnswer('3*x^2 - 5*x + 7', 'x', '-5 + 6*x');
  assert.equal(derivCheck.ok, true);

  const derivWrong = verifyDerivativeAnswer('3*x^2 - 5*x + 7', 'x', '3*x - 5');
  assert.equal(derivWrong.ok, false);

  assert.equal(verifyComplexAnswer('7 - 3j', '7 - 3i'), true);
  assert.equal(verifyComplexAnswer('(3 + 2i) + (4 - 5i)', '7 - 3i'), true);
  assert.equal(verifyComplexAnswer('7 + 3i', '7 - 3i'), false);

  assert.equal(verifyPhysicalQuantity('1 kW', '1000 W'), true);
  assert.equal(verifyPhysicalQuantity('50 cm', '0.5 m'), true);
  assert.equal(verifyPhysicalQuantity('20', '20 N'), true);
  assert.equal(verifyPhysicalQuantity('10 m', '10 s'), false);

  assert.equal(computeMatrixDeterminant([[3, 1], [2, 4]]), 10);
  assert.equal(computeVectorDot([2, 3, 0], [-3, 2, 5]), 0);
});

test('instantiateParametricTemplate generates verified exercises across all engineering presets', () => {
  const templates = [
    ...ANALISIS_1_PACK.units.flatMap((u) => u.exerciseTemplates.map((t) => ({ t, title: u.title }))),
    ...ALGEBRA_LINEAL_PACK.units.flatMap((u) => u.exerciseTemplates.map((t) => ({ t, title: u.title }))),
    ...FISICA_1_PACK.units.flatMap((u) => u.exerciseTemplates.map((t) => ({ t, title: u.title }))),
    ...CIRCUITOS_SENALES_PACK.units.flatMap((u) => u.exerciseTemplates.map((t) => ({ t, title: u.title })))
  ];

  assert.ok(templates.length >= 6);
  for (const { t, title } of templates) {
    const rec = instantiateParametricTemplate(t, title);
    assert.ok(rec.exercise.statement.length > 5);
    assert.ok(rec.expectedAnswer.length > 0);
    assert.equal(
      isUniversityAnswerEquivalent(rec.expectedAnswer, rec.expectedAnswer, t.kind),
      true,
      `Expected self-equivalence for template ${t.id} (${rec.expectedAnswer})`
    );
  }
});
