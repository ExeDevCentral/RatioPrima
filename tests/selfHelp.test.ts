import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CLASSIC_MATH_TRAPS,
  KEYBOARD_SHORTCUTS,
  POMODORO_PRESETS,
  PRE_EXAM_CHECKLIST,
  STUCK_PROTOCOL_STEPS,
  SURVIVAL_CHEATSHEET
} from '../src/data/selfHelpGuide.ts';

test('selfHelpGuide provides complete student autonomy resources for pre-uni and university', () => {
  assert.equal(STUCK_PROTOCOL_STEPS.length, 4);
  assert.equal(CLASSIC_MATH_TRAPS.length, 6);
  assert.ok(SURVIVAL_CHEATSHEET.some((c) => c.level === 'pre-uni'));
  assert.ok(SURVIVAL_CHEATSHEET.some((c) => c.level === 'universitario'));
  assert.ok(PRE_EXAM_CHECKLIST.length >= 6);
  assert.ok(POMODORO_PRESETS.some((p) => p.minutes === 25));
  assert.ok(KEYBOARD_SHORTCUTS.some((s) => s.keys.includes('Alt + H')));
});
