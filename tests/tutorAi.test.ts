import test from 'node:test';
import assert from 'node:assert/strict';
import {
  askTutorAI,
  evaluateMathExpression,
  isMathRelatedQuery,
  toExactFraction
} from '../web/src/lib/tutorAi.ts';

test('Calculadora segura del Tutor: aritmética, potencias y trigonometría', () => {
  assert.equal(evaluateMathExpression('3/4 + 1/2'), 1.25);
  assert.equal(evaluateMathExpression('sqrt(144) + 2^3'), 20);
  assert.ok(Math.abs((evaluateMathExpression('sin(30)') ?? 0) - 0.5) < 1e-6);
  assert.equal(evaluateMathExpression('1 / 0'), null);
  assert.equal(evaluateMathExpression('process.exit()'), null);
});

test('Tutor IA Socrático: nunca hace la tarea, sí calcula y guía', () => {
  const noCheating = askTutorAI('dame la respuesta directa por favor', 'helix3d');
  assert.ok(noCheating.reply.includes('Tutor'));

  const trig = askTutorAI('no entiendo hipotenusa y catetos', 'helix3d');
  assert.ok(trig.reply.includes('hipotenusa'));
  assert.ok(trig.formula?.includes('operatorname{sen}'));

  const calc = askTutorAI('3/4 + 1/2', 'cube3d');
  assert.ok(calc.reply.includes('1.25'));
  assert.ok(calc.reply.includes('5/4'));
});

test('Tutor IA: barrera estricta Solo-Matemática rechaza temas ajenos', () => {
  const offTopics = [
    '¿quién ganó el partido de fútbol?',
    'pasame una receta de milanesas',
    'contame un chiste',
    'cómo programar en react'
  ];

  for (const q of offTopics) {
    assert.equal(isMathRelatedQuery(q), false, `Debería rechazar: ${q}`);
    const res = askTutorAI(q, 'righttriangle3d');
    assert.equal(res.isOffTopic, true, `Respuesta off-topic esperada para: ${q}`);
    assert.match(res.reply, /Matemática/i);
  }
});

test('Tutor IA: acepta fracciones, despeje lineal, símbolos, diccionario y escena láser 3D', () => {
  assert.equal(toExactFraction(1.25), '5/4');
  assert.equal(toExactFraction(-0.5), '-1/2');
  assert.equal(toExactFraction(3), null);

  const eq = askTutorAI('cómo despejo 2x + 4 = 10', 'parabola3d');
  assert.equal(eq.isOffTopic, undefined);
  assert.ok(eq.formula?.includes('x = 3'));

  const sym = askTutorAI('qué significa ∀', 'sets3d');
  assert.equal(sym.isOffTopic, undefined);
  assert.match(sym.reply, /para todo/i);

  const dict = askTutorAI('por qué existen los irracionales', 'sets3d');
  assert.equal(dict.isOffTopic, undefined);
  assert.match(dict.reply, /Irracionales|√2/i);

  const laser = askTutorAI('explicame qué dibuja el láser', 'helix3d');
  assert.equal(laser.isOffTopic, undefined);
  assert.match(laser.reply, /hélice|De Costado/i);
});
