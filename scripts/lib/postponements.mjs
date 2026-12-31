// The "Postponements" line for one competition, in the travel notes.
// A source counts as a check only for the games it actually listed (named in fixture.sources). Being readable is not
// enough: Sky's pages, for example, can load normally and show none of the days in the window.
const games = n => `${n} ${n === 1 ? 'game' : 'games'}`;
const CHECK_CLUBS = 'check the clubs before travelling.';

export function postponementLine(name, results, fixtures) {
  const capable = results.filter(r => r.ok && r.postponements);
  if (!capable.length) {
    return `${name}: postponements could not be checked: none of the sources for this section report them, or none could be read. Check the clubs before travelling.`;
  }
  const total = fixtures.length;
  if (!total) return `${name}: no games listed, so there were no postponements to check.`;

  const listed = r => fixtures.filter(f => f.sources.includes(r.name)).length;
  const names = rs => [...new Set(rs.map(r => r.name))].join(', ');
  const used = capable.filter(r => listed(r) > 0);
  if (!used.length) {
    return `${name}: postponements could not be checked: the sources that report them (${names(capable)}) list none of these ${games(total)}. Check the clubs before travelling.`;
  }

  const usedList = [...new Set(used.map(r => (listed(r) === total ? r.name : `${r.name} (${listed(r)} of ${games(total)})`)))].join(', ');
  const postponed = fixtures.filter(f => f.status === 'postponed').length;
  const found = postponed ? `${postponed} marked postponed (listed above)` : 'none marked postponed';
  const checked = fixtures.filter(f => used.some(r => f.sources.includes(r.name))).length;
  // A source with a partialNote only ever lists some clubs, so finding none of its games here is normal.
  const absent = capable.filter(r => !used.includes(r) && !r.partialNote);
  const absentNote = absent.length ? ` Not checked in ${names(absent)}, which could be read but listed none of these games.` : '';

  if (checked < total) {
    return `${name}: postponements could be checked for only ${checked} of ${games(total)} (${usedList}); ${found}. The rest could not be checked, so ${CHECK_CLUBS}${absentNote}`;
  }
  return `${name}: postponements checked in ${usedList}; ${found}.${absentNote}`;
}
