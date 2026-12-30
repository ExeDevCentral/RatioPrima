/**
 * Funciones puras de cálculo para las vistas 2D vectoriales (Mafs)
 * de los 9 temas del cuadernillo.
 */

export interface Triangle2DData {
  angleDeg: number;
  rad: number;
  H: number;
  CO: number;
  CA: number;
  sin: number;
  cos: number;
  tan: number;
}

export function triangle2DData(angleDeg: number, scale: number): Triangle2DData {
  const clamped = Math.max(2, Math.min(88, angleDeg));
  const rad = (clamped * Math.PI) / 180;
  const sin = Math.sin(rad);
  const cos = Math.cos(rad);
  const tan = Math.tan(rad);
  const H = Math.max(0.2, scale);
  return {
    angleDeg: clamped,
    rad,
    H,
    CO: H * sin,
    CA: H * cos,
    sin,
    cos,
    tan
  };
}

export interface Parabola2DData {
  a: number;
  b: number;
  c: number;
  xv: number;
  yv: number;
  delta: number;
  roots: number[];
}

export function parabola2DData(a: number, b: number, c: number): Parabola2DData {
  const safeA = Math.abs(a) < 0.05 ? (a < 0 ? -0.05 : 0.05) : a;
  const xv = -b / (2 * safeA);
  const yv = safeA * xv * xv + b * xv + c;
  const delta = b * b - 4 * safeA * c;
  const roots: number[] = [];
  if (Math.abs(delta) < 1e-6) {
    roots.push(xv);
  } else if (delta > 0) {
    const sq = Math.sqrt(delta);
    const r1 = (-b - sq) / (2 * safeA);
    const r2 = (-b + sq) / (2 * safeA);
    roots.push(Math.min(r1, r2), Math.max(r1, r2));
  }
  return { a: safeA, b, c, xv, yv, delta, roots };
}

export interface LinearSystem2DData {
  status: 'unique' | 'parallel' | 'coincident';
  x: number | null;
  y: number | null;
}

export function linearSystem2DData(
  m1: number,
  b1: number,
  m2: number,
  b2: number
): LinearSystem2DData {
  const diffM = m1 - m2;
  if (Math.abs(diffM) < 1e-4) {
    return Math.abs(b1 - b2) < 1e-4
      ? { status: 'coincident', x: null, y: null }
      : { status: 'parallel', x: null, y: null };
  }
  const x = (b2 - b1) / diffM;
  const y = m1 * x + b1;
  return { status: 'unique', x, y };
}

export function rationalValueAt(x: number, root: number, wall: number): number | null {
  if (Math.abs(x - wall) < 0.04) return null;
  return (x - root) / (x - wall);
}
