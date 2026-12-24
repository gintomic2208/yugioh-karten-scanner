import assert from 'node:assert/strict';
import { test } from 'node:test';
import { pool, type Helper } from '../src/app/pool.ts';

test('Zu wenig Speicher: Es geht mit weniger, frischen Helfern weiter', async () => {
  let alive = 0;
  const spawn = (limit: number) => async (): Promise<Helper> => { alive++; return { busy: () => 0, close: () => { alive--; }, send: async () => { if (alive > limit) throw new Error('failed to allocate'); return { data: new Float32Array([1]), dims: [1] }; } }; };
  const p = pool(spawn(1), 3, { gross: 0, zwei: 1 }, 1);
  await p.load('klein'); await p.load('zwei');
  assert.equal(alive, 1);
  assert.deepEqual((await Promise.all([p.run({ model: 'gross' }), p.run({ model: 'zwei' })])).map(t => t.dims), [[1], [1]]);
  alive = 0; await pool(spawn(3), 3, {}, 1).load('klein'); assert.equal(alive, 3, 'genug Speicher: alle bleiben');
  alive = 0; await assert.rejects(pool(spawn(0), 1, {}, 1).run({ model: 'x' }), /allocate/);
});
