import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { matchesSearch } from '../src/utils/search.ts';

const { entries } = JSON.parse(readFileSync('src/data/catalogData.json', 'utf8'));

test('every paper in the catalog has its PDF', () => {
  assert.deepEqual(entries.filter((e) => !existsSync(`public/${e.relativePath}`)).map((e) => e.id), []);
});

test('paper ids are unique', () => {
  assert.equal(new Set(entries.map((e) => e.id)).size, entries.length);
});

test('search forgives digits and spellings', () => {
  assert.ok(matchesSearch('বুখারী ২০২৫', 'bukhari 2025'));
  assert.ok(!matchesSearch('মুসলিম ২০২৫', 'bukhari'));
});
