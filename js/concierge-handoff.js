/*
 * Contact page side of the site concierge (ADR 0003). When a visitor chose to send
 * their questions, they are placed in the message field, where the visitor can edit
 * them. The existing form then submits to the lead proxy as usual.
 */
(function () {
  'use strict';

  var HANDOFF_KEY = 'ravonics.concierge.v1';

  function strings(value, limit) {
    return Array.isArray(value)
      ? value.filter(function (item) { return typeof item === 'string' && item; }).slice(0, limit)
      : [];
  }

  try {
    var message = document.getElementById('message');
    var stored = window.sessionStorage.getItem(HANDOFF_KEY);
    if (!stored || !message) return;
    window.sessionStorage.removeItem(HANDOFF_KEY);

    var handoff = JSON.parse(stored) || {};
    var questions = strings(handoff.questions, 10);
    if (!questions.length || message.value.trim()) return;
    var lines = ['Questions asked in the site concierge:'].concat(
      questions.map(function (question) { return '- ' + question; })
    );
    var routes = strings(handoff.routes, 10);
    if (routes.length) lines.push('', 'Pages quoted: ' + routes.join(', '));
    message.value = lines.join('\n') + '\n\n';
  } catch (err) {
    // Storage disabled or damaged: the form stays empty and works as before.
  }
}());
