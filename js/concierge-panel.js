/*
 * Site concierge panel (ADR 0003). Answers are passages copied from
 * /concierge/corpus.json, shown as quotes with a link to their page. A question
 * stays in the browser unless the visitor sends it through the contact form.
 */
import { answer, buildIndex, hasProcurementIntent, normalizeQuestion } from '/js/concierge-engine.js';

const CORPUS_URL = '/concierge/corpus.json';
// js/concierge-handoff.js reads this key on the contact page.
const HANDOFF_KEY = 'ravonics.concierge.v1';
const MAX_HANDOFF_QUESTIONS = 10;
const EXAMPLES = [
  'What is your CAGE code?',
  'Which NAICS codes do you have?',
  'Are you HUBZone certified?',
  'How do you team with prime contractors?'
];

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

async function loadIndex() {
  const response = await fetch(CORPUS_URL);
  if (!response.ok) throw new Error(`corpus: HTTP ${response.status}`);
  return buildIndex(await response.json());
}

export function createPanel(root) {
  const dialog = element('dialog', 'rv-concierge-panel');
  dialog.setAttribute('aria-labelledby', 'rv-concierge-title');

  const head = element('div', 'rv-concierge-head');
  const title = element('h2', 'rv-concierge-title', 'Ask this website');
  title.id = 'rv-concierge-title';
  const close = element('button', 'rv-concierge-close', 'Close');
  close.type = 'button';
  close.addEventListener('click', () => dialog.close());
  head.append(title, close);

  const notice = element(
    'p',
    'rv-concierge-notice',
    'Answers are exact quotes from pages on this website. Your question stays in your browser unless you send it to us. ' +
      'Do not enter classified, controlled or export-controlled information.'
  );

  const log = element('div', 'rv-concierge-log');
  log.setAttribute('role', 'log');
  log.setAttribute('aria-label', 'Questions and answers');
  log.tabIndex = 0;

  const examples = element('div', 'rv-concierge-examples');
  for (const example of EXAMPLES) {
    const button = element('button', 'rv-concierge-example', example);
    button.type = 'button';
    button.addEventListener('click', () => ask(example));
    examples.append(button);
  }
  log.append(examples);

  const form = element('form', 'rv-concierge-form');
  const label = element('label', 'rv-concierge-label', 'Your question');
  label.htmlFor = 'rv-concierge-question';
  const input = element('input', 'rv-concierge-input');
  input.id = 'rv-concierge-question';
  input.type = 'text';
  input.maxLength = 300;
  input.autocomplete = 'off';
  const submit = element('button', 'rv-concierge-submit', 'Ask');
  submit.type = 'submit';
  form.append(label, input, submit);
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    ask(input.value);
    input.value = '';
    input.focus();
  });

  const questions = [];
  const routes = new Set();

  function contactLink() {
    const link = element('a', 'rv-concierge-send', 'Send my questions to the team');
    link.href = '/contact.html#contact_form';
    link.addEventListener('click', () => {
      try {
        window.sessionStorage.setItem(
          HANDOFF_KEY,
          JSON.stringify({ questions: questions.slice(-MAX_HANDOFF_QUESTIONS), routes: [...routes] })
        );
      } catch {
        // Storage is off: the contact form opens empty and still works.
      }
    });
    return link;
  }

  let index = null;
  function getIndex() {
    // A failed download is retried on the next question.
    index ??= loadIndex().catch((error) => {
      index = null;
      throw error;
    });
    return index;
  }

  async function ask(value) {
    const question = normalizeQuestion(value);
    if (!question) return;
    questions.push(question);
    examples.remove();
    log.querySelectorAll('.rv-concierge-send').forEach((link) => link.remove());

    const turn = element('div', 'rv-concierge-turn');
    turn.append(element('p', 'rv-concierge-question', question));
    const reply = element('div', 'rv-concierge-reply');
    turn.append(reply);
    log.append(turn);

    try {
      const passages = answer(await getIndex(), question);
      if (passages.length === 0) {
        reply.append(element('p', '', 'I could not find that on this website. Our team can answer you directly.'));
      }
      for (const passage of passages) {
        routes.add(passage.route);
        const quote = element('blockquote', '', passage.text);
        quote.cite = passage.route;
        const source = element('a', 'rv-concierge-source', passage.title || passage.route);
        source.href = passage.route;
        reply.append(quote, source);
      }
      if (passages.length > 0 && hasProcurementIntent(question)) {
        reply.append(element('p', '', 'Planning a requirement or a teaming arrangement? Our team can follow up.'));
      }
    } catch {
      reply.append(element('p', '', 'The site content could not be loaded. Try again, or send us your question.'));
    }
    if (turn === log.lastElementChild) turn.append(contactLink());
    turn.scrollIntoView({ block: 'start' });
  }

  dialog.append(head, notice, log, form);
  root.append(dialog);
  getIndex().catch(() => {}); // Warm the index; ask() reports a failure.
  input.autofocus = true;
  return dialog;
}
