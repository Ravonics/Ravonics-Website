const isCurrent = (route: string, prefix: string): boolean =>
  route === prefix || (prefix !== '/' && route.startsWith(prefix.replace(/\.html$/, '')));

const activeClass = (route: string, prefix: string): string =>
  isCurrent(route, prefix) ? ' is-current' : '';

/**
 * The header is also injected into the preserved legacy HTML documents. Keep
 * its markup in one place so Astro-rendered publication routes and legacy
 * product routes cannot drift apart visually or behaviorally.
 */
export function createSiteHeaderMarkup(route = '/'): string {
  return `<header class="rv-site-header" data-site-header>
  <div class="rv-header-shell">
    <a class="rv-brand" href="/" aria-label="Ravonics home">
      <img src="/images/logo/logo-white.svg" alt="Ravonics" width="1829" height="296">
    </a>

    <button class="rv-menu-toggle" type="button" aria-controls="rv-primary-navigation" aria-expanded="false" aria-label="Open navigation">
      <span class="rv-menu-toggle-icon" aria-hidden="true"><span></span><span></span><span></span></span>
      <span class="rv-menu-toggle-label">Menu</span>
    </button>

    <nav id="rv-primary-navigation" class="rv-primary-navigation" aria-label="Primary navigation">
      <ul class="rv-primary-list">
        <li class="rv-nav-item">
          <details class="rv-mega" data-mega-menu="mission">
            <summary class="rv-nav-link rv-nav-link--trigger${activeClass(route, '/capabilities/')}" aria-controls="rv-mega-mission" aria-expanded="false">
              Capabilities <span class="rv-chevron" aria-hidden="true"></span>
            </summary>
            <div id="rv-mega-mission" class="rv-mega-panel" role="region" aria-label="Capabilities mega menu">
              <div class="rv-mega-panel-inner">
                <div class="rv-mega-intro">
                  <a class="rv-mega-feature" href="/sitemap/">View the full capability map <span aria-hidden="true">↗</span></a>
                </div>
                <div class="rv-mega-groups">
                  <section class="rv-mega-group" aria-labelledby="rv-cap-intelligence">
                    <h3 id="rv-cap-intelligence">Intelligence &amp; autonomy</h3>
                    <ul>
                      <li><a class="rv-mega-link rv-mega-link--featured" href="/capabilities/ai.html"><span>Advanced Artificial Intelligence</span></a></li>
                      <li><a class="rv-mega-link" href="/capabilities/autonomous-systems.html"><span>Autonomous Systems</span></a></li>
                      <li><a class="rv-mega-link" href="/capabilities/robotics.html"><span>Autonomy Software</span></a></li>
                      <li><a class="rv-mega-link" href="/capabilities/computer-vision.html"><span>Computer Vision &amp; Sensor Fusion</span></a></li>
                      <li><a class="rv-mega-link" href="/capabilities/intelligence.html"><span>Intelligence &amp; Decision Systems</span></a></li>
                    </ul>
                  </section>
                  <section class="rv-mega-group" aria-labelledby="rv-cap-secure">
                    <h3 id="rv-cap-secure">Secure compute &amp; comms</h3>
                    <ul>
                      <li><a class="rv-mega-link" href="/capabilities/tactical-comms.html"><span>Tactical Communications</span></a></li>
                      <li><a class="rv-mega-link" href="/capabilities/quantum.html"><span>Quantum Technologies</span></a></li>
                      <li><a class="rv-mega-link" href="/capabilities/cryptography.html"><span>Advanced Cryptography &amp; Blockchain</span></a></li>
                      <li><a class="rv-mega-link" href="/capabilities/computing.html"><span>High-Performance Computing</span></a></li>
                    </ul>
                  </section>
                  <section class="rv-mega-group" aria-labelledby="rv-cap-delivery">
                    <h3 id="rv-cap-delivery">Integration &amp; delivery</h3>
                    <ul>
                      <li><a class="rv-mega-link" href="/capabilities/integration.html"><span>Systems Engineering &amp; Integration</span></a></li>
                      <li><a class="rv-mega-link" href="/solutions/jadc2.html"><span>JADC2-compatible architecture</span></a></li>
                      <li><a class="rv-mega-link" href="/booking.html"><span>Submit an RFP / RFI</span></a></li>
                    </ul>
                  </section>
                </div>
              </div>
            </div>
          </details>
        </li>
        <li class="rv-nav-item"><a class="rv-nav-link${activeClass(route, '/solutions/')}" href="/solutions/ai-platforms.html">Solutions</a></li>
        <li class="rv-nav-item"><a class="rv-nav-link${activeClass(route, '/industries/')}" href="/industries/defense.html">Industries</a></li>
        <li class="rv-nav-item"><a class="rv-nav-link${activeClass(route, '/company/')}" href="/company/about.html">Company</a></li>
        <li class="rv-nav-item">
          <details class="rv-mega" data-mega-menu="publication">
            <summary class="rv-nav-link rv-nav-link--trigger${activeClass(route, '/insights')}" aria-controls="rv-mega-publication" aria-expanded="false">
              Insights <span class="rv-chevron" aria-hidden="true"></span>
            </summary>
            <div id="rv-mega-publication" class="rv-mega-panel" role="region" aria-label="Insights mega menu">
              <div class="rv-mega-panel-inner">
                <div class="rv-mega-groups">
                  <section class="rv-mega-group" aria-labelledby="rv-insights-library">
                    <h3 id="rv-insights-library">Library</h3>
                    <ul>
                      <li><a class="rv-mega-link rv-mega-link--featured" href="/insights.html"><span>Publication index</span></a></li>
                      <li><a class="rv-mega-link" href="/topics.html"><span>Topic map</span></a></li>
                      <li><a class="rv-mega-link" href="/reports.html"><span>Research reports</span></a></li>
                      <li><a class="rv-mega-link" href="/briefs/access.html"><span>Brief access</span></a></li>
                      <li><a class="rv-mega-link" href="/sitemap/"><span>Visual sitemap</span></a></li>
                    </ul>
                  </section>
                  <section class="rv-mega-group" aria-labelledby="rv-insights-desks">
                    <h3 id="rv-insights-desks">Desk hubs</h3>
                    <ul>
                      <li><a class="rv-mega-link" href="/topics/foundations.html"><span>Definitions &amp; history</span></a></li>
                      <li><a class="rv-mega-link" href="/topics/systems.html"><span>Infrastructure &amp; flows</span></a></li>
                      <li><a class="rv-mega-link" href="/topics/science-and-technology.html"><span>Mechanisms &amp; evaluation</span></a></li>
                      <li><a class="rv-mega-link" href="/topics/policy-ethics-and-governance.html"><span>Policy, ethics &amp; accountability</span></a></li>
                      <li><a class="rv-mega-link" href="/topics/futures-and-field-notes.html"><span>Signals &amp; field notes</span></a></li>
                    </ul>
                  </section>
                  <section class="rv-mega-group" aria-labelledby="rv-insights-featured">
                    <h3 id="rv-insights-featured">Flagship field notes</h3>
                    <ul>
                      <li><a class="rv-mega-link" href="/insights/flagships/mission-technology-atlas.html"><span>The Mission Technology Atlas</span></a></li>
                      <li><a class="rv-mega-link" href="/insights/flagships/annotated-mission-system.html"><span>The Annotated Mission System</span></a></li>
                      <li><a class="rv-mega-link" href="/insights/flagships/lab-signal-to-field-confidence.html"><span>From Lab Signal to Field Confidence</span></a></li>
                      <li><a class="rv-mega-link" href="/insights/flagships/mission-readiness-toolkit.html"><span>The Mission Readiness Toolkit</span></a></li>
                    </ul>
                  </section>
                </div>
                <div class="rv-mega-bottom" aria-label="Publication trust links"><a href="/authors.html">Authors &amp; reviewers</a><a href="/methodology.html">Methodology</a><a href="/insights/blog.html">Technical publications</a></div>
              </div>
            </div>
          </details>
        </li>
        <li class="rv-nav-item"><a class="rv-nav-link${activeClass(route, '/contact.html')}" href="/contact.html">Contact</a></li>
      </ul>
      <div class="rv-mobile-actions"><a href="/booking.html">Submit an RFP / RFI</a></div>
    </nav>

    <a class="rv-header-cta" href="/booking.html">Submit RFP / RFI</a>
  </div>
</header>`;
}
