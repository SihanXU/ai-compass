// The arena: pairwise picks over the ideologies. Pure functions; the page owns storage and the DOM.
// Every ideology starts at Elo 1500, and one pick moves both ratings by how surprising the result was.
export const START = 1500;
export const K = 32;
export const VERSION = 1;

export const newState = () => ({ v: VERSION, votes: 0, r: {}, w: {}, l: {} });
export const ratingOf = (s, id) => s.r[id] ?? START;
export const played = (s, id) => (s.w[id] || 0) + (s.l[id] || 0);
/** how many ideologies have been picked at least once */
export const seen = (s) => Object.keys(s.r).length;
/** the chance the first rating beats the second: 1 for a certain win, 0 for a certain loss */
export const expected = (ra, rb) => 1 / (1 + Math.pow(10, (rb - ra) / 400));

/** win beats lose. The gain is the loss: no rating enters or leaves the board. */
export function applyVote(s, win, lose) {
  if (!win || !lose || win === lose) return s;
  const ra = ratingOf(s, win), rb = ratingOf(s, lose);
  const d = K * (1 - expected(ra, rb));
  return {
    ...s,
    votes: s.votes + 1,
    r: { ...s.r, [win]: ra + d, [lose]: rb - d },
    w: { ...s.w, [win]: (s.w[win] || 0) + 1 },
    l: { ...s.l, [lose]: (s.l[lose] || 0) + 1 },
  };
}

/** every id with its record, best rating first; ties go to more wins, then to the id */
export function board(s, ids) {
  return ids
    .map((id) => ({ id, rating: ratingOf(s, id), wins: s.w[id] || 0, losses: s.l[id] || 0, picks: played(s, id) }))
    .sort((a, b) => b.rating - a.rating || b.wins - a.wins || a.id.localeCompare(b.id));
}

/**
 * Two distinct ids. Ideologies with fewer picks are likelier, so the board fills in instead of circling
 * the same few, and the pair just shown is not drawn again. rnd is injectable so a test can pin it down.
 */
export function pickPair(ids, s, avoid = [], rnd = Math.random) {
  const fresh = ids.filter((id) => !avoid.includes(id));
  const from = fresh.length >= 2 ? fresh : ids.slice();
  const weight = (id) => 1 / (1 + played(s, id));
  const pick = (list) => {
    let total = 0;
    for (const id of list) total += weight(id);
    let x = rnd() * total;
    for (const id of list) { x -= weight(id); if (x <= 0) return id; }
    return list[list.length - 1];
  };
  const a = pick(from);
  const rest = from.filter((id) => id !== a);
  if (!rest.length) return [a, null];
  return [a, pick(rest)];
}
