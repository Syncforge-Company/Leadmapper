import { test } from 'node:test';
import assert from 'node:assert/strict';
import { scoreLead } from '../src/score.js';

const completeProfile = { hasHours: true, hasDescription: true };
const goodSite = { status: 'ok', https: true, hasViewport: true, hasDescription: true };

test('a business without a site gets the strongest problem first', () => {
  const result = scoreLead({ ...completeProfile, site: { status: 'none' }, phone: '(92) 99999-0000', rating: 4.8, reviews: 50 });

  assert.equal(result.score, 75);
  assert.equal(result.reasons[0].key, 'none');
  assert.deepEqual(result.strengths.map((s) => s.key), ['hasPhone', 'goodRating', 'established']);
});

test('a healthy site with a complete profile scores only its strengths', () => {
  const result = scoreLead({ ...completeProfile, site: goodSite, phone: '', rating: 4.0, reviews: 5 });

  assert.equal(result.score, 0);
  assert.deepEqual(result.reasons, []);
});

test('site problems are listed from the most to the least important', () => {
  const site = { status: 'ok', https: false, hasViewport: false, hasDescription: false };
  const result = scoreLead({ site, hasHours: false, hasDescription: true });

  assert.deepEqual(result.reasons.map((r) => r.key), ['noViewport', 'noHttps', 'noDescription', 'incompleteProfile']);
  assert.equal(result.score, 45);
});

test('the score never goes above 100', () => {
  const result = scoreLead({ site: { status: 'none' }, phone: 'x', rating: 5, reviews: 100, hasHours: false, hasDescription: false });
  assert.equal(result.score, 80);

  const social = scoreLead({ site: { status: 'social' }, phone: 'x', rating: 5, reviews: 100, hasHours: false, hasDescription: false });
  assert.ok(social.score <= 100);
});
