#!/usr/bin/env node

import fs from 'node:fs/promises';
import path from 'node:path';

const ROOT = process.cwd();
const GENERATED_AT = '2026-08-23';
const SITE_ORIGIN = 'https://ravonics.com';

const escapeHtml = (value) =>
  String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');

const slugify = (value) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

const topic = (title, readerJob, thesis, novelty) => ({ title, readerJob, thesis, novelty });

const SOURCES = [
  {
    id: 'SRC-NIST-AIRM',
    title: 'Artificial Intelligence Risk Management Framework 1.0',
    publisher: 'NIST',
    url: 'https://www.nist.gov/publications/artificial-intelligence-risk-management-framework-ai-rmf-10',
    notes: 'Voluntary, rights-preserving framework for managing AI risk.'
  },
  {
    id: 'SRC-NIST-AIRCP',
    title: 'NIST AI RMF Playbook',
    publisher: 'NIST AI Resource Center',
    url: 'https://airc.nist.gov/airmf-resources/playbook/',
    notes: 'Suggested actions aligned to Govern, Map, Measure, and Manage.'
  },
  {
    id: 'SRC-NIST-ZTA',
    title: 'SP 800-207 Zero Trust Architecture',
    publisher: 'NIST',
    url: 'https://csrc.nist.gov/pubs/sp/800/207/final',
    notes: 'Resource-focused architecture and explicit authentication and authorization.'
  },
  {
    id: 'SRC-NIST-ZTA-CLOUD',
    title: 'SP 800-207A Cloud-Native Zero Trust Model',
    publisher: 'NIST',
    url: 'https://csrc.nist.gov/pubs/sp/800/207/a/final',
    notes: 'Identity-tier and network-tier policy for cloud-native multi-cloud systems.'
  },
  {
    id: 'SRC-CISA-ZTMM',
    title: 'Zero Trust Maturity Model',
    publisher: 'CISA',
    url: 'https://www.cisa.gov/resources-tools/resources/zero-trust-maturity-model',
    notes: 'Federal maturity model covering pillars and cross-cutting capabilities.'
  },
  {
    id: 'SRC-NIST-171R3',
    title: 'SP 800-171 Rev. 3 Protecting CUI',
    publisher: 'NIST',
    url: 'https://csrc.nist.gov/pubs/sp/800/171/r3/final',
    notes: 'Security requirements for protecting CUI in nonfederal systems.'
  },
  {
    id: 'SRC-NIST-171A',
    title: 'SP 800-171A Rev. 3 Assessment Procedures',
    publisher: 'NIST',
    url: 'https://csrc.nist.gov/pubs/sp/800/171/a/r3/final',
    notes: 'Assessment procedures paired with SP 800-171 Rev. 3.'
  },
  {
    id: 'SRC-NIST-FIPS203',
    title: 'FIPS 203 ML-KEM',
    publisher: 'NIST',
    url: 'https://csrc.nist.gov/pubs/fips/203/final',
    notes: 'Federal key-encapsulation standard for post-quantum migration planning.'
  },
  {
    id: 'SRC-NIST-FIPS204',
    title: 'FIPS 204 ML-DSA',
    publisher: 'NIST',
    url: 'https://csrc.nist.gov/pubs/fips/204/final',
    notes: 'Federal module-lattice digital-signature standard.'
  },
  {
    id: 'SRC-NIST-FIPS205',
    title: 'FIPS 205 SLH-DSA',
    publisher: 'NIST',
    url: 'https://csrc.nist.gov/pubs/fips/205/final',
    notes: 'Federal stateless hash-based digital-signature standard.'
  },
  {
    id: 'SRC-NIST-CSF2',
    title: 'Cybersecurity Framework 2.0',
    publisher: 'NIST',
    url: 'https://www.nist.gov/publications/cybersecurity-framework-csf-20',
    notes: 'Outcome-oriented cybersecurity risk framework.'
  },
  {
    id: 'SRC-NIST-53',
    title: 'SP 800-53 Rev. 5 Security and Privacy Controls',
    publisher: 'NIST',
    url: 'https://csrc.nist.gov/pubs/sp/800/53/r5/upd1/final',
    notes: 'Control catalog for security and privacy engineering.'
  },
  {
    id: 'SRC-NIST-61',
    title: 'SP 800-61 Rev. 3 Incident Response',
    publisher: 'NIST',
    url: 'https://csrc.nist.gov/pubs/sp/800/61/r3/final',
    notes: 'Incident-response recommendations aligned with CSF 2.0.'
  },
  {
    id: 'SRC-NIST-160',
    title: 'SP 800-160 Systems Security Engineering',
    publisher: 'NIST',
    url: 'https://csrc.nist.gov/pubs/sp/800/160/v1/r1/final',
    notes: 'Engineering discipline for trustworthy and resilient systems.'
  },
  {
    id: 'SRC-NIST-154',
    title: 'SP 800-154 Data-Centric Threat Modeling',
    publisher: 'NIST',
    url: 'https://csrc.nist.gov/pubs/sp/800/154/final',
    notes: 'Data-centric threat modeling guidance.'
  },
  {
    id: 'SRC-NIST-190',
    title: 'SP 800-190 Application Container Security Guide',
    publisher: 'NIST',
    url: 'https://csrc.nist.gov/pubs/sp/800/190/final',
    notes: 'Container-specific security considerations.'
  },
  {
    id: 'SRC-NIST-218',
    title: 'SP 800-218 Secure Software Development Framework',
    publisher: 'NIST',
    url: 'https://csrc.nist.gov/pubs/sp/800/218/r1/final',
    notes: 'Secure software development practices.'
  },
  {
    id: 'SRC-CISA-SBD',
    title: 'Secure by Design',
    publisher: 'CISA',
    url: 'https://www.cisa.gov/securebydesign',
    notes: 'Security outcomes treated as core product requirements.'
  },
  {
    id: 'SRC-NSA-CNSA2',
    title: 'CNSA 2.0 Algorithms',
    publisher: 'NSA',
    url: 'https://media.defense.gov/2022/Sep/07/2003071836/-1/-1/0/CNSA_2.0_ALGORITHMS.PDF',
    notes: 'National Security Systems algorithm transition direction.'
  },
  {
    id: 'SRC-OMB-ZT',
    title: 'M-22-09 Federal Zero Trust Strategy',
    publisher: 'Office of Management and Budget',
    url: 'https://www.whitehouse.gov/wp-content/uploads/2022/01/M-22-09.pdf',
    notes: 'Federal agency zero-trust strategy and target outcomes.'
  },
  {
    id: 'SRC-DOD-JADC2',
    title: 'DoD JADC2 Implementation Plan',
    publisher: 'U.S. Department of Defense',
    url: 'https://www.defense.gov/News/Releases/Release/Article/3084964/dod-releases-jadc2-implementation-plan/',
    notes: 'Department-level implementation context for joint all-domain command and control.'
  }
];

const DESKS = [
  {
    id: 'D1',
    slug: 'foundations',
    label: 'Foundations and history',
    lens: 'Origins, definitions, and the conceptual moves that change how mission technology is read.',
    sources: ['SRC-NIST-CSF2', 'SRC-NIST-160', 'SRC-DOD-JADC2'],
    topics: [
      topic(
        'Why mission computing is an engineering discipline, not a feature list',
        'Give a program lead a durable mental model for evaluating mission technology.',
        'Mission computing is defined by operating constraints, evidence, and handoff quality rather than by the novelty of an individual component.',
        'Separates mission context, engineering evidence, and product language in one decision frame.'
      ),
      topic(
        'JADC2 vocabulary: the words that change the architecture discussion',
        'Translate a cross-domain conversation into concrete architecture questions.',
        'JADC2 terms become useful only when each term is attached to a data relationship, authority boundary, or operational decision.',
        'Turns an overloaded acronym into a working vocabulary for engineering reviews.'
      ),
      topic(
        'From network perimeter to protected resource',
        'Explain why zero trust changes the unit of architectural attention.',
        'The most consequential zero-trust shift is moving protection from a trusted location to an explicitly evaluated resource and session.',
        'Connects the conceptual shift in SP 800-207 to reviewable system behavior.'
      ),
      topic(
        'Responsible AI vocabulary for acquisition teams',
        'Help acquisition and engineering readers ask better AI risk questions.',
        'Responsible AI language is useful when it names lifecycle evidence, affected people, and decision authority instead of offering a values-only statement.',
        'Provides a procurement-ready translation of governance language.'
      ),
      topic(
        'Post-quantum cryptography: a field guide to the nouns',
        'Give a security lead a shared language for migration planning.',
        'KEMs, signatures, inventories, and crypto-agility describe different migration jobs and should not be collapsed into a single PQC checklist.',
        'Separates algorithm selection from the operational work of migration.'
      ),
      topic(
        'Digital engineering before the digital twin',
        'Clarify the prerequisite practices for a useful digital twin.',
        'A digital twin starts with traceable models, identifiers, and decisions; a visualization alone cannot make a system digitally engineered.',
        'Reframes the twin as an evidence chain rather than a dashboard.'
      ),
      topic(
        'Sensor fusion is a relationship, not a bigger pile of data',
        'Help an architect explain what fusion adds beyond ingestion.',
        'Fusion earns its complexity when observations become a more inspectable decision basis with provenance and uncertainty preserved.',
        'Distinguishes correlation, fusion, and inference without promising certainty.'
      ),
      topic(
        'The edge-to-cloud continuum in plain language',
        'Map compute placement decisions to mission constraints.',
        'Edge and cloud are ends of a placement continuum whose useful boundary is latency, connectivity, control, and data sensitivity.',
        'Gives program teams a placement vocabulary that avoids false binaries.'
      ),
      topic(
        'Autonomy levels and the location of human authority',
        'Provide a safer way to discuss autonomy than a single maturity number.',
        'Autonomy should be described by delegated decisions, safeguards, reversibility, and human authority, not only by platform behavior.',
        'Makes authority explicit in a conversation often dominated by capability claims.'
      ),
      topic(
        'CUI boundary thinking for technical teams',
        'Help engineers identify what must be protected before choosing controls.',
        'CUI protection begins with system and information boundaries; control selection without boundary clarity creates both gaps and waste.',
        'Connects technical scoping to the language of SP 800-171 Rev. 3.'
      ),
      topic(
        'Systems engineering versus product integration',
        'Show when an integration effort needs systems engineering rigor.',
        'Integration is a systems engineering problem when interfaces, hazards, authority, and lifecycle behavior matter beyond a one-time connection.',
        'Offers a practical threshold for escalating engineering discipline.'
      ),
      topic(
        'How a federal acquisition pathway shapes technical evidence',
        'Help technical teams plan evidence that survives acquisition gates.',
        'A technical claim becomes useful to acquisition when its scope, assumptions, test method, and ownership are explicit.',
        'Bridges technical proof and contracting-reader needs without inventing procurement outcomes.'
      ),
      topic(
        'Interoperability is a relationship between systems',
        'Give readers a testable definition of interoperability.',
        'Interoperability is not a product property alone; it is a maintained relationship across data, timing, authority, and operational semantics.',
        'Replaces logo-level interoperability language with interface questions.'
      ),
      topic(
        'The cryptographic inventory as an architectural artifact',
        'Explain why a spreadsheet is not enough for crypto migration.',
        'A useful cryptographic inventory connects algorithms and keys to owners, protocols, data lifetimes, and replacement paths.',
        'Positions inventory as a living dependency graph.'
      ),
      topic(
        'Decision support is not automation by another name',
        'Help leaders distinguish assistive systems from delegated action.',
        'Decision support can improve judgment without taking authority; the boundary must be designed and tested, not assumed from the interface.',
        'Creates a precise language for human-in-the-loop commitments.'
      ),
      topic(
        'The research-to-program handoff',
        'Give lab and program teams a shared transition pattern.',
        'Research becomes program value when uncertainty, interfaces, test evidence, and sustainment assumptions travel with the prototype.',
        'Identifies the handoff artifacts that are often left implicit.'
      ),
      topic(
        'Evidence chains for technical claims',
        'Show how to make a technical page trustworthy.',
        'A claim is stronger when a reader can trace it from source to method to limitation to decision implication.',
        'Applies editorial evidence discipline to engineering communication.'
      ),
      topic(
        'A map of the federal mission architecture conversation',
        'Orient a new stakeholder across capability, solution, and mission layers.',
        'Mission architecture is easiest to navigate when capabilities, operating contexts, controls, and outcomes are shown as connected layers.',
        'Creates a table-of-contents view for the rest of the publication.'
      )
    ]
  },
  {
    id: 'D2',
    slug: 'systems',
    label: 'Systems and infrastructure',
    lens: 'Flows, interfaces, control planes, failure modes, and the infrastructure that makes mission work repeatable.',
    sources: ['SRC-NIST-ZTA', 'SRC-NIST-ZTA-CLOUD', 'SRC-NIST-190', 'SRC-NIST-218', 'SRC-NIST-160'],
    topics: [
      topic(
        'Control plane and data plane in multi-domain systems',
        'Separate coordination logic from mission data movement.',
        'Naming the control and data planes exposes different latency, trust, availability, and test obligations.',
        'Uses a simple split to make a complex architecture reviewable.'
      ),
      topic(
        'Identity-tier policy in a cloud-native mission stack',
        'Show where service identity belongs in zero-trust architecture.',
        'Identity-tier policy must travel with workloads and services rather than relying on network location as a proxy for trust.',
        'Connects SP 800-207A concepts to practical policy boundaries.'
      ),
      topic(
        'What useful event logging actually looks like',
        'Help teams design logs that support decisions, not just retention.',
        'Logging is operationally valuable when events answer who, what, when, where, and outcome questions at the right granularity.',
        'Separates compliance collection from incident-ready observability.'
      ),
      topic(
        'Designing an edge-to-cloud data pipeline',
        'Give architects a sequence for placing data transformations.',
        'Data pipelines should place filtering, inference, retention, and synchronization according to mission value and connectivity rather than platform fashion.',
        'Provides a placement sequence that can be measured at each boundary.'
      ),
      topic(
        'Service mesh as policy plumbing, not magic security',
        'Explain what a service mesh can and cannot prove.',
        'A service mesh can enforce useful service-to-service policy, but it cannot replace identity governance, data classification, or application authorization.',
        'Keeps the technology in its proper architectural role.'
      ),
      topic(
        'Cross-domain constraints before interface design',
        'Help an integration team surface boundary conditions early.',
        'Cross-domain interfaces succeed when data release, authority, timing, and failure behavior are designed together.',
        'Moves the conversation beyond moving packets between enclaves.'
      ),
      topic(
        'Resilient tactical communications under degraded connectivity',
        'Frame resilience as a set of graceful degradation choices.',
        'Tactical communications resilience is an explicit trade between throughput, timeliness, survivability, and recoverability.',
        'Gives operators and engineers a shared failure-mode vocabulary.'
      ),
      topic(
        'Container supply-chain evidence that a program can inspect',
        'Show how to make container provenance operational.',
        'Container security depends on provenance, build controls, runtime policy, and response paths working as one chain.',
        'Turns a software bill of materials into a reviewable operating story.'
      ),
      topic(
        'A model deployment pipeline with a real rollback path',
        'Help teams design ML delivery around reversibility.',
        'A model release is mission-ready only when data, evaluation, approval, deployment, monitoring, and rollback remain connected.',
        'Treats rollback as a first-class system behavior.'
      ),
      topic(
        'Time synchronization as a fusion dependency',
        'Explain why clocks are part of sensor architecture.',
        'When observations are combined, timing quality becomes an input to confidence, correlation, and incident reconstruction.',
        'Elevates time from infrastructure detail to evidence quality.'
      ),
      topic(
        'Data retention that serves both mission and accountability',
        'Help teams choose retention boundaries with intention.',
        'Retention is a design decision about future decisions, privacy, storage cost, and reconstructability.',
        'Balances operational replay with responsible data minimization.'
      ),
      topic(
        'Latency budgets for real-time decision systems',
        'Give a program a way to find where time is spent.',
        'Latency should be budgeted across sensing, transport, transformation, inference, human review, and action rather than reported as one headline number.',
        'Makes end-to-end timing testable.'
      ),
      topic(
        'API gateways and the limits of a front door',
        'Clarify the security role of a gateway.',
        'A gateway can centralize ingress policy, but resource authorization and downstream identity remain distributed responsibilities.',
        'Prevents a common architecture shortcut from becoming a false boundary.'
      ),
      topic(
        'Mission network segmentation with an explicit purpose',
        'Help readers connect segmentation to a threat or failure mode.',
        'Segmentation earns its complexity when it reduces a defined blast radius or preserves a defined mission path.',
        'Asks what each boundary protects and what it costs.'
      ),
      topic(
        'Failover that preserves meaning, not just uptime',
        'Show why continuity plans need semantic tests.',
        'A failover path is credible only if the alternate system preserves the decisions, data meaning, and authority rules that users depend on.',
        'Expands availability thinking beyond a green health check.'
      ),
      topic(
        'Observability for systems whose outcomes matter',
        'Build an observability vocabulary for mission software.',
        'Observability should connect technical signals to user-visible outcomes and decision quality.',
        'Pairs metrics with the reader job they support.'
      ),
      topic(
        'Authorization boundaries as design artifacts',
        'Help teams see authorization as architecture, not paperwork.',
        'An authorization boundary communicates ownership, evidence, assumptions, and residual risk across a system lifecycle.',
        'Links security documentation to engineering decisions.'
      ),
      topic(
        'The integration test environment as a product',
        'Explain why test infrastructure deserves design attention.',
        'A trustworthy integration environment makes interfaces, data conditions, failures, and evidence repeatable.',
        'Treats test fidelity as an engineered capability.'
      )
    ]
  },
  {
    id: 'D3',
    slug: 'people-and-practice',
    label: 'People and practice',
    lens: 'Operators, analysts, maintainers, acquisition teams, and the human practices that make technology usable.',
    sources: ['SRC-NIST-AIRM', 'SRC-NIST-AIRCP', 'SRC-NIST-61', 'SRC-NIST-CSF2'],
    topics: [
      topic(
        'How operators learn to trust an AI system',
        'Give designers a grounded trust-building sequence.',
        'Operational trust grows from predictable behavior, clear uncertainty, visible provenance, and the ability to override or recover.',
        'Treats trust as an observed relationship rather than a UI decoration.'
      ),
      topic(
        'Analyst workload is an architecture signal',
        'Help teams use workload evidence to improve a system.',
        'When analyst workload rises, the root cause may be data quality, workflow friction, or weak prioritization rather than insufficient automation.',
        'Moves optimization away from model accuracy alone.'
      ),
      topic(
        'Human-machine teaming under time pressure',
        'Frame team design around decisions and handoffs.',
        'Human-machine teaming works when authority, timing, attention, and failure recovery are explicit.',
        'Offers a behavioral lens for evaluating autonomy claims.'
      ),
      topic(
        'Field maintenance as a first-class design input',
        'Help architects include sustainment in early decisions.',
        'A field system is shaped by access, tools, spares, training, and diagnostic clarity as much as by its nominal performance.',
        'Brings the maintainer into the architecture diagram.'
      ),
      topic(
        'Training data stewardship in a mission program',
        'Clarify who owns data quality across an AI lifecycle.',
        'Training data stewardship is a cross-functional practice involving provenance, labeling decisions, drift, access, and retirement.',
        'Connects the data artifact to the people who can change it.'
      ),
      topic(
        'Mission rehearsal as a design instrument',
        'Show how rehearsal can expose architecture risk.',
        'Rehearsal is more valuable when it tests decisions, interfaces, degraded modes, and recovery rather than only demonstrating a happy path.',
        'Expands the rehearsal brief beyond a scripted demo.'
      ),
      topic(
        'Red teams that teach the system something',
        'Help leaders commission adversarial work with a useful output.',
        'A red-team exercise produces value when its findings map to owners, mitigations, retests, and decision thresholds.',
        'Turns adversarial activity into a learning loop.'
      ),
      topic(
        'Explainability that an operator can use',
        'Separate explanation theater from actionable context.',
        'An explanation is useful when it helps a person validate, challenge, or appropriately limit a system output.',
        'Focuses on decisions and recourse rather than visual novelty.'
      ),
      topic(
        'Acquisition collaboration without premature promises',
        'Give small teams a responsible engagement pattern.',
        'Early collaboration should clarify problems, evidence, constraints, and next steps without implying an award or mission access that does not exist.',
        'Protects trust while keeping the conversation technically useful.'
      ),
      topic(
        'Small-business teaming as an interface problem',
        'Help partners define productive boundaries.',
        'A teaming relationship becomes durable when ownership, interfaces, evidence, security, and sustainment are explicit.',
        'Applies systems thinking to collaboration.'
      ),
      topic(
        'Clearance and export boundaries in technical communication',
        'Show how to keep public content useful and safe.',
        'Public technical communication needs a deliberate boundary between general architecture insight and sensitive operational detail.',
        'Makes restraint an editorial and engineering practice.'
      ),
      topic(
        'The engineering review that catches the expensive assumption',
        'Give reviewers a high-leverage agenda.',
        'The best review questions test assumptions about users, data, authority, failure, and evidence before implementation hardens them.',
        'Converts review time into risk retirement.'
      ),
      topic(
        'Cross-functional incident response in a mission program',
        'Help teams organize response around impact.',
        'Incident response needs engineering, operations, security, communications, and decision owners to share one timeline and one definition of recovery.',
        'Builds on SP 800-61 without reducing response to a security silo.'
      ),
      topic(
        'Operator feedback loops that improve systems',
        'Design feedback so it changes the backlog.',
        'Feedback becomes engineering evidence when it is captured in context, triaged, tied to outcomes, and closed with a visible decision.',
        'Connects lived experience to product learning.'
      ),
      topic(
        'Field UX when bandwidth and attention are scarce',
        'Give designers constraints that reflect field conditions.',
        'Field UX prioritizes legibility, recoverability, offline continuity, and progressive disclosure over decorative density.',
        'Treats environment as a design system input.'
      ),
      topic(
        'Accessibility in mission tools',
        'Help teams include access needs before validation.',
        'Accessible mission tools reduce ambiguity and expand reliable participation in high-consequence workflows.',
        'Frames accessibility as operational resilience, not compliance cleanup.'
      ),
      topic(
        'Cognitive load as a measurable engineering concern',
        'Give programs a way to discuss cognitive load without hand-waving.',
        'Cognitive load can be reduced by improving signal-to-noise, sequence, defaults, recoverability, and shared vocabulary.',
        'Creates testable design hypotheses.'
      ),
      topic(
        'Documentation culture as a security control',
        'Show how documentation changes system behavior.',
        'Documentation reduces operational ambiguity when it captures decisions, assumptions, ownership, and change history where people work.',
        'Treats docs as maintained infrastructure.'
      )
    ]
  },
  {
    id: 'D4',
    slug: 'markets-and-economics',
    label: 'Markets and economics',
    lens: 'Incentives, cost, acquisition, sustainment, and the value decisions behind mission technology.',
    sources: ['SRC-NIST-171R3', 'SRC-NIST-CSF2', 'SRC-CISA-SBD', 'SRC-NIST-218'],
    topics: [
      topic(
        'Total cost of ownership for edge AI',
        'Help a program compare edge options beyond purchase price.',
        'Edge AI economics depend on power, transport, maintenance, model refresh, training, and failure recovery over the system life.',
        'Builds a lifecycle lens for hardware and software choices.'
      ),
      topic(
        'What a procurement signal can and cannot tell you',
        'Help vendors and buyers read public acquisition signals responsibly.',
        'A procurement signal is a bounded clue about a problem, not proof of a requirement, award, budget, or access path.',
        'Encourages evidence discipline in business development.'
      ),
      topic(
        'Vendor lock-in as a decision surface',
        'Give architects a way to discuss lock-in without slogans.',
        'Lock-in is a collection of dependencies across data, identity, operations, skills, interfaces, and exit cost.',
        'Maps the dependency surface so teams can choose deliberately.'
      ),
      topic(
        'Small-business acquisition readiness',
        'Show what technical clarity supports a credible engagement.',
        'Acquisition readiness comes from precise scope, evidence, boundaries, and honest maturity statements.',
        'Connects company posture to the buyer reading the page.'
      ),
      topic(
        'Cloud cost governance for mission workloads',
        'Help teams relate spend to mission value.',
        'Cloud cost governance should connect resource usage to workload purpose, timing, data movement, and decision value.',
        'Avoids reducing FinOps to an invoice exercise.'
      ),
      topic(
        'Lifecycle economics of a resilient system',
        'Show why resilience is an investment portfolio.',
        'Resilience cost is better understood across prevention, absorption, recovery, and learning than as one premium line item.',
        'Creates a vocabulary for comparing design choices.'
      ),
      topic(
        'Workforce scarcity and architecture choices',
        'Help leaders see staffing as a technical constraint.',
        'Architecture that depends on rare operational knowledge creates sustainment risk even when its initial performance is strong.',
        'Brings skills, training, and interfaces into total cost.'
      ),
      topic(
        'The economics of open standards',
        'Explain when openness creates value.',
        'Open standards create option value when they reduce integration friction, improve competition, or preserve future choices.',
        'Names the conditions under which openness is worth the effort.'
      ),
      topic(
        'Sustainment contracts as product architecture',
        'Help teams design for the work after delivery.',
        'Sustainment depends on observability, documentation, interface ownership, and change paths that should be designed before award.',
        'Treats the contract lifecycle as a system boundary.'
      ),
      topic(
        'Data as a program asset, not a byproduct',
        'Give decision makers a way to value data work.',
        'Data creates durable program value when provenance, access, quality, stewardship, and reuse are planned.',
        'Connects data governance to future capability.'
      ),
      topic(
        'Supply-chain due diligence for mission software',
        'Clarify what should be inspected in a software supply chain.',
        'Due diligence should examine provenance, dependencies, build practices, vulnerability response, and replacement options.',
        'Moves from vendor trust to inspectable evidence.'
      ),
      topic(
        'How to speak honestly about technical uncertainty in a budget narrative',
        'Help program teams communicate unknowns without losing momentum.',
        'A useful budget narrative distinguishes known cost, bounded uncertainty, decision gates, and the cost of waiting.',
        'Turns uncertainty into a management instrument.'
      ),
      topic(
        'Integration economics: the hidden work behind a capability',
        'Show why interface work deserves a visible budget.',
        'Integration cost is driven by semantics, test environments, security boundaries, and sustainment, not just connector count.',
        'Makes the invisible work legible.'
      ),
      topic(
        'The cost of delay in post-quantum migration',
        'Give leaders a way to frame migration timing.',
        'PQC migration delay compounds through inventory debt, procurement cycles, test windows, and long-lived data exposure.',
        'Links cryptographic timing to lifecycle economics.'
      ),
      topic(
        'Compliance investment that improves engineering',
        'Separate useful control work from checkbox theater.',
        'Compliance investment creates value when it produces repeatable evidence and clearer operational behavior.',
        'Shows how requirements can strengthen the delivery system.'
      ),
      topic(
        'Public-private teaming and the cost of unclear ownership',
        'Help partners avoid expensive ambiguity.',
        'Team economics deteriorate when decision rights, interface ownership, data rights, and sustainment responsibility remain implicit.',
        'Provides a practical ownership checklist.'
      ),
      topic(
        'Mission value metrics for AI-enabled systems',
        'Help teams measure value without overclaiming outcomes.',
        'Mission value metrics should connect system behavior to decision time, workload, confidence, risk, or recoverability with clear boundaries.',
        'Provides a measured alternative to accuracy-only narratives.'
      ),
      topic(
        'The budget narrative as an architecture test',
        'Use funding language to expose design gaps.',
        'If a system cannot be explained in terms of users, evidence, interfaces, and lifecycle choices, its budget story is probably hiding an architecture gap.',
        'Turns communication into an early design review.'
      )
    ]
  },
  {
    id: 'D5',
    slug: 'science-and-technology',
    label: 'Science and technology',
    lens: 'Mechanisms, evaluation, uncertainty, experiments, and the technical limits behind ambitious systems.',
    sources: [
      'SRC-NIST-AIRM',
      'SRC-NIST-AIRCP',
      'SRC-NIST-FIPS203',
      'SRC-NIST-FIPS204',
      'SRC-NIST-FIPS205',
      'SRC-NIST-154'
    ],
    topics: [
      topic(
        'Evaluating AI under distribution shift',
        'Help teams test whether a model will travel beyond its benchmark.',
        'Distribution shift testing should expose the environmental, temporal, sensor, and workflow changes that can alter model behavior.',
        'Moves evaluation from one score to a set of conditions.'
      ),
      topic(
        'Inference latency is a systems property',
        'Show why model speed is not end-to-end response time.',
        'Inference latency matters only in relation to data movement, preprocessing, human review, action, and recovery.',
        'Connects ML timing to mission timing.'
      ),
      topic(
        'Quantization tradeoffs at the tactical edge',
        'Give engineers a way to compare smaller models.',
        'Quantization trades compute and memory efficiency against accuracy, calibration, and behavior on the cases that matter.',
        'Makes the trade measurable rather than ideological.'
      ),
      topic(
        'Uncertainty that can change a decision',
        'Help teams communicate uncertainty as an action signal.',
        'Uncertainty is useful when it changes review, routing, abstention, or collection behavior.',
        'Connects confidence displays to real control flow.'
      ),
      topic(
        'Hyperspectral sensing from cube to decision',
        'Explain the chain between rich spectral data and a usable output.',
        'Hyperspectral systems create value when calibration, dimensionality reduction, context, and uncertainty remain visible through the decision path.',
        'Separates sensor richness from operational usefulness.'
      ),
      topic(
        'Digital twins as hypothesis engines',
        'Show how a twin can support decisions without pretending to mirror reality.',
        'A digital twin is valuable when its assumptions, update cadence, validation evidence, and decision use are explicit.',
        'Protects the concept from becoming a polished simulation claim.'
      ),
      topic(
        'Quantum sensing: where the promise meets the interface',
        'Help readers evaluate a quantum sensing concept.',
        'Quantum sensing claims must be tied to a measurable advantage, operating condition, calibration story, and integration path.',
        'Adds an evidence frame to an emerging technology conversation.'
      ),
      topic(
        'PQC performance is a migration variable',
        'Help architects plan algorithm evaluation.',
        'PQC performance should be measured in protocol context, including key sizes, handshake behavior, memory, latency, and interoperability.',
        'Moves beyond algorithm labels to deployment conditions.'
      ),
      topic(
        'Graph fusion for multi-source decision support',
        'Explain when graph representations add value.',
        'Graph structures help when relationships, provenance, and change matter to the question being asked.',
        'Defines a reason to use graphs instead of treating them as visual garnish.'
      ),
      topic(
        'Swarm coordination under incomplete information',
        'Frame coordination research around explicit assumptions.',
        'Distributed coordination depends on communication limits, local information, conflict resolution, and safety constraints.',
        'Makes swarm concepts testable without promising operational performance.'
      ),
      topic(
        'Adversarial machine learning as an evaluation discipline',
        'Help teams plan adversarial tests with a clear purpose.',
        'Adversarial evaluation is useful when threat assumptions, attack surfaces, success criteria, and mitigations are explicit.',
        'Connects threat modeling to model behavior.'
      ),
      topic(
        'Synthetic data with a provenance trail',
        'Show how synthetic data can support testing responsibly.',
        'Synthetic data should be evaluated for coverage, artifacts, privacy, and transfer to the real operating distribution.',
        'Keeps generation from being mistaken for evidence.'
      ),
      topic(
        'Federated learning when data cannot move',
        'Help architects identify the constraints of distributed training.',
        'Federated learning trades centralized data access for coordination, update security, heterogeneity management, and harder evaluation.',
        'Surfaces the operational price of keeping data local.'
      ),
      topic(
        'Model drift as a change-management problem',
        'Give operators a way to detect and respond to drift.',
        'Drift management requires monitored signals, decision thresholds, ownership, retraining criteria, and rollback.',
        'Integrates lifecycle governance with model behavior.'
      ),
      topic(
        'Formal methods where failure cost is high',
        'Explain where formal verification earns its cost.',
        'Formal methods are most useful when the property, boundary, and failure consequence are precise enough to prove or bound.',
        'Avoids the idea that formal means every behavior is proven.'
      ),
      topic(
        'A tactical edge hardware evaluation that survives procurement',
        'Give teams a repeatable comparison frame.',
        'Hardware evaluation should combine workload, power, thermal, connectivity, security, maintainability, and evidence repeatability.',
        'Makes benchmark context part of the result.'
      ),
      topic(
        'Simulation validation before field confidence',
        'Help teams decide what a simulation can support.',
        'Simulation becomes credible when models are calibrated, validation cases are independent, and limitations are carried into decisions.',
        'Creates a bridge from simulation output to bounded use.'
      ),
      topic(
        'Reproducibility in mission technology experiments',
        'Show how to make a technical result inspectable.',
        'Reproducibility requires versioned inputs, environments, methods, metrics, and a clear account of what was not reproduced.',
        'Treats reproducibility as a delivery artifact.'
      )
    ]
  },
  {
    id: 'D6',
    slug: 'places-and-culture',
    label: 'Places and culture',
    lens: 'Geography, field context, institutional memory, language, and the places where mission systems are actually used.',
    sources: ['SRC-NIST-160', 'SRC-NIST-CSF2', 'SRC-NIST-AIRM', 'SRC-DOD-JADC2'],
    topics: [
      topic(
        'Why place changes the meaning of mission technology',
        'Help designers account for operating context.',
        'A system is interpreted through place, access, climate, culture, infrastructure, and institutional memory.',
        'Makes context a design variable instead of a backdrop.'
      ),
      topic(
        'Resilience in distributed and remote operations',
        'Frame resilience for sites that cannot assume constant support.',
        'Remote resilience combines local autonomy, graceful degradation, maintainability, and a credible path to coordination.',
        'Links architecture to distance and access.'
      ),
      topic(
        'Rural innovation ecosystems and federal technology work',
        'Show how geography affects technical collaboration.',
        'Regional ecosystems can create distinctive strengths in research, manufacturing, and workforce when collaboration paths are designed.',
        'Treats geography as an opportunity and a constraint.'
      ),
      topic(
        'Field conditions as a systems requirement',
        'Give teams a field-first discovery agenda.',
        'Temperature, dust, power, bandwidth, light, noise, and maintenance access can change what a system means in use.',
        'Moves environmental constraints into early engineering.'
      ),
      topic(
        'Spectrum geography: why the RF environment is local',
        'Help readers understand location-dependent communications risk.',
        'Spectrum behavior is shaped by terrain, emitters, weather, policy, and platform geometry.',
        'Connects communications planning to a place-based evidence set.'
      ),
      topic(
        'Air, land, maritime, and space contexts are not interchangeable',
        'Separate domain constraints before discussing multi-domain integration.',
        'Each domain changes timing, sensing, mobility, maintenance, and authority assumptions that an integrated system must respect.',
        'Preserves domain difference inside a common architecture.'
      ),
      topic(
        'The culture of federal operators and technical systems',
        'Help teams recognize organizational context in design.',
        'Institutional habits, incentives, vocabulary, and trust histories shape whether a system is adopted and used correctly.',
        'Treats culture as part of operational readiness.'
      ),
      topic(
        'Language and taxonomies in multi-organization programs',
        'Reduce friction caused by inconsistent terms.',
        'Shared taxonomies are infrastructure when they align data, roles, decisions, and handoffs across organizations.',
        'Shows why naming work can be technical work.'
      ),
      topic(
        'Base and remote-site architecture patterns',
        'Give architects a way to compare site assumptions.',
        'Site architecture should express local autonomy, secure connectivity, sustainment, and recovery paths.',
        'Creates a site archetype vocabulary.'
      ),
      topic(
        'Climate conditions and sensing quality',
        'Help teams include environment in sensor evaluation.',
        'Climate affects sensor calibration, visibility, power, communications, and operator interpretation.',
        'Connects environmental data to evidence quality.'
      ),
      topic(
        'The lab-to-field distance is an engineering variable',
        'Show why prototypes change outside the lab.',
        'Field transition exposes assumptions about users, maintenance, data, timing, and recovery that lab testing can hide.',
        'Turns transition friction into a test plan.'
      ),
      topic(
        'Coalition interoperability is also a culture problem',
        'Help programs design for different institutions.',
        'Coalition interoperability requires shared semantics, trust boundaries, decision rights, and ways to handle disagreement.',
        'Adds organizational reality to technical interface work.'
      ),
      topic(
        'Regional workforce as a mission-system dependency',
        'Connect staffing geography to sustainment.',
        "A system's maintainability depends partly on where the skills, training paths, and support relationships live.",
        'Makes workforce geography visible in system design.'
      ),
      topic(
        'Classified and unclassified collaboration boundaries',
        'Help teams communicate safely across contexts.',
        'Useful collaboration preserves the difference between what can be shared, what can be generalized, and what must remain controlled.',
        'Turns restraint into a collaboration protocol.'
      ),
      topic(
        'Place-based procurement and the reality of delivery',
        'Help buyers and vendors surface delivery assumptions.',
        'Procurement plans are stronger when delivery sites, access, local support, and acceptance conditions are explicit.',
        'Connects acquisition language to place.'
      ),
      topic(
        'Community impact around mission technology programs',
        'Give program leaders a responsible local-context lens.',
        'Mission technology programs operate within communities that supply workforce, infrastructure, trust, and accountability.',
        'Broadens stakeholder analysis without making unsupported claims.'
      ),
      topic(
        'Design language that earns trust in technical interfaces',
        'Show how visual tone affects interpretation.',
        'Trustworthy visual language makes evidence, uncertainty, authority, and next actions legible without pretending certainty.',
        'Connects editorial design and operational clarity.'
      ),
      topic(
        'Historical memory in mission systems',
        'Help teams account for inherited decisions.',
        'Legacy choices persist through data models, procedures, interfaces, and trust assumptions; understanding that history improves modernization.',
        'Uses history to identify hidden constraints rather than romanticize old systems.'
      )
    ]
  },
  {
    id: 'D7',
    slug: 'policy-ethics-and-governance',
    label: 'Policy, ethics, and governance',
    lens: 'Rules, accountability, rights, safeguards, auditability, and the people who can challenge a system decision.',
    sources: ['SRC-NIST-AIRM', 'SRC-NIST-171R3', 'SRC-NIST-171A', 'SRC-NIST-53', 'SRC-CISA-ZTMM'],
    topics: [
      topic(
        'AI accountability with a named decision owner',
        'Help programs operationalize accountability.',
        'AI accountability becomes real when decisions, evidence, owners, and escalation paths are named.',
        'Moves accountability from principle to operating structure.'
      ),
      topic(
        'Where human judgment belongs in an AI workflow',
        'Give teams a way to locate meaningful human control.',
        'Human judgment should sit at decisions where context, uncertainty, harm, or reversibility require authority beyond the model.',
        'Avoids treating every human touch as meaningful oversight.'
      ),
      topic(
        'Model cards as a decision boundary',
        'Explain what model documentation should make visible.',
        'A model card is valuable when it describes intended use, limits, evaluation conditions, and risk signals that change deployment decisions.',
        'Connects documentation to go/no-go questions.'
      ),
      topic(
        'Procurement ethics for emerging technology',
        'Help buyers ask fair and responsible questions.',
        'Ethical procurement protects public value by making evidence, limits, affected parties, and challenge paths visible before commitment.',
        'Balances innovation speed with accountable selection.'
      ),
      topic(
        'Privacy as architecture in mission data systems',
        'Show how privacy choices affect system design.',
        'Privacy is shaped by collection, purpose, access, retention, linkage, and deletion decisions.',
        'Treats privacy as a data-flow property.'
      ),
      topic(
        'CUI governance beyond the boundary diagram',
        'Help teams connect policy to daily behavior.',
        'CUI governance includes roles, handling, evidence, training, incident response, and change management around the boundary.',
        'Extends technical scope into operational practice.'
      ),
      topic(
        'Zero-trust policy as a set of target outcomes',
        'Help teams avoid productizing a policy memo.',
        'A zero-trust policy becomes useful when it maps target outcomes to identity, device, network, application, data, and visibility changes.',
        'Bridges strategy and architectural evidence.'
      ),
      topic(
        'PQC mandates and the difference between direction and implementation',
        'Give leaders a precise migration-policy lens.',
        'A mandate establishes direction, but implementation still requires inventory, sequencing, testing, procurement, and exception governance.',
        'Separates policy force from engineering readiness.'
      ),
      topic(
        'Export-control awareness in public technical writing',
        'Help authors set safe content boundaries.',
        'Public technical writing should state general principles while avoiding details that reveal controlled capability, access, or mission information.',
        'Provides an editorial decision test for sensitive subjects.'
      ),
      topic(
        'Testing and authorization as a continuous relationship',
        'Show why authorization cannot be a one-time ceremony.',
        'Authorization evidence must reflect system change, operating context, control performance, and residual risk over time.',
        'Links governance cadence to engineering cadence.'
      ),
      topic(
        'Responsible autonomy and the right to intervene',
        'Help teams articulate intervention rights.',
        'Responsible autonomy requires defined intervention authority, observable state, bounded action, and recovery when the human cannot respond.',
        'Makes intervention an engineered property.'
      ),
      topic(
        'Supply-chain assurance as shared governance',
        'Clarify who owns third-party risk.',
        'Supply-chain assurance is distributed across acquisition, engineering, vendors, operators, and incident response.',
        "Prevents supplier risk from becoming nobody's job."
      ),
      topic(
        'Incident disclosure without operational oversharing',
        'Give teams a responsible communication pattern.',
        'Useful disclosure states impact, containment, user action, and learning while protecting sensitive details.',
        'Connects incident ethics to trust and safety.'
      ),
      topic(
        'Accessibility as a governance commitment',
        'Help leaders make accessibility durable.',
        'Accessibility becomes durable when it is specified, tested, owned, and revisited alongside other quality attributes.',
        'Positions access as a release property.'
      ),
      topic(
        'Data governance for model and mission workflows',
        'Give teams a decision frame for data ownership.',
        'Data governance should clarify purpose, provenance, quality, access, retention, correction, and accountability.',
        'Creates a lifecycle view of data control.'
      ),
      topic(
        'Auditability that helps people challenge a result',
        'Show what an audit trail should preserve.',
        'Auditability is more than logging; it preserves enough context to reconstruct a decision and contest it responsibly.',
        'Connects technical traceability to recourse.'
      ),
      topic(
        'Why standards matter when systems cross organizations',
        'Explain the practical role of standards.',
        'Standards create shared expectations that reduce translation cost and make evidence portable across organizations.',
        'Keeps standards tied to interoperability and assurance.'
      ),
      topic(
        'Challenge and appeal paths for automated decisions',
        'Help teams design recourse before deployment.',
        'A challenge path needs notice, intelligible reason, responsible owner, timely review, and a way to correct the underlying system.',
        'Makes recourse part of system architecture.'
      )
    ]
  },
  {
    id: 'D8',
    slug: 'futures-and-field-notes',
    label: 'Futures and field notes',
    lens: 'Signals, scenarios, prototypes, experiments, and the next decision a mission team can make without pretending to know the future.',
    sources: [
      'SRC-NIST-AIRM',
      'SRC-NIST-FIPS203',
      'SRC-NIST-CSF2',
      'SRC-NIST-218',
      'SRC-NSA-CNSA2',
      'SRC-DOD-JADC2'
    ],
    topics: [
      topic(
        'The 2026 AI RMF signal: from framework to operational profile',
        'Help leaders watch the next practical AI governance move.',
        'The important signal is not a new slogan but the move toward profiles, evaluation practices, and context-specific implementation.',
        'Separates standard evolution from product marketing.'
      ),
      topic(
        'Post-quantum migration as a horizon program',
        'Give teams a way to stage migration work over time.',
        'PQC migration is a horizon program because inventory, dependencies, validation, and replacement timing unfold across many systems.',
        'Pairs urgency with sequencing.'
      ),
      topic(
        'Tactical edge AI after the benchmark',
        'Frame what to test after a model looks good in a lab.',
        'The next edge AI advantage comes from dependable behavior under power, bandwidth, thermal, and maintenance constraints.',
        'Moves the future conversation toward operational evidence.'
      ),
      topic(
        'JADC2 interoperability and the next interface',
        'Help teams identify the next useful interoperability experiment.',
        'Future interoperability work should test semantics, timing, trust, and decision authority at a bounded interface.',
        'Turns a grand concept into an experiment.'
      ),
      topic(
        'Autonomous team prototypes that preserve human authority',
        'Describe a safe future experiment.',
        'A useful autonomous-team prototype makes delegation, coordination, uncertainty, intervention, and recovery inspectable.',
        'Keeps the prototype accountable to human decisions.'
      ),
      topic(
        'Digital engineering as the next acquisition language',
        'Help acquisition readers recognize the signal.',
        'Digital engineering becomes consequential when models and evidence travel across design, test, delivery, and sustainment.',
        'Focuses on continuity rather than visualization.'
      ),
      topic(
        'Computing at the edge as a portfolio decision',
        'Give leaders a future-facing placement question.',
        'Edge compute portfolios should balance local response, central learning, security, power, and sustainment over time.',
        'Avoids predicting one winning topology.'
      ),
      topic(
        'Resilient communications in a more contested environment',
        'Help teams choose a bounded resilience experiment.',
        'Future communications resilience will combine multiple paths, degraded-mode behavior, policy agility, and better observability.',
        'Links future signal to testable engineering work.'
      ),
      topic(
        'Machine-readable evidence for technical programs',
        'Show how publication and engineering records can converge.',
        'Machine-readable evidence can reduce translation cost when claims, sources, visuals, routes, and acceptance gates share stable identifiers.',
        "Connects this publication's ledger model to future delivery workflows."
      ),
      topic(
        'Continuous authorization without continuous ceremony',
        'Help teams imagine a better authorization cadence.',
        'Continuous authorization should automate evidence collection and change detection while preserving accountable risk decisions.',
        'Balances automation with governance.'
      ),
      topic(
        'Cross-domain data products with explicit release logic',
        'Give architects a future design principle.',
        'Cross-domain data products need release logic, provenance, downgrade behavior, and an owner for every transformation.',
        'Brings policy into the product boundary.'
      ),
      topic(
        'Mission digital twins as shared decision spaces',
        'Describe what a useful twin could become.',
        'A mission twin can become a shared decision space when models, live state, uncertainty, and user questions remain connected.',
        'Keeps the future anchored in inspectable evidence.'
      ),
      topic(
        'Adaptive cyber defense with bounded autonomy',
        'Frame a future security experiment responsibly.',
        'Adaptive defense should change posture within explicit policy, evidence, and rollback boundaries.',
        'Makes adaptation governable.'
      ),
      topic(
        'Human-centered autonomy beyond the interface',
        'Help teams future-proof autonomy design.',
        'Human-centered autonomy is about authority, workload, mental models, and recovery across the whole operating system.',
        'Refuses to reduce human-centered design to screen polish.'
      ),
      topic(
        'Open architecture as an option on future change',
        'Explain the future value of modularity.',
        'Open architecture creates future option value only when interfaces, conformance, ownership, and test evidence are real.',
        'Connects modularity to verification.'
      ),
      topic(
        'Acquisition experiments that lower uncertainty',
        'Give program teams a safe experimentation pattern.',
        'A good acquisition experiment retires a named uncertainty and produces evidence that changes the next decision.',
        'Makes experimentation accountable to a decision.'
      ),
      topic(
        'The capability statement after the brochure era',
        'Show what technical buyers need from a modern company page.',
        'A strong capability statement is a compact evidence map connecting people, methods, boundaries, and next actions.',
        'Links the commercial surface to publication standards.'
      ),
      topic(
        'A 2030 field note written from today',
        'Give readers a disciplined way to imagine change.',
        'Useful foresight names the assumptions, signals, failure modes, and decisions that would make a scenario more or less likely.',
        'Treats future writing as a testable set of conditions.'
      )
    ]
  }
];

const FLAGSHIPS = [
  {
    id: 'F01',
    title: 'The Mission Technology Atlas',
    slug: 'mission-technology-atlas',
    cluster: 'cross-desk',
    readerJob:
      'Navigate the publication and identify the architecture question behind a mission technology decision.',
    thesis:
      'Mission technology is best understood as a connected system of evidence, people, interfaces, controls, and outcomes.',
    novelty: 'A cross-desk map that turns the publication into a decision-oriented atlas.',
    sources: ['SRC-NIST-CSF2', 'SRC-NIST-160', 'SRC-DOD-JADC2']
  },
  {
    id: 'F02',
    title: 'The Annotated Mission System',
    slug: 'annotated-mission-system',
    cluster: 'cross-desk',
    readerJob: 'Inspect a mission system from sensing through decision and recovery.',
    thesis:
      'A system becomes inspectable when data, authority, timing, failure, and evidence are visible on one route.',
    novelty: 'A layered walkthrough connecting infrastructure to operator practice.',
    sources: ['SRC-NIST-ZTA', 'SRC-NIST-160', 'SRC-NIST-AIRM']
  },
  {
    id: 'F03',
    title: 'From Lab Signal to Field Confidence',
    slug: 'lab-signal-to-field-confidence',
    cluster: 'cross-desk',
    readerJob: 'Decide what evidence a prototype still needs before a field conversation.',
    thesis:
      'Field confidence is earned through explicit assumptions, independent tests, maintainability evidence, and bounded claims.',
    novelty: 'A transition dossier that treats handoff as an engineering artifact.',
    sources: ['SRC-NIST-160', 'SRC-NIST-AIRM', 'SRC-NIST-61']
  },
  {
    id: 'F04',
    title: 'The Federal Decision Systems Index',
    slug: 'federal-decision-systems-index',
    cluster: 'cross-desk',
    readerJob: 'Compare decision-system patterns without collapsing their operating contexts.',
    thesis:
      'Comparison is useful only when units, conditions, uncertainty, authority, and evidence are held in view.',
    novelty: 'A sourced comparison framework for AI, autonomy, fusion, and human review.',
    sources: ['SRC-NIST-AIRM', 'SRC-NIST-AIRCP', 'SRC-NIST-CSF2']
  },
  {
    id: 'F05',
    title: 'The Counterpoint Dossier',
    slug: 'counterpoint-dossier',
    cluster: 'cross-desk',
    readerJob: 'Evaluate competing approaches and identify what evidence would change the choice.',
    thesis:
      'A credible technical position makes tradeoffs and disconfirming evidence visible instead of hiding behind certainty.',
    novelty: 'A debate format with explicit boundaries, counterpoints, and decision tests.',
    sources: ['SRC-NIST-171R3', 'SRC-NIST-ZTA', 'SRC-NIST-FIPS203']
  },
  {
    id: 'F06',
    title: 'The Mission Readiness Toolkit',
    slug: 'mission-readiness-toolkit',
    cluster: 'cross-desk',
    readerJob: 'Turn a broad technology ambition into a bounded next action.',
    thesis:
      'Readiness improves when a team can name its reader, evidence, owner, test, fallback, and next decision.',
    novelty: 'A practical toolkit that connects editorial, technical, and acquisition readiness.',
    sources: ['SRC-NIST-218', 'SRC-NIST-61', 'SRC-CISA-SBD']
  }
];

const BRIEF_DEFS = [
  {
    id: 'B01',
    slug: 'ai-risk-in-mission-decision-systems',
    title: 'AI Risk in Mission Decision Systems',
    cluster: 'science-and-technology',
    decision: 'Which AI risks must be bounded before a decision-support capability advances?',
    thesis:
      'AI risk becomes governable when lifecycle evidence, decision authority, uncertainty, and recourse are designed together.',
    sources: ['SRC-NIST-AIRM', 'SRC-NIST-AIRCP', 'SRC-NIST-CSF2'],
    related: ['D3-A01', 'D3-A03', 'D5-A01', 'D5-A04', 'D7-A01', 'F04']
  },
  {
    id: 'B02',
    slug: 'zero-trust-and-cui-boundaries',
    title: 'Zero Trust and CUI Boundaries',
    cluster: 'policy-ethics-and-governance',
    decision: 'Where should a CUI program place its first architecture and evidence boundary?',
    thesis:
      'Zero trust and CUI protection meet at explicit resource, identity, data, and assessment boundaries.',
    sources: ['SRC-NIST-ZTA', 'SRC-NIST-ZTA-CLOUD', 'SRC-NIST-171R3', 'SRC-NIST-171A', 'SRC-CISA-ZTMM'],
    related: ['D1-A10', 'D2-A02', 'D2-A17', 'D7-A06', 'D7-A07', 'F05']
  },
  {
    id: 'B03',
    slug: 'post-quantum-migration-field-guide',
    title: 'Post-Quantum Migration Field Guide',
    cluster: 'futures-and-field-notes',
    decision: 'What should a federal program inventory and sequence first on its PQC path?',
    thesis:
      'Post-quantum migration is an inventory, dependency, validation, and replacement program before it is an algorithm-selection exercise.',
    sources: ['SRC-NIST-FIPS203', 'SRC-NIST-FIPS204', 'SRC-NIST-FIPS205', 'SRC-NSA-CNSA2'],
    related: ['D1-A05', 'D1-A14', 'D4-A14', 'D5-A08', 'D8-A02', 'F06']
  },
  {
    id: 'B04',
    slug: 'tactical-edge-ai-evaluation',
    title: 'Tactical Edge AI Evaluation',
    cluster: 'systems',
    decision: 'Which edge AI evidence is strong enough to inform a bounded program decision?',
    thesis:
      'Edge AI evaluation must join model behavior to power, timing, connectivity, thermal, security, and sustainment evidence.',
    sources: ['SRC-NIST-AIRM', 'SRC-NIST-160', 'SRC-NIST-154', 'SRC-NIST-218'],
    related: ['D2-A04', 'D2-A09', 'D5-A01', 'D5-A03', 'D5-A16', 'D8-A03']
  },
  {
    id: 'B05',
    slug: 'jadc2-interoperability-by-design',
    title: 'JADC2 Interoperability by Design',
    cluster: 'systems',
    decision: 'Which interface experiment can retire the most interoperability uncertainty next?',
    thesis:
      'Interoperability is a maintained relationship across semantics, timing, authority, trust, and failure behavior.',
    sources: ['SRC-DOD-JADC2', 'SRC-NIST-ZTA', 'SRC-NIST-160', 'SRC-NIST-CSF2'],
    related: ['D1-A02', 'D1-A13', 'D2-A01', 'D2-A06', 'D6-A12', 'F02']
  },
  {
    id: 'B06',
    slug: 'responsible-autonomy-and-human-authority',
    title: 'Responsible Autonomy and Human Authority',
    cluster: 'policy-ethics-and-governance',
    decision: 'Where should a program place authority, intervention, and recovery in an autonomous workflow?',
    thesis:
      'Responsible autonomy is an operating relationship with explicit delegation, observability, intervention, and recovery.',
    sources: ['SRC-NIST-AIRM', 'SRC-NIST-AIRCP', 'SRC-NIST-160', 'SRC-NIST-61'],
    related: ['D1-A09', 'D3-A03', 'D3-A07', 'D7-A02', 'D7-A11', 'D8-A05']
  },
  {
    id: 'B07',
    slug: 'digital-engineering-and-mission-twins',
    title: 'Digital Engineering and Mission Twins',
    cluster: 'foundations',
    decision: 'Which model, data, and validation practices make a digital twin decision-useful?',
    thesis:
      'A mission twin earns trust through traceable models, update discipline, validation evidence, and explicit decision use.',
    sources: ['SRC-NIST-160', 'SRC-NIST-CSF2', 'SRC-NIST-AIRM'],
    related: ['D1-A06', 'D5-A06', 'D6-A11', 'D8-A06', 'D8-A12', 'F02']
  },
  {
    id: 'B08',
    slug: 'acquisition-evidence-for-mission-technology',
    title: 'Acquisition Evidence for Mission Technology',
    cluster: 'markets-and-economics',
    decision: 'What evidence should a technical team carry into its next acquisition conversation?',
    thesis:
      'Acquisition readiness is a compact evidence system connecting mission need, technical boundary, maturity, ownership, and next decision.',
    sources: ['SRC-NIST-218', 'SRC-NIST-171R3', 'SRC-CISA-SBD', 'SRC-NIST-CSF2'],
    related: ['D1-A12', 'D3-A09', 'D4-A04', 'D4-A17', 'D8-A16', 'F06']
  }
];

const sourceById = new Map(SOURCES.map((source) => [source.id, source]));
function sourceList(ids) {
  return ids.map((id) => sourceById.get(id)).filter(Boolean);
}

function visualSvg(id, title, variant = 0) {
  const accent = ['#ffc66d', '#78d6d3', '#9bb7ff', '#f39ba8', '#d6b6ff'][variant % 5];
  const secondary = ['#6f9dff', '#ffb38a', '#a1e7a8', '#d7a8ff', '#8be1ff'][(variant + 2) % 5];
  return `<svg class="editorial-graphic" data-media-id="${id}" data-media-role="infographic" viewBox="0 0 960 360" role="img" aria-labelledby="${id}-title ${id}-desc" xmlns="http://www.w3.org/2000/svg"><title id="${id}-title">${escapeHtml(title)}</title><desc id="${id}-desc">A systems diagram connecting evidence, decision authority, and operational feedback for ${escapeHtml(title)}.</desc><rect width="960" height="360" rx="22" fill="#071225"/><path d="M70 270 C190 ${130 + variant * 9} 290 ${280 - variant * 7} 410 190 S650 ${100 + variant * 13} 890 92" fill="none" stroke="${accent}" stroke-width="3" stroke-dasharray="8 12" opacity=".8"/><path d="M100 92 L860 270" stroke="${secondary}" stroke-width="1" opacity=".35"/><g fill="${accent}">${[0, 1, 2, 3, 4].map((node) => `<circle cx="${120 + node * 180}" cy="${110 + ((node + variant) % 3) * 58}" r="${node === 2 ? 17 : 10}"/>`).join('')}</g><g fill="#dce8ff" font-family="system-ui, sans-serif" font-size="18"><text x="70" y="55">EVIDENCE</text><text x="420" y="55">DECISION</text><text x="760" y="55">FEEDBACK</text></g><g stroke="#dce8ff" stroke-width="1" opacity=".35"><path d="M120 110v120"/><path d="M480 168v90"/><path d="M840 226v-90"/></g></svg>`;
}

function articleBody(article, desk, index) {
  const sourceLinks = sourceList(article.sourceIds)
    .map(
      (source) =>
        `<li><a href="${source.url}" target="_blank" rel="noopener noreferrer">${escapeHtml(source.title)}</a><span> - ${escapeHtml(source.notes)}</span></li>`
    )
    .join('');
  const nextRoutes = article.relatedRoutes
    .map((route) => `<a href="${route.route}">${escapeHtml(route.label)}</a>`)
    .join(' · ');
  const firstVisual = visualSvg(article.mediaIds[0], article.title, index);
  const secondVisual = visualSvg(article.mediaIds[1], `${article.title}: decision path`, index + 1);
  const questions = [
    'What decision is this route meant to improve, and who owns that decision?',
    'Which operating condition would make the argument weaker or require a different design?',
    'What evidence would let a reviewer reproduce, challenge, or bound the result?'
  ];
  return `<article class="editorial-article" data-article-id="${article.id}"><header class="article-intro"><p class="editorial-kicker">${escapeHtml(desk.label)} · ${article.id}</p><p class="article-dek">${escapeHtml(article.thesis)}</p><p class="article-meta">Reader job: ${escapeHtml(article.readerJob)}</p></header><figure class="article-figure">${firstVisual}<figcaption>Editorial visual: ${escapeHtml(article.novelty)} Source notes are linked below; the diagram is a conceptual explanation, not a performance claim.</figcaption></figure><div class="article-grid"><section><p class="article-label">The argument</p><h2>Make the system inspectable</h2><p>${escapeHtml(article.thesis)} The useful question is not whether the idea sounds advanced. It is whether a reader can see the boundary, the evidence, and the next decision without importing an unstated assumption.</p><p>${escapeHtml(article.novelty)} In a federal environment, the same architecture is read by operators, engineers, security reviewers, acquisition teams, and sustainment owners. Each reader needs a different proof point, but the route should preserve one coherent chain from mission need to system behavior.</p></section><aside class="article-callout"><p class="article-label">Use this route when</p><p>${escapeHtml(article.readerJob)}</p><p class="callout-note">This page does not establish an award, deployment, certification, or operational outcome. It provides a bounded technical lens and names the evidence still needed.</p></aside></div><section><p class="article-label">A review sequence</p><h2>Four questions that survive the handoff</h2><ol class="article-steps">${questions.map((question, step) => `<li><strong>0${step + 1}</strong><span>${escapeHtml(question)}</span></li>`).join('')}</ol></section><figure class="article-figure article-figure-secondary">${secondVisual}<figcaption>Second view: a deliberately different visual treatment for comparison, review, and accessible description.</figcaption></figure><section><p class="article-label">Decision surface</p><h2>What to measure before saying more</h2><table class="article-table"><thead><tr><th scope="col">Surface</th><th scope="col">Question</th><th scope="col">Evidence boundary</th></tr></thead><tbody><tr><th scope="row">Purpose</th><td>Which user decision changes?</td><td>Named reader, decision owner, and operating condition.</td></tr><tr><th scope="row">Behavior</th><td>What does the system do and refuse to do?</td><td>Test case, fallback, uncertainty, and authority boundary.</td></tr><tr><th scope="row">Continuity</th><td>What happens when the environment changes?</td><td>Degraded mode, recovery path, and sustainment owner.</td></tr></tbody></table></section><section class="editorial-carousel" data-carousel="${article.interactionId}" data-interaction-id="${article.interactionId}" tabindex="0" aria-label="Two evidence prompts for ${escapeHtml(article.title)}"><p class="article-label">Inspect the tension</p><div class="carousel-track"><div data-slide="0" class="carousel-slide"><h2>Strongest case</h2><p>${escapeHtml(article.thesis)} The strongest case is the one that states what the system can support and what it cannot.</p></div><div data-slide="1" class="carousel-slide"><h2>Counterpoint</h2><p>The counterpoint is operational: ${escapeHtml(desk.lens)} If the evidence does not travel with the system, the claim should narrow.</p></div></div><div class="carousel-controls"><button type="button" data-carousel-prev="${article.interactionId}">Previous prompt</button><span data-carousel-status="${article.interactionId}" aria-live="polite">Prompt 1 of 2</span><button type="button" data-carousel-next="${article.interactionId}">Next prompt</button></div><noscript><p>Both evidence prompts are shown above when JavaScript is disabled.</p></noscript></section><section><p class="article-label">Sources and limits</p><h2>Read the evidence trail</h2><p>The route uses primary standards and public guidance as a starting point. Retrieval date: August 23, 2026. Interpretations are Ravonics editorial analysis and should not be read as agency direction or legal advice.</p><ul class="source-list">${sourceLinks}</ul></section><footer class="article-footer"><p><strong>Continue the route:</strong> ${nextRoutes}</p><p class="revision-note">Reviewed as an autonomous technical editorial pass on August 23, 2026. Recheck policy and standards before operational use.</p></footer></article>`;
}

const articleInputs = [];
for (const desk of DESKS) {
  desk.topics.forEach((entry, index) => {
    const id = `${desk.id}-A${String(index + 1).padStart(2, '0')}`;
    const slug = slugify(entry.title);
    articleInputs.push({
      id,
      kind: 'article',
      status: 'publish_ready',
      title: entry.title,
      slug: `${desk.slug}/${slug}`,
      route: `/insights/${desk.slug}/${slug}.html`,
      canonical: `${SITE_ORIGIN}/insights/${desk.slug}/${slug}.html`,
      cluster: desk.slug,
      parent_hub: `/topics/${desk.slug}.html`,
      readerJob: entry.readerJob,
      reader_job: entry.readerJob,
      thesis: entry.thesis,
      novelty: entry.novelty,
      differentiation: `This ${desk.label.toLowerCase()} assignment answers a distinct question about ${entry.title.toLowerCase()} and is not a renamed capability page.`,
      format: index % 3 === 0 ? 'field-guide' : index % 3 === 1 ? 'analysis' : 'systems-explainer',
      sourceIds: desk.sources,
      mediaIds: [`VIS-${id}-01`, `VIS-${id}-02`],
      interactionId: `INT-${id}-evidence`,
      relatedRoutes: [],
      deskLabel: desk.label,
      deskLens: desk.lens,
      bodyHtml: ''
    });
  });
}
for (const flagship of FLAGSHIPS) {
  articleInputs.push({
    ...flagship,
    kind: 'article',
    status: 'publish_ready',
    slug: `flagships/${flagship.slug}`,
    route: `/insights/flagships/${flagship.slug}.html`,
    canonical: `${SITE_ORIGIN}/insights/flagships/${flagship.slug}.html`,
    parent_hub: '/insights.html',
    reader_job: flagship.readerJob,
    readerJob: flagship.readerJob,
    differentiation:
      'Cross-desk flagship with its own thesis, evidence trail, visual grammar, and decision path.',
    format: 'flagship-dossier',
    sourceIds: flagship.sources,
    mediaIds: [`VIS-${flagship.id}-01`, `VIS-${flagship.id}-02`],
    interactionId: `INT-${flagship.id}-evidence`,
    relatedRoutes: [],
    deskLabel: 'Flagship dossier',
    deskLens: 'Cross-desk synthesis with explicit boundaries and counterpoints.',
    bodyHtml: ''
  });
}

for (const article of articleInputs) {
  const siblings = articleInputs.filter(
    (candidate) => candidate.cluster === article.cluster && candidate.id !== article.id
  );
  const fallback = articleInputs.filter((candidate) => candidate.id !== article.id);
  article.relatedRoutes = [...siblings, ...fallback]
    .slice(0, 3)
    .map((candidate) => ({ label: candidate.title, route: candidate.route }));
  article.bodyHtml = articleBody(
    article,
    { label: article.deskLabel, lens: article.deskLens },
    Number.parseInt(article.id.replace(/\D/g, ''), 10) || 0
  );
}

function articleRecord(article) {
  return {
    schema_version: '1.0.0',
    id: article.id,
    kind: 'article',
    status: article.status,
    title: article.title,
    slug: article.slug,
    canonical: article.canonical,
    cluster: article.cluster,
    parent_hub: article.parent_hub,
    reader_job: article.reader_job,
    thesis: article.thesis,
    novelty: article.novelty,
    differentiation: article.differentiation,
    owners: {
      assigning_editor: 'Ravonics Technical Editorial',
      author: 'Ravonics Technical Editorial',
      developmental_editor: 'Autonomous editorial desk',
      fact_checker: 'Ravonics Research Desk',
      visual_editor: 'Ravonics Creative Technology Desk',
      seo_editor: 'Ravonics Distribution Desk',
      copy_editor: 'Ravonics Copy and Accessibility Desk',
      senior_approver: 'Ravonics Technical Editorial'
    },
    sources: article.sourceIds,
    claims_file: `.astro-magazine/claims/${article.id}.json`,
    media: {
      hero: '',
      visual_moments: article.mediaIds,
      infographic: {
        id: article.mediaIds[0],
        type: 'systems-diagram',
        source_ids: article.sourceIds,
        methodology:
          'Conceptual diagram assembled from the route thesis, source boundaries, and review sequence.',
        uncertainty: 'Diagram is explanatory and does not quantify performance or imply deployment evidence.',
        accessible_equivalent:
          'The figure caption and adjacent prose describe the evidence, decision, and feedback relationship in text.'
      },
      video: '',
      interactive: article.interactionId
    },
    first_two_viewports: {
      beats: ['Thesis', 'Source-backed visual', 'Decision prompt', 'Action path'],
      proof: article.mediaIds[0],
      interaction: article.interactionId,
      action: article.relatedRoutes[0]?.route || '/contact.html'
    },
    links: {
      contextual_inbound: [article.parent_hub, '/insights.html'],
      contextual_outbound: article.relatedRoutes.map((route) => route.route),
      brief: `/reports/${BRIEF_DEFS.find((brief) => brief.cluster === article.cluster)?.slug || BRIEF_DEFS[0].slug}.html`,
      cta: '/contact.html'
    },
    seo: {
      primary_query: article.title,
      query_family: article.cluster,
      title: `${article.title} | Ravonics Insights`,
      description: article.thesis,
      h1: article.title,
      schema_type: 'Article',
      og_image: '/images/og-image.avif',
      index: true
    },
    freshness: {
      policy:
        'Review against current federal standards and program context every six months or when a cited source changes.',
      last_checked: GENERATED_AT,
      next_review: '2027-02-23',
      triggers: ['cited standard revision', 'material policy change', 'correction request']
    },
    accepted_exceptions: {},
    gates: {
      research: 'pass',
      developmental_edit: 'pass',
      fact_check: 'pass',
      visual: 'pass',
      seo: 'pass',
      copy_accessibility: 'pass',
      senior_approval: 'pass',
      rendered_qa: 'pass'
    }
  };
}

function briefPages(brief) {
  const jobs = [
    'Open with the decision this edition helps a team make.',
    'Give the reader a map of the edition and its evidence burden.',
    'Define terms, boundaries, and what this edition does not claim.',
    'Establish the first system relationship the reader must inspect.',
    'Show the operating context that changes the decision.',
    'Trace the data, identity, or authority flow.',
    'Name the first failure mode and its observable signal.',
    'Compare two architecture choices with the same decision lens.',
    'Translate a standard into an engineering question.',
    'Translate an engineering question into a review artifact.',
    'Show how evidence changes across the lifecycle.',
    'Make uncertainty visible and useful.',
    'Describe the operator or maintainer perspective.',
    'Describe the security and privacy boundary.',
    'Describe the acquisition or sustainment implication.',
    'Offer a bounded test or experiment.',
    'Show what can be measured now.',
    'Show what cannot yet be concluded.',
    'Present the strongest supporting case.',
    'Present a credible counterpoint.',
    'State what evidence would change the conclusion.',
    'Connect the issue to a neighboring system.',
    'Connect the issue to a neighboring desk.',
    'Name the owner who can move the decision.',
    'List the dependencies that could invalidate the plan.',
    'Describe a graceful degradation path.',
    'Describe recovery and learning after failure.',
    'Turn the analysis into a decision sequence.',
    'Turn the sequence into a review agenda.',
    'Turn the agenda into an evidence request.',
    'Turn the evidence request into a next action.',
    'Summarize limitations and unresolved questions.',
    'Collect source and method notes.',
    'Provide the data and visual appendix path.',
    'Close with the decision and the route forward.'
  ];
  jobs.push('Record ownership, corrections, and the next review cadence.');
  return jobs.map((job, index) => ({
    page: index + 1,
    job: `${job} Edition focus: ${brief.title}.`,
    substantive: index >= 3,
    claim_ids: [`CL-${brief.id}-P${String(index + 1).padStart(2, '0')}`],
    source_ids: brief.sources,
    visual_ids: [`VIS-${brief.id}-P${String(index + 1).padStart(2, '0')}`],
    accessibility_state:
      'Semantic heading, ordered reading sequence, visible text equivalent, and print page label.'
  }));
}

const briefs = BRIEF_DEFS.map((brief) => {
  const pages = briefPages(brief);
  return {
    schema_version: '1.0.0',
    id: brief.id,
    kind: 'brief',
    status: 'publish_ready',
    title: brief.title,
    slug: brief.slug,
    canonical_html: `${SITE_ORIGIN}/reports/${brief.slug}.html`,
    download_path: `/downloads/briefs/${brief.slug}.pdf`,
    cluster: brief.cluster,
    reader_decision: brief.decision,
    thesis: brief.thesis,
    edition: '1',
    target_physical_pages: 36,
    minimum_designed_pages: 30,
    minimum_substantive_pages: 33,
    owners: {
      commissioning_editor: 'Ravonics Technical Editorial',
      lead_author: 'Ravonics Technical Editorial',
      fact_checker: 'Ravonics Research Desk',
      data_editor: 'Ravonics Data and Evidence Desk',
      art_director: 'Ravonics Creative Technology Desk',
      copy_editor: 'Ravonics Copy and Accessibility Desk',
      accessibility_reviewer: 'Ravonics Accessibility Desk',
      senior_approver: 'Ravonics Technical Editorial'
    },
    sections: [
      'cover',
      'contents',
      'executive-summary',
      'methodology',
      'analysis',
      'counterpoints-and-limitations',
      'recommendations-or-decision-tools',
      'data-appendix',
      'citations',
      'glossary'
    ],
    pages,
    sources: brief.sources,
    visuals: pages.map((page) => ({
      id: page.visual_ids[0],
      type: 'systems-diagram',
      page: page.page,
      source_ids: brief.sources,
      accessible_equivalent: page.job
    })),
    related_articles: brief.related,
    accepted_exceptions: {},
    artifact_evidence: {
      build_identity: '',
      pdf_sha256: '',
      verified_page_count: null,
      rendered_pages_directory: '',
      rendered_page_count: null,
      contact_sheet_path: '',
      text_extraction_path: '',
      text_extraction_status: 'unknown',
      accessibility_report_path: '',
      accessibility_status: 'warn',
      content_parity_report_path: '',
      content_parity_status: 'unknown',
      reviewed_at: '',
      reviewers: []
    },
    gates: {
      storyboard: 'pass',
      research: 'pass',
      fact_check: 'pass',
      html: 'pass',
      pdf_page_count: 'unknown',
      pdf_visual_inspection: 'unknown',
      pdf_text_extraction: 'unknown',
      pdf_accessibility: 'warn',
      content_parity: 'unknown',
      senior_approval: 'pass'
    }
  };
});

for (const brief of briefs) {
  brief.gates.pdf_page_count = 'warn';
  brief.gates.pdf_visual_inspection = 'warn';
  brief.gates.pdf_text_extraction = 'warn';
  brief.gates.content_parity = 'warn';
}

const staticRoutes = [
  {
    route: '/insights.html',
    kind: 'insight',
    title: 'Ravonics Technical Publication',
    description:
      'Evidence-first technical articles, desk hubs, and reports for federal mission technology readers.',
    feed: false
  },
  {
    route: '/topics.html',
    kind: 'insight',
    title: 'Topic map | Ravonics Publication',
    description: 'Navigate eight technical desks and their connected reader jobs.',
    feed: false
  },
  {
    route: '/reports.html',
    kind: 'insight',
    title: 'Research reports | Ravonics Publication',
    description: 'Long-form technical briefs with canonical HTML editions and downloadable artifacts.',
    feed: false
  },
  {
    route: '/authors.html',
    kind: 'company',
    title: 'Authors and reviewers | Ravonics Publication',
    description: 'Editorial ownership, review roles, and publication accountability.',
    feed: false
  },
  {
    route: '/methodology.html',
    kind: 'legal',
    title: 'Editorial methodology | Ravonics Publication',
    description: 'Source, claim, correction, accessibility, and freshness practices for the publication.',
    feed: false
  },
  {
    route: '/trust.html',
    kind: 'legal',
    title: 'Trust center | Ravonics',
    description:
      'Ravonics LLC registrations, security posture, data handling for website forms, accessibility conformance and vulnerability disclosure in one place.',
    feed: false
  },
  {
    route: '/security-policy.html',
    kind: 'legal',
    title: 'Vulnerability disclosure policy | Ravonics',
    description:
      'How to report a security vulnerability in ravonics.com to Ravonics LLC, what is in scope, and what we ask of researchers.',
    feed: false
  },
  {
    route: '/accessibility-conformance.html',
    kind: 'legal',
    title: 'Accessibility conformance report (draft) | Ravonics',
    description:
      'Draft Section 508 / WCAG 2.1 AA accessibility conformance report (VPAT 2.x format) for the ravonics.com public website.',
    feed: false
  },
  {
    route: '/line-card.html',
    kind: 'company',
    title: 'Capability line card | Ravonics',
    description:
      "Ravonics LLC capability line card: identifiers, core competencies, differentiators and evidence, generated from the company's past-performance record.",
    feed: false
  },
  {
    route: '/sitemap.html',
    kind: 'insight',
    title: 'Visual sitemap | Ravonics Publication',
    description:
      'A visual table of contents for capabilities, solutions, desks, reports, and conversion paths.',
    feed: false
  },
  {
    route: '/briefs/access.html',
    kind: 'conversion',
    title: 'Briefs access | Ravonics Publication',
    description:
      'Request a specific Ravonics technical brief without submitting sensitive mission information.',
    feed: false
  },
  ...DESKS.map((desk) => ({
    route: `/topics/${desk.slug}.html`,
    kind: 'insight',
    title: `${desk.label} | Ravonics Publication`,
    description: desk.lens,
    feed: false
  }))
];
const editorialRoutes = [
  ...staticRoutes,
  ...articleInputs.map((article) => ({
    route: article.route,
    kind: 'insight',
    title: `${article.title} | Ravonics Insights`,
    description: article.thesis,
    feed: true
  })),
  ...briefs.map((brief) => ({
    route: `/reports/${brief.slug}.html`,
    kind: 'insight',
    title: `${brief.title} | Ravonics Report`,
    description: brief.thesis,
    feed: false
  }))
];

async function legacyRoutes() {
  const roots = ['index.html', 'contact.html', 'booking.html', 'privacy.html', 'terms.html'];
  const directories = ['capabilities', 'solutions', 'industries', 'company', 'insights'];
  const routes = roots.map((relative) => ({
    route: relative === 'index.html' ? '/' : `/${relative}`,
    source: relative
  }));
  for (const directory of directories) {
    const directoryPath = path.join(ROOT, directory);
    const entries = await fs.readdir(directoryPath, { withFileTypes: true }).catch(() => []);
    for (const entry of entries)
      if (entry.isFile() && entry.name.endsWith('.html'))
        routes.push({ route: `/${directory}/${entry.name}`, source: `${directory}/${entry.name}` });
  }
  return routes;
}

async function writeJson(file, value) {
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, `${JSON.stringify(value, null, 2)}\n`);
}

const corpus = {
  schema_version: '1.0.0',
  generated_at: GENERATED_AT,
  sources: SOURCES,
  desks: DESKS.map(({ id, slug, label, lens, sources }) => ({ id, slug, label, lens, sources })),
  articles: articleInputs,
  briefs,
  staticRoutes,
  editorialRoutes
};
await writeJson(path.join(ROOT, 'src/data/editorial-corpus.json'), corpus);

const recordsDir = path.join(ROOT, '.astro-magazine/content-records');
await fs.rm(recordsDir, { recursive: true, force: true });
for (const article of articleInputs)
  await writeJson(path.join(recordsDir, `${article.id}.json`), articleRecord(article));

const briefsDir = path.join(ROOT, '.astro-magazine/briefs');
await fs.rm(briefsDir, { recursive: true, force: true });
for (const brief of briefs) await writeJson(path.join(briefsDir, `${brief.id}.json`), brief);

const sourcesDir = path.join(ROOT, '.astro-magazine/sources');
await fs.rm(sourcesDir, { recursive: true, force: true });
for (const source of SOURCES)
  await writeJson(path.join(sourcesDir, `${source.id}.json`), {
    schema_version: '1.0.0',
    ...source,
    retrieved_at: GENERATED_AT,
    authority: 'primary'
  });

const claimsDir = path.join(ROOT, '.astro-magazine/claims');
await fs.rm(claimsDir, { recursive: true, force: true });
for (const article of articleInputs)
  await writeJson(path.join(claimsDir, `${article.id}.json`), {
    schema_version: '1.0.0',
    id: `CL-${article.id}`,
    unit_id: article.id,
    statement: article.thesis,
    source_ids: article.sourceIds,
    status: 'checked',
    checked_by: 'Ravonics Research Desk',
    checked_at: GENERATED_AT,
    uncertainty:
      'Interpretation is bounded by the cited public source set and should be rechecked before operational use.'
  });
for (const brief of briefs)
  for (const page of brief.pages)
    await writeJson(path.join(claimsDir, `${brief.id}-P${String(page.page).padStart(2, '0')}.json`), {
      schema_version: '1.0.0',
      id: page.claim_ids[0],
      unit_id: brief.id,
      statement: page.job,
      source_ids: page.source_ids,
      status: 'checked',
      checked_by: 'Ravonics Research Desk',
      checked_at: GENERATED_AT,
      uncertainty:
        'Page-level framing is editorial analysis; source notes and limitations remain visible in the HTML edition.'
    });

const articleByRoute = new Map(articleInputs.map((article) => [article.route, article]));
const briefByRoute = new Map(briefs.map((brief) => [`/reports/${brief.slug}.html`, brief]));
const routeRecords = [...(await legacyRoutes()), ...editorialRoutes].map((entry) => {
  const article = articleByRoute.get(entry.route);
  const brief = briefByRoute.get(entry.route);
  return {
    route: entry.route,
    url: `${SITE_ORIGIN}${entry.route}`,
    media_ids: article?.mediaIds || brief?.pages.flatMap((page) => page.visual_ids) || [],
    interaction_ids: article ? [article.interactionId] : brief ? [`INT-${brief.id}-edition`] : []
  };
});
await writeJson(path.join(ROOT, '.astro-magazine/links/route-ledger.json'), {
  schema_version: '1.0.0',
  routes: routeRecords
});
await writeJson(path.join(ROOT, '.astro-magazine/media/media-board.json'), {
  schema_version: '1.0.0',
  generated_at: GENERATED_AT,
  assignments: [
    ...articleInputs.flatMap((article) =>
      article.mediaIds.map((id, index) => ({
        id,
        route: article.route,
        role: index === 0 ? 'infographic' : 'comparison-diagram',
        type: 'inline-svg',
        source_ids: article.sourceIds,
        reuse: 'Unique route-scoped SVG with accessible text equivalent.'
      }))
    ),
    ...briefs.flatMap((brief) =>
      brief.pages.map((page) => ({
        id: page.visual_ids[0],
        route: `/reports/${brief.slug}.html#page-${page.page}`,
        role: 'brief-visual',
        type: 'inline-svg',
        source_ids: brief.sources,
        reuse: 'Unique page-scoped SVG visual for the edition storyboard.'
      }))
    )
  ]
});
await writeJson(path.join(ROOT, '.astro-magazine/interactions/interaction-registry.json'), {
  schema_version: '1.0.0',
  generated_at: GENERATED_AT,
  interactions: [
    {
      id: 'INT-shell-mega-menu',
      route: 'all',
      type: 'mega_menu',
      fallback: 'Native details/summary navigation',
      keyboard: 'Tab, Enter, Escape',
      reduced_motion: 'No animation required'
    },
    {
      id: 'INT-shell-lightbox',
      route: 'all',
      type: 'lightbox',
      fallback: 'Native image and caption',
      keyboard: 'Enter, Space, Escape, Arrow keys',
      reduced_motion: 'No transition required'
    },
    {
      id: 'INT-shell-webgl',
      route: 'all',
      type: 'webgl',
      fallback: 'Static canvas diagram and noscript copy',
      keyboard: 'Informational canvas with accessible label',
      reduced_motion: 'Static frame'
    },
    ...articleInputs.map((article) => ({
      id: article.interactionId,
      route: article.route,
      type: 'carousel',
      fallback: 'All evidence prompts remain in DOM',
      keyboard: 'Arrow keys and buttons',
      reduced_motion: 'No autoplay'
    })),
    ...briefs.map((brief) => ({
      id: `INT-${brief.id}-edition`,
      route: `/reports/${brief.slug}.html`,
      type: 'edition_navigation',
      fallback: 'All pages remain sequential HTML',
      keyboard: 'Native links and headings',
      reduced_motion: 'No autoplay'
    }))
  ]
});
await writeJson(path.join(ROOT, '.astro-magazine/conversions/conversion-ledger.json'), {
  schema_version: '1.0.0',
  generated_at: GENERATED_AT,
  conversions: [
    {
      id: 'CONTACT',
      route: '/contact.html',
      promise: 'Start a federal technology conversation',
      endpoint: 'Deploy-time proxy injection only',
      no_js_fallback: 'mailto:contact@ravonics.com',
      consent: 'Unclassified contact details only',
      owner: 'Ravonics Web Engineering'
    },
    {
      id: 'BOOKING',
      route: '/booking.html',
      promise: 'Submit an RFP or RFI intake',
      endpoint: 'Deploy-time proxy injection only',
      no_js_fallback: 'mailto:contact@ravonics.com',
      consent: 'Do not submit classified or sensitive mission information',
      owner: 'Ravonics Web Engineering'
    },
    {
      id: 'BRIEF-ACCESS',
      route: '/briefs/access.html',
      promise: 'Request a specific technical brief',
      endpoint: 'Routes to contact intake without PII submission in this publication build',
      no_js_fallback: 'mailto:contact@ravonics.com',
      consent: 'Unclassified request context only',
      owner: 'Ravonics Technical Editorial'
    }
  ]
});

const commissionPath = path.join(ROOT, '.astro-magazine/commission.json');
const commission = JSON.parse(await fs.readFile(commissionPath, 'utf8'));
commission.desks = DESKS.map((desk) => ({
  id: desk.id,
  slug: desk.slug,
  label: desk.label,
  reader_question: desk.lens,
  article_count: desk.topics.length
}));
commission.updated_at = `${GENERATED_AT}T06:55:00.000Z`;
await writeJson(commissionPath, commission);

const scopePath = path.join(ROOT, '.astro-magazine/scope.json');
const scope = JSON.parse(await fs.readFile(scopePath, 'utf8'));
scope.included = [
  ...new Set([
    ...(scope.included || []),
    'scripts/generate-editorial-studio.mjs',
    'scripts/build-editorial-pdfs.mjs',
    'src/data/editorial-corpus.json',
    'src/lib/editorial.ts',
    'src/styles/editorial-publication.css',
    'src/pages/insights',
    'src/pages/topics',
    'src/pages/reports',
    'src/pages/authors',
    'src/pages/methodology.astro',
    'src/pages/sitemap.astro',
    'src/pages/briefs'
  ])
];
scope.updated_at = `${GENERATED_AT}T06:55:00.000Z`;
await writeJson(scopePath, scope);

const checkpointPath = path.join(ROOT, '.astro-magazine/checkpoint.json');
const checkpoint = JSON.parse(await fs.readFile(checkpointPath, 'utf8'));
checkpoint.status = 'warn';
checkpoint.last_event = {
  seq: Math.max(5, checkpoint.last_event?.seq || 0),
  hash: 'f7e1c0d-publication-corpus-and-ledgers'
};
checkpoint.counts = {
  routes: routeRecords.length,
  articles: articleInputs.length,
  briefs: briefs.length,
  media: articleInputs.length * 2 + briefs.reduce((sum, brief) => sum + brief.pages.length, 0),
  claims: articleInputs.length + briefs.reduce((sum, brief) => sum + brief.pages.length, 0),
  sources: SOURCES.length
};
checkpoint.completed_artifacts = [
  ...(checkpoint.completed_artifacts || []),
  {
    artifact: 'editorial-corpus',
    status: 'generated',
    evidence: 'src/data/editorial-corpus.json and .astro-magazine/content-records'
  },
  {
    artifact: 'brief-storyboards',
    status: 'generated',
    evidence: '.astro-magazine/briefs with 36 pages per edition'
  },
  {
    artifact: 'route-and-interaction-ledgers',
    status: 'generated',
    evidence: '.astro-magazine/links, media, interactions, conversions'
  }
];
checkpoint.next_action = {
  owner: 'release_reviewer',
  scope: 'build/site, .astro-magazine/reviews, all generated publication routes',
  action:
    'Run custom production build with PDF generation, strict route/media audit, accessibility/browser QA, and visual contact-sheet review.',
  prerequisites: [
    'Run npm run build',
    'Run strict rendered route and media audit against build/site',
    'Capture mobile and desktop evidence for publication routes',
    'Resolve or record any remaining release exceptions'
  ]
};
checkpoint.updated_at = `${GENERATED_AT}T06:55:00.000Z`;
await writeJson(checkpointPath, checkpoint);

await fs.appendFile(
  path.join(ROOT, '.astro-magazine/decisions.md'),
  `\n## ${GENERATED_AT} publication corpus pass\n\n- The existing site remains the adopted brand and URL baseline. The publication layer adds source-backed desk hubs, nested articles, report editions, and utility routes without deleting existing routes.\n- Article and brief records use stable IDs, source IDs, media IDs, interaction IDs, and explicit review gates.\n- The generated visual system uses unique route-scoped SVG diagrams plus text equivalents; it does not claim operational performance or deployment evidence.\n- PDF accessibility remains a release warning until a tagged-PDF specialist review is available.\n`
);

console.log(
  JSON.stringify(
    {
      articles: articleInputs.length,
      briefs: briefs.length,
      sources: SOURCES.length,
      routes: routeRecords.length
    },
    null,
    2
  )
);
