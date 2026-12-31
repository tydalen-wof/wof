import { test } from 'node:test';
import assert from 'node:assert/strict';
import { postponementLine } from '../scripts/lib/postponements.mjs';
import { reconcile } from '../scripts/lib/reconcile.mjs';
import { makeFixture, result, failure } from '../scripts/lib/fixture.mjs';

const src = (name, o = {}) => ({ name, ok: true, postponements: true, ...o });
const games = (...sources) => sources.map(s => ({ status: 'scheduled', sources: s }));
const feed = src('Feed'), sky = src('Sky Sports'), fa = src('The FA', { postponements: false });

test('a source that listed every game is named as a check', () => {
  assert.equal(postponementLine('L', [feed, sky], games(['Feed', 'Sky Sports'], ['Feed', 'Sky Sports'])),
    'L: postponements checked in Feed, Sky Sports; none marked postponed.');
});

test('a source that listed only some games says how many', () => {
  assert.equal(postponementLine('L', [feed, sky], games(['Feed', 'Sky Sports'], ['Feed'], ['Feed'])),
    'L: postponements checked in Feed, Sky Sports (1 of 3 games); none marked postponed.');
});

test('a readable source that listed none of the games is not claimed as a check', () => {
  assert.equal(postponementLine('L', [feed, sky], games(['Feed'], ['Feed'])),
    'L: postponements checked in Feed; none marked postponed. Not checked in Sky Sports, which could be read but listed none of these games.');
});

test('if no source that reports postponements listed any game, nothing was checked', () => {
  const line = postponementLine('FA Cup', [fa, sky], games(['The FA'], ['The FA']));
  assert.equal(line, 'FA Cup: postponements could not be checked: the sources that report them (Sky Sports) list none of these 2 games. Check the clubs before travelling.');
});

test('part-checked sections give the count and tell the reader to check the rest', () => {
  const league = src('League feed', { partialNote: 'its own clubs only' }), club = src('Club site', { partialNote: 'one club only' });
  const fx = games(['The FA', 'League feed'], ['The FA'], ['League feed']);
  fx[0].status = 'postponed';
  assert.equal(postponementLine('FA Trophy', [fa, league, club], fx),
    'FA Trophy: postponements could be checked for only 2 of 3 games (League feed (2 of 3 games)); 1 marked postponed (listed above). The rest could not be checked, so check the clubs before travelling.');
});

test('no games, and no usable source, are reported differently', () => {
  assert.equal(postponementLine('L', [feed], []), 'L: no games listed, so there were no postponements to check.');
  for (const rs of [[fa], [{ ...feed, ok: false }]]) assert.match(postponementLine('L', rs, games(['The FA'])), /could not be checked: none of the sources/);
});

test('through reconcile: Sky showing only December does not count as checking January games', () => {
  const fx = (date, home, away, source) => makeFixture({ date, time: '15:00', home, away, competition: 'L', source });
  const base = result({ name: 'Feed', url: 'a', postponements: true }, { fixtures: [fx('2027-01-02', 'Arsenal', 'Everton', 'Feed')] });
  const dec = result({ name: 'Sky Sports', url: 'b', postponements: true }, { fixtures: [fx('2026-12-30', 'Everton', 'Arsenal', 'Sky Sports')], covers: new Set(['2026-12-30']), complete: false });
  const results = [base, dec, failure({ name: 'Broken site', url: 'c', postponements: true }, new Error('x'))];
  const rec = reconcile({ competition: 'L', results, window: { start: '2026-12-31', end: '2027-01-10' } });
  assert.equal(postponementLine('L', results, rec.fixtures),
    'L: postponements checked in Feed; none marked postponed. Not checked in Sky Sports, which could be read but listed none of these games.');
});
