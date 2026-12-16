/*
 * Site concierge launcher (ADR 0003, Ravonics/Ravonics-Website#12).
 * Waits for the page to finish loading, then adds one fixed button. The panel,
 * the search code and the corpus are fetched only when a visitor opens it.
 */
(function () {
  'use strict';

  function addLauncher() {
    if (document.querySelector('[data-rv-concierge]')) return;

    var root = document.createElement('aside');
    root.className = 'rv-concierge';
    root.setAttribute('data-rv-concierge', '');
    root.setAttribute('aria-label', 'Site concierge');

    var button = document.createElement('button');
    button.type = 'button';
    button.className = 'rv-concierge-launcher';
    button.textContent = 'Ask a question';
    button.setAttribute('aria-haspopup', 'dialog');
    root.appendChild(button);

    var panel = null;
    button.addEventListener('click', function () {
      panel = panel || import('/js/concierge-panel.js').then(function (module) {
        return module.createPanel(root);
      });
      panel.then(function (dialog) {
        if (!dialog.open) dialog.showModal();
      }).catch(function () {
        // The panel could not be fetched: the contact page is the same next step.
        window.location.assign('/contact.html');
      });
    });

    document.body.appendChild(root);
  }

  function start() {
    var styles = document.createElement('link');
    styles.rel = 'stylesheet';
    styles.href = '/css/concierge.css';
    // Unstyled, the button would join the page flow, so it waits for its styles.
    styles.addEventListener('load', addLauncher);
    document.head.appendChild(styles);
  }

  function whenIdle() {
    if ('requestIdleCallback' in window) window.requestIdleCallback(start, { timeout: 2000 });
    else window.setTimeout(start, 200);
  }

  if (document.readyState === 'complete') whenIdle();
  else window.addEventListener('load', whenIdle, { once: true });
}());
