# ADR 0002: Lead-capture proxy: keep the Azure Function, deliver it by GitOps

- Status: Accepted (records the running design and decides the remaining gaps)
- Issue: Ravonics/Ravonics-Website#9
- Related: ADR 0001 (the concierge adds a route to this app)

## Context

The site's three lead forms (`/contact.html`, `/booking.html`, `/company/doing-business.html`)
feed D365 through Azure Logic Apps. Those Logic Apps are triggered by SAS-signed callback URLs. Once a URL is
in the browser, anyone can replay it and spam D365.

What is in production now (checked 2026-11-22):

- `proxy/`, an Azure Functions app (Node 24, Flex Consumption, `ravonics-lead-proxy`), sits behind the
  Azure Front Door endpoint `ravonicsapi-adcah9bdahb4hca0.z02.azurefd.net`. Its
  `GET /api/health` reports `turnstile_required: true`, the three forms configured, and
  release `2026.08.22` at source commit `3390156`.
- The site build (`scripts/build-site.mjs` → `scripts/inject-endpoints.sh`) writes
  `js/form-endpoints.js` with proxy paths only; direct SAS injection is disabled and fails the
  build. No SAS URL is in the repository or the published site.
- The proxy enforces a body cap, a honeypot, a spam heuristic, a per-IP sliding-window rate
  limit (429 with `Retry-After`), server-side Cloudflare Turnstile (fails closed) and a CORS
  allowlist. It strips the anti-abuse fields before forwarding and adds `proxy_form`, `proxy_source`,
  `proxy_received_utc` and `proxy_client_ip`.
- The Logic App URLs and the Turnstile secret are Function App settings resolved as Key Vault
  references (the vault, identity and diagnostics come from the Ravonics-Infrastructure repository).

Against the issue's definition of done, the gaps are:

1. **Delivery is by hand.** `proxy/README.md` documents `az functionapp create`, `appsettings
   set` and `config-zip` run from a workstation. No pipeline deploys the proxy, so the code
   running in production is whatever was last zipped. Our rule is GitOps only.
2. **The rate limit is per instance.** The sliding window is an in-memory `Map`. Flex
   Consumption scales out and recycles instances, so the real limit is "5 per minute per IP per
   warm instance". That is a speed bump, not a limit.
3. **No campaign attribution.** The forms send no UTM, referrer or landing page. D365 learns
   only which form was used.
4. **No alerting.** The proxy logs structured events (`lead.completed` with `outcome`), but
   nothing alerts on a spike of 429s or failed captchas, or on any `upstream_failed`, which
   is a lost-lead risk.
5. **The infrastructure repo lives only on GitHub** (`Ravonics/Ravonics-Infrastructure`). GitLab is our
   source of truth, and GitLab CI cannot deploy from a repository it does not hold.

## Decision

### Keep the runtime

Azure Functions in the tenant that holds the Logic Apps, D365 and Key Vault, behind Front
Door, with Cloudflare Turnstile. The README's reasoning stands. A Cloudflare Worker would add a
second runtime and secret store and fix none of the gaps.

### 1. Deliver the proxy from GitLab CI

- Import `Ravonics/Ravonics-Infrastructure` into GitLab (history kept; GitHub becomes the mirror).
  It declares the Function App, plan, app settings (the non-secret values, plus Key Vault
  references for the secrets), the site-level CORS, the Front Door route and WAF policy, Application
  Insights and the alert rules (below). Its pipeline applies the declarations on merge
  (`what-if` on the MR, deploy on main).
- Add a `proxy:deploy` job to this repository's `.gitlab-ci.yml`. It runs on `main` when
  `proxy/**` changes: `npm ci --omit=dev` on Node 24, zip, and a
  `config-zip` deploy. It sets `SERVICE_COMMIT=$CI_COMMIT_SHA` and `SERVICE_VERSION`, then runs
  `npm run proxy:smoke` with `RAVONICS_EXPECTED_PROXY_COMMIT=$CI_COMMIT_SHA`. The job fails
  unless the health endpoint reports the commit it just shipped.
- **Azure sign-in uses workload identity federation**: a GitLab CI ID token
  (`id_tokens`, audience `api://AzureADTokenExchange`) is exchanged with an Entra
  federated credential scoped to this project's `main` branch. No client secret is stored in CI.
  The deploying identity has Website Contributor on the Function App only.
- After that, the hand-deploy section of `proxy/README.md` becomes the bootstrap reference only.

### 2. Make the rate limit authoritative at the edge

Add a Front Door WAF **custom rate-limit rule** on `/api/lead/*`: per client IP, 10
requests in 5 minutes, then block with 429. Front Door applies it across all instances. The
in-function limiter stays as a second layer and keeps its configurable settings. The edge
threshold is a declared value in the infrastructure repository, tuned from the alert data.

### 3. Attribution without touching the template HTML

- A small attribution snippet joins the sitewide header injection (`src/lib/site-header-markup.ts`,
  already injected into every page at build time). On the first page view of a session it stores
  the allowlisted `utm_source`, `utm_medium`, `utm_campaign`, `utm_term` and `utm_content`, the landing
  path and the referrer host in `sessionStorage`.
- `js/form-endpoints.js` (generated by `inject-endpoints.sh`) appends those values to each
  endpoint URL as query parameters. The forms already read `window.RAVONICS_FORM_ENDPOINTS` at submit
  time, so the page scripts do not change.
- The proxy accepts only those keys (each at most 100 characters, plain text) and forwards them as
  `lead_source` (form name, plus `concierge` from ADR 0001), `utm_*`, `landing_path` and `referrer_host`.
- The D365 side maps `lead_source` and the campaign fields in the Logic App definition. That
  definition is declared in the infrastructure repository, not edited in the portal.

### 4. Alerting

Application Insights receives the existing structured events. Alert rules, declared as
code: any `outcome=upstream_failed` (a lead at risk, so it notifies immediately); 429 or
`captcha_failed` above a baseline over 15 minutes; health check failure from Front Door
probes. Notifications go to the Ravonics operations action group.

### Secrets

The secrets are unchanged and stay where they are: the Key Vault secrets behind
`LOGICAPP_URL_CONSULTATION`, `LOGICAPP_URL_CAPABILITY` and `TURNSTILE_SECRET`. Values never enter git, CI variables
or logs. Rotating a Logic App callback URL means regenerating the trigger key and updating the Key Vault
secret; the app picks it up on its next reference refresh.

## Consequences

- Production proxy code always equals a `main` commit, proven by the smoke check.
- Spam protection holds under scale-out.
- D365 gains campaign attribution with no change to the copy-only template pages.
- ADR 0001's `/api/concierge` route ships through the same job.

## What needs a person

1. **Import `Ravonics/Ravonics-Infrastructure` into GitLab.** It is private on GitHub,
   and the import needs a GitHub credential with read access to it (the Commander or the repository
   owner).
2. **One-time Entra bootstrap.** Create the deploy app registration, its federated credential
   for `Ravonics/Ravonics-Website` `main`, and the role assignment. This needs an Azure account
   allowed to create app registrations in the tenant. It should be an idempotent script in the
   infrastructure repository, run once by that person.

Until both exist, the proxy stays as deployed (it works and protects the SAS URLs), and
the code items above (`proxy:deploy`, attribution, edge rule) wait on them.

## Alternatives considered

- **Cloudflare Worker:** rejected (second runtime and secret store; see above).
- **Shared rate-limit state in Table Storage or Redis:** correct, but adds a stateful
  dependency and latency to every submit. The Front Door WAF rule gives a global limit with no
  new component.
- **Client secret in a CI variable for Azure sign-in:** rejected. It is a long-lived credential to
  rotate and to leak; federation removes it.
- **Edit the form pages to send UTM fields:** violates the copy-only rule; the endpoint-URL
  approach needs no page change.
