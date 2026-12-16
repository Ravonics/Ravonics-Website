/**
 * Concierge retrieval (ADR 0003): BM25 over the release corpus, answering only with
 * passages copied from it. An ES module shared by the browser panel and the tests.
 *
 * The internal-name list stays out of this file on purpose: it would publish the
 * names. The build refuses a corpus that contains one (src/lib/concierge-corpus.ts).
 *
 * @typedef {{ heading: string, text: string }} Passage
 * @typedef {{ pages: { route: string, title: string, passages: Passage[] }[] }} Corpus
 * @typedef {Passage & { route: string, title: string }} Answer
 * @typedef {{ passage: Answer, weights: Map<string, number>, length: number, routeWeight: number }} Entry
 * @typedef {{ entries: Entry[], averageLength: number, documentFrequency: Map<string, number> }} Index
 */

const MAX_QUESTION_LENGTH = 300;
const MAX_ANSWERS = 3;
/** Share of the question's information a passage must cover before it counts as an answer. */
const MIN_COVERAGE = 0.6;
/** Further quotes must come close to the best one. */
const RELATIVE_SCORE = 0.7;
const SYNONYM_WEIGHT = 0.7;
/** Legal pages describe the forms, so they answer only when nothing else does as well. */
const LEGAL_ROUTES = /^\/(?:privacy|terms)\.html$/;
const LEGAL_WEIGHT = 0.6;
const K1 = 1.2;
const B = 0.5;
const TITLE_WEIGHT = 0.5;
const HEADING_WEIGHT = 1;
/** "UEI: YCBD…" answers a question about its label better than prose that mentions it. */
const FACT_LABEL = /^([^:.?]{2,40}): /;
const LABEL_WEIGHT = 2;

const STOP_WORDS = new Set(
  (
    'a about all am an and any are as at be by can code codes could did do does for from get give had has have hold how i if in is it its ' +
    'know like list many may me much my need number of on or our please ravonics say should show so some tell that the their ' +
    'there they this to us want was we were what when where which who why will with would you your'
  ).split(' ')
);

/** Words a buyer uses for what the site says another way. Keys and values are stems. */
const SYNONYMS = {
  certified: ['certification'],
  certification: ['certified'],
  registered: ['registration'],
  registration: ['registered'],
  authorized: ['authorization'],
  authorization: ['authorized'],
  headquarter: ['hq'],
  hq: ['headquarter'],
  office: ['headquarter'],
  located: ['headquarter'],
  address: ['headquarter'],
  team: ['teaming', 'partner'],
  teaming: ['team', 'partner'],
  partner: ['teaming'],
  subcontract: ['subcontractor', 'teaming'],
  email: ['contact'],
  phone: ['call'],
  telephone: ['phone', 'call'],
  clearance: ['cleared', 'clearable'],
  cleared: ['clearance'],
  founded: ['established'],
  started: ['established', 'founded']
};

const PROCUREMENT_INTENT =
  /\b(?:rf[piq]s?|solicitations?|sources sought|proposals?|bids?|quotes?|team(?:ing)? (?:with|on|up)|teaming|subcontract\w*|prime contract\w*|primes|sbirs?|sttrs?|procure\w*|acquisitions?|statement of work|sow|task orders?|requirements?|capability statement|pricing)\b/i;

/** One bounded line of plain text. */
export function normalizeQuestion(question) {
  return (
    String(question ?? '')
      // eslint-disable-next-line no-control-regex
      .replace(/[\u0000-\u001f\u007f]+/g, ' ')
      .replace(/ +/g, ' ')
      .trim()
      .slice(0, MAX_QUESTION_LENGTH)
  );
}

export function hasProcurementIntent(question) {
  return PROCUREMENT_INTENT.test(question);
}

/** Plural to singular, so "primes" finds "prime". */
function stem(token) {
  if (token.length > 4 && token.endsWith('ies')) return token.slice(0, -3) + 'y';
  if (token.length > 3 && token.endsWith('s') && !/(?:ss|us|is|cs)$/.test(token)) return token.slice(0, -1);
  return token;
}

/** @returns {string[]} */
export function tokenize(text) {
  const tokens = text.toLowerCase().normalize('NFKD').match(/[\p{L}\p{N}]+/gu) ?? [];
  return tokens.filter((token) => !STOP_WORDS.has(token)).map(stem);
}

/**
 * @param {Corpus} corpus
 * @returns {Index}
 */
export function buildIndex(corpus) {
  const entries = [];
  const documentFrequency = new Map();
  for (const { route, title, passages } of corpus.pages) {
    for (const { heading, text } of passages) {
      const weights = new Map();
      const add = (value, weight) => {
        for (const token of tokenize(value)) weights.set(token, (weights.get(token) ?? 0) + weight);
      };
      add(text, 1);
      add(heading, HEADING_WEIGHT);
      add(title, TITLE_WEIGHT);
      add(FACT_LABEL.exec(text)?.[1] ?? '', LABEL_WEIGHT);
      let length = 0;
      for (const [token, weight] of weights) {
        length += weight;
        documentFrequency.set(token, (documentFrequency.get(token) ?? 0) + 1);
      }
      const routeWeight = LEGAL_ROUTES.test(route) ? LEGAL_WEIGHT : 1;
      entries.push({ passage: { route, title, heading, text }, weights, length, routeWeight });
    }
  }
  const averageLength = entries.reduce((sum, entry) => sum + entry.length, 0) / Math.max(entries.length, 1);
  return { entries, averageLength, documentFrequency };
}

/**
 * The passages that answer a question, best first, word for word from the corpus.
 * Empty when no passage covers enough of the question: the caller says so.
 *
 * @param {Index} index
 * @param {string} question
 * @returns {Answer[]}
 */
export function answer(index, question) {
  const terms = [...new Set(tokenize(normalizeQuestion(question)))];
  if (terms.length === 0) return [];
  const total = index.entries.length;
  // A word the site never uses gets the highest weight, so an off-topic question fails coverage.
  const idf = (term) => {
    const documents = index.documentFrequency.get(term) ?? 0;
    return Math.log(1 + (total - documents + 0.5) / (documents + 0.5));
  };
  const information = terms.reduce((sum, term) => sum + idf(term), 0);

  const hits = [];
  for (const entry of index.entries) {
    const norm = K1 * (1 - B + (B * entry.length) / index.averageLength);
    let score = 0;
    let covered = 0;
    for (const term of terms) {
      let match = term;
      let factor = 1;
      if (!entry.weights.has(term)) {
        match = (SYNONYMS[term] ?? []).find((synonym) => entry.weights.has(synonym));
        factor = SYNONYM_WEIGHT;
      }
      if (!match) continue;
      const frequency = entry.weights.get(match);
      covered += idf(term) * factor;
      score += (idf(term) * factor * frequency * (K1 + 1)) / (frequency + norm);
    }
    const coverage = covered / information;
    if (coverage >= MIN_COVERAGE) hits.push({ passage: entry.passage, score: score * coverage * entry.routeWeight });
  }
  hits.sort((a, b) => b.score - a.score || a.passage.route.localeCompare(b.passage.route));

  const answers = [];
  const texts = new Set();
  for (const { passage, score } of hits) {
    if (answers.length === MAX_ANSWERS || score < hits[0].score * RELATIVE_SCORE) break;
    if (texts.has(passage.text)) continue;
    texts.add(passage.text);
    answers.push(passage);
  }
  return answers;
}
