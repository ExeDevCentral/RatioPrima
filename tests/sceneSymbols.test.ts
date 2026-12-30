import test from 'node:test';
import assert from 'node:assert/strict';
import { getSceneSymbols, KID_SYMBOLS, SCENE_KID_PROMPTS } from '../src/data/sceneSymbols.ts';
import { SCENE_ORDER } from '../src/components/labs/scene3dConfig.ts';

test('sceneSymbols: cada escena 3D tiene glosario de símbolos y siglas no vacío', () => {
  for (const kind of SCENE_ORDER) {
    const list = getSceneSymbols(kind);
    assert.ok(list.length >= 3, `La escena ${kind} debería tener al menos 3 símbolos explicados`);
    for (const entry of list) {
      assert.ok(entry.token.length > 0);
      assert.ok(entry.reads.length > 0);
      assert.ok(entry.simple.length > 10);
      assert.ok(entry.example.length > 5);
    }
  }
});

test('sceneSymbols: incluye las siglas clave de trigonometría y conjuntos', () => {
  assert.equal(KID_SYMBOLS.CO.reads, 'Cateto Opuesto');
  assert.equal(KID_SYMBOLS.CA.reads, 'Cateto Adyacente');
  assert.equal(KID_SYMBOLS.H.reads, 'Hipotenusa');
  assert.equal(KID_SYMBOLS.N.reads, 'Naturales');
  assert.ok(SCENE_KID_PROMPTS.righttriangle3d.length >= 2);
});
