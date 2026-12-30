const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
for (const ext of ['.jpg', '.mp4']) require.extensions[ext] = (mod, file) => (mod.exports = file);
const photos = require('../src/nutrition/planPhotos');
const meals = require('../scripts/atelier/foods.json');
const movements = require('../docs/atelier/Movements.json');
const { videos } = require('../src/services/exerciseDbService');
const atelier = path.resolve(__dirname, '../docs/atelier');

test('Expo meals use the same photos as the Flow planner and cover offline foods', () => {
  const planner = fs.readFileSync(path.resolve(__dirname, '../scripts/atelier/planner.js'), 'utf8');
  const ids = JSON.parse(planner.match(/const mealPhotos=(\[\d[\d,]+\])/)[1]);
  assert.equal(meals.length, ids.length);
  meals.forEach(([name], index) => {
    assert.equal(
      photos.get(name.toLowerCase()),
      path.join(atelier, 'Food-photos', ids[index] + '.jpg'),
    );
  });
  for (const item of require('../src/nutrition/catalogData.json')) {
    if (item.source === 'MFIT' && item.imageKey?.startsWith('Food-photos/')) {
      assert.ok(photos.has(item.name.trim().toLowerCase()), item.name);
    }
  }
  for (const file of new Set(photos.values())) assert.ok(fs.statSync(file).size > 0, file);
});

test('Each Expo exercise poster and MP4 share the Flow movement index', () => {
  assert.equal(videos.length, movements.length);
  assert.equal(new Set(videos.map((m) => m.id)).size, movements.length);
  videos.forEach(({ id, name, video }, i) => {
    const number = String(i).padStart(4, '0');
    assert.equal(id, movements[i].id);
    assert.equal(name, movements[i].name);
    assert.ok(path.basename(video).startsWith(number + '-'), name);
    assert.ok(fs.statSync(video).size > 0, name);
    assert.ok(fs.statSync(path.join(atelier, 'art/rig', number + '.webp')).size > 0, name);
  });
});
