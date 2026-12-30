import test from 'node:test';
import assert from 'node:assert/strict';
import {
  linearSystem2DData,
  parabola2DData,
  rationalValueAt,
  triangle2DData
} from '../src/lib/mafs2dMath.ts';

test('triangle2DData: verifica razones pitagóricas exactas', () => {
  const t = triangle2DData(30, 2);
  assert.ok(Math.abs(t.CO - 1) < 1e-6);
  assert.ok(Math.abs(t.CA - Math.sqrt(3)) < 1e-6);
  assert.ok(Math.abs(t.CO * t.CO + t.CA * t.CA - t.H * t.H) < 1e-6);
});

test('parabola2DData: vértice, discriminante y raíces reales', () => {
  const p = parabola2DData(1, -5, 6);
  assert.equal(p.xv, 2.5);
  assert.equal(p.delta, 1);
  assert.deepEqual(p.roots, [2, 3]);

  const noRoots = parabola2DData(1, 0, 2);
  assert.equal(noRoots.roots.length, 0);
});

test('linearSystem2DData: secantes, paralelas y coincidentes', () => {
  const u = linearSystem2DData(1, 0.5, -1, 1.5);
  assert.equal(u.status, 'unique');
  assert.ok(u.x !== null && Math.abs(u.x - 0.5) < 1e-6);
  assert.ok(u.y !== null && Math.abs(u.y - 1.0) < 1e-6);

  assert.equal(linearSystem2DData(1, 0.5, 1, 2).status, 'parallel');
  assert.equal(linearSystem2DData(1, 0.5, 1, 0.5).status, 'coincident');
});

test('rationalValueAt: devuelve null cerca del muro x = m', () => {
  assert.equal(rationalValueAt(-2, 2, -2), null);
  assert.equal(rationalValueAt(2, 2, -2), 0);
});
