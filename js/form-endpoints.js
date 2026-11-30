/**
 * Ravonics form endpoints (deploy-time generated; NOT in source control).
 *
 * Injected by scripts/inject-endpoints.sh at publish time. These are the
 * lead-capture proxy paths; Logic App credentials never reach the browser.
 * careers is intentionally absent (no backend) so that form stays on its
 * mailto fallback.
 *
 * Each endpoint is a getter: the forms read it at submit time, so it carries
 * the session's campaign attribution (stored by js/site-header.js, ADR 0002
 * section 3) as query parameters. The proxy accepts only the allowlisted keys.
 */
(function () {
  'use strict';
  var base = {
    contact: "https://ravonicsapi-adcah9bdahb4hca0.z02.azurefd.net/api/lead/contact",
    booking: "https://ravonicsapi-adcah9bdahb4hca0.z02.azurefd.net/api/lead/booking",
    capability_update: "https://ravonicsapi-adcah9bdahb4hca0.z02.azurefd.net/api/lead/capability_update"
  };
  var KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'landing_path', 'referrer_host'];

  function attributionQuery() {
    try {
      var stored = JSON.parse(window.sessionStorage.getItem('ravonics.attribution.v1') || '{}');
      var params = new URLSearchParams();
      KEYS.forEach(function (key) {
        if (typeof stored[key] === 'string' && stored[key]) params.set(key, stored[key].slice(0, 100));
      });
      var query = params.toString();
      return query ? '?' + query : '';
    } catch (err) {
      return '';
    }
  }

  var endpoints = {};
  Object.keys(base).forEach(function (form) {
    Object.defineProperty(endpoints, form, {
      enumerable: true,
      get: function () {
        return base[form] + attributionQuery();
      }
    });
  });
  window.RAVONICS_FORM_ENDPOINTS = endpoints;
}());
