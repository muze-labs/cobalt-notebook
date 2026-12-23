import test from 'node:test';
import assert from 'node:assert/strict';
import { callSource, controlCall, controlValue, parseChoices } from '../src/calculation/control.mjs';

test('only simple calls are offered and arguments remain data', () => {
  for (const expression of ['$.fee(2, 3)', '$.fee($.rate)', '$.fee(2) + 1',
    '$.fee()', '$.fee(1); $.fee(2)', '$.fee({})']) {
    assert.equal(controlCall(expression), undefined);
  }
  assert.deepEqual(controlCall("$.reportFor('rate')"), { fn: 'reportFor', argument: 'rate' });
  assert.deepEqual(controlCall('$.fee( -2.5 );'), { fn: 'fee', argument: -2.5 });
  const argument = 'rate"); $.fee(2); //';
  assert.deepEqual(controlCall(callSource('reportFor', argument)),
    { fn: 'reportFor', argument });
});

test('labels, argument types and defaults remain independent', () => {
  const input = {
    fn: 'reportFor', text: 'Which?', button: 'Show', initial: 1,
    choices: parseChoices('Rate = rate\nHours = hours', false), numeric: false
  };
  assert.deepEqual(controlValue(input).choices[1], { label: 'Hours', argument: 'hours' });
  assert.throws(() => parseChoices('Hours = hours', true), /number/);
  assert.throws(() => controlValue({ ...input, initial: 2 }), /default/);
});
