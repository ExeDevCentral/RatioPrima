import { z } from 'zod';
import type { LabKind, Lesson, Question, World, WorldIcon } from './types.ts';

export const EngineeringLevelSchema = z.enum(['pre-uni', 'ciclo-basico', 'ciclo-superior']);
export type EngineeringLevel = z.infer<typeof EngineeringLevelSchema>;

export const PedagogyStyleSchema = z.enum(['cuento-visual', 'intuitivo-formal']);
export type PedagogyStyle = z.infer<typeof PedagogyStyleSchema>;

export const EngineeringBranchSchema = z.enum([
  'ingreso',
  'basicas',
  'sistemas',
  'electronica',
  'mecanica',
  'civil',
  'quimica',
  'industrial',
  'general'
]);
export type EngineeringBranch = z.infer<typeof EngineeringBranchSchema>;

export const VisualPrimitiveSchema = z.enum([
  'plot2d',
  'space3d',
  'phasor_wave',
  'story_diagram',
  'symbolic_steps'
]);
export type VisualPrimitive = z.infer<typeof VisualPrimitiveSchema>;

export const SliderParamSchema = z.object({
  key: z.string().min(1),
  label: z.string().min(1),
  min: z.number(),
  max: z.number(),
  step: z.number().positive(),
  defaultValue: z.number(),
  unit: z.string().optional()
});
export type SliderParam = z.infer<typeof SliderParamSchema>;

export const VisualBindingSchema = z.object({
  primitive: VisualPrimitiveSchema,
  title: z.string().min(1),
  subtitle: z.string().optional(),
  expression: z.string().optional(),
  secondaryExpression: z.string().optional(),
  showDerivative: z.boolean().optional(),
  showIntegral: z.boolean().optional(),
  vectors3d: z
    .array(
      z.object({
        label: z.string(),
        coords: z.tuple([z.number(), z.number(), z.number()]),
        color: z.string().optional()
      })
    )
    .optional(),
  diagramNodes: z
    .array(
      z.object({
        id: z.string(),
        label: z.string(),
        formula: z.string().optional(),
        meaning: z.string()
      })
    )
    .optional(),
  sliders: z.array(SliderParamSchema).default([])
});
export type VisualBinding = z.infer<typeof VisualBindingSchema>;

export const FormulaStoryItemSchema = z.object({
  id: z.string().min(1),
  latex: z.string().min(1),
  title: z.string().min(1),
  spokenReading: z.string().min(1),
  storyAnalogy: z.string().min(1),
  commonTrap: z.string().optional(),
  symbols: z
    .array(
      z.object({
        symbol: z.string().min(1),
        meaning: z.string().min(1)
      })
    )
    .default([])
});
export type FormulaStoryItem = z.infer<typeof FormulaStoryItemSchema>;

export const ParametricVarSpecSchema = z.object({
  min: z.number(),
  max: z.number(),
  step: z.number().positive().default(1),
  nonZero: z.boolean().optional()
});
export type ParametricVarSpec = z.infer<typeof ParametricVarSpecSchema>;

export const ParametricExerciseTemplateSchema = z.object({
  id: z.string().min(1),
  unitId: z.string().min(1),
  title: z.string().min(1),
  difficulty: z.union([z.literal(1), z.literal(2), z.literal(3)]).default(1),
  kind: z
    .enum(['algebraic', 'derivative', 'matrix_det', 'complex', 'vector_dot', 'physics_unit'])
    .default('algebraic'),
  variables: z.record(z.string(), ParametricVarSpecSchema).default({}),
  promptTemplate: z.string().min(1),
  latexTemplate: z.string().optional(),
  answerExpr: z.string().min(1),
  answerUnit: z.string().optional(),
  stepsTemplates: z.array(z.string()).default([]),
  hint: z.string().optional(),
  takeaway: z.string().optional()
});
export type ParametricExerciseTemplate = z.infer<typeof ParametricExerciseTemplateSchema>;

export const CourseQuestionSchema = z.object({
  id: z.string().min(1),
  prompt: z.string().min(1),
  options: z.array(z.string()).min(2),
  correct: z.number().int().min(0),
  explanation: z.string().min(1),
  hint: z.string().optional(),
  difficulty: z.union([z.literal(1), z.literal(2), z.literal(3)]).default(1),
  tags: z.array(z.string()).optional()
});

export const CourseUnitSchema = z.object({
  id: z.string().min(1),
  order: z.number().int().min(1),
  title: z.string().min(1),
  subtitle: z.string().default(''),
  pagesRange: z.string().default(''),
  description: z.string().default(''),
  color: z.string().default('#22d3ee'),
  accent: z.string().default('#0891b2'),
  icon: z
    .enum(['orbit', 'flame', 'compass', 'cube', 'scale', 'frontier', 'nexus', 'trophy'])
    .default('compass'),
  concepts: z.array(z.string()).default([]),
  theory: z
    .array(
      z.object({
        heading: z.string().optional(),
        body: z.string().min(1),
        note: z.string().optional()
      })
    )
    .default([]),
  formulas: z.array(z.string()).default([]),
  formulaStories: z.array(FormulaStoryItemSchema).default([]),
  visualBinding: VisualBindingSchema.optional(),
  legacyLab: z
    .enum(['numberline', 'balance', 'unitcircle', 'parabola', 'tiles', 'systems', 'radicals', 'laser3d'])
    .optional(),
  legacyScene3d: z.string().optional(),
  steps: z
    .array(
      z.object({
        title: z.string(),
        detail: z.string(),
        latex: z.string().optional()
      })
    )
    .default([]),
  questions: z.array(CourseQuestionSchema).default([]),
  exerciseTemplates: z.array(ParametricExerciseTemplateSchema).default([])
});
export type CourseUnit = z.infer<typeof CourseUnitSchema>;

export const CoursePackSchema = z.object({
  schemaVersion: z.literal(1).default(1),
  id: z.string().min(1),
  title: z.string().min(1),
  shortTitle: z.string().min(1),
  institution: z.string().default('Cátedra personalizada'),
  career: z.string().default('Ingeniería'),
  branch: EngineeringBranchSchema.default('basicas'),
  level: EngineeringLevelSchema.default('ciclo-basico'),
  pedagogyStyle: PedagogyStyleSchema.default('intuitivo-formal'),
  description: z.string().default(''),
  sourceLabel: z.string().default('Material de estudio'),
  builtIn: z.boolean().default(false),
  createdAt: z.string().default(() => new Date().toISOString()),
  units: z.array(CourseUnitSchema).min(1)
});
export type CoursePack = z.infer<typeof CoursePackSchema>;

export function validateCoursePack(input: unknown): { ok: true; pack: CoursePack } | { ok: false; error: string } {
  const parsed = CoursePackSchema.safeParse(input);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return {
      ok: false,
      error: issue ? `${issue.path.join('.') || 'pack'}: ${issue.message}` : 'CoursePack inválido'
    };
  }
  return { ok: true, pack: parsed.data };
}

export function exportCoursePackJson(pack: CoursePack): string {
  return JSON.stringify(pack, null, 2);
}

export function importCoursePackJson(raw: string): { ok: true; pack: CoursePack } | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(raw);
    return validateCoursePack(parsed);
  } catch {
    return { ok: false, error: 'El archivo JSON no tiene un formato válido.' };
  }
}

function inferLabKind(unit: CourseUnit): LabKind {
  if (unit.legacyLab) return unit.legacyLab;
  const prim = unit.visualBinding?.primitive;
  if (prim === 'plot2d') return 'parabola';
  if (prim === 'phasor_wave') return 'unitcircle';
  if (prim === 'space3d') return 'laser3d';
  if (prim === 'story_diagram') return 'balance';
  return 'systems';
}

/**
 * Convierte cualquier CoursePack compilado a la estructura World[]/Lesson[]
 * que consumen MapView, LessonView, ExamView y ProgressView.
 */
export function coursePackToWorlds(pack: CoursePack): World[] {
  return [...pack.units]
    .sort((a, b) => a.order - b.order)
    .map((unit): World => {
      const lesson: Lesson = {
        id: `${pack.id}__${unit.id}`,
        worldId: unit.id,
        title: unit.title,
        tagline: unit.subtitle || unit.description || `Unidad ${unit.order} · ${pack.shortTitle}`,
        minutes: Math.max(10, unit.theory.length * 5 + unit.questions.length * 2),
        xp: 120 + unit.questions.length * 15,
        concepts: unit.concepts.length > 0 ? unit.concepts : [unit.title],
        theory:
          unit.theory.length > 0
            ? unit.theory
            : [
                {
                  heading: unit.title,
                  body: unit.description || 'Contenido extraído del material de estudio.'
                }
              ],
        formulas: unit.formulas,
        lab: inferLabKind(unit),
        scene3d: unit.legacyScene3d,
        steps:
          unit.steps.length > 0
            ? unit.steps
            : unit.formulaStories.map((f) => ({
                title: f.title,
                detail: `${f.spokenReading} — ${f.storyAnalogy}`,
                latex: f.latex
              })),
        questions: unit.questions as Question[],
        source: unit.pagesRange ? `${pack.sourceLabel} · ${unit.pagesRange}` : pack.sourceLabel
      };

      return {
        id: unit.id,
        order: unit.order,
        name: unit.title,
        subtitle: unit.pagesRange ? `${unit.subtitle || pack.shortTitle} · ${unit.pagesRange}` : unit.subtitle || pack.shortTitle,
        description: unit.description,
        icon: unit.icon as WorldIcon,
        color: unit.color,
        accent: unit.accent,
        lessons: [lesson]
      };
    });
}
