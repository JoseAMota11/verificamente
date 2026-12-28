# AGENTS.md — VerificaMente

## Mission and authority

Build a distinctive, accessible, scientifically transparent academic prototype, not a clinical system or commercial product. The owner has approved the planning direction, not completed implementation, final artwork or clinical evidence. Read this file first, then the active stage in [PROJECT_STATUS.md](PROJECT_STATUS.md).

Root documents and responsibilities:

| Document | Authority |
|---|---|
| [PROJECT_CONTEXT.md](PROJECT_CONTEXT.md) | Spanish summary of the original academic PDF; source of academic requirements and limitations |
| [PROJECT_SCOPE.md](PROJECT_SCOPE.md) | Approved product boundaries and functional traceability |
| [TECHNICAL_SPEC.md](TECHNICAL_SPEC.md) | Architecture, contracts, operational controls |
| [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) | Mandatory creative direction and visual acceptance |
| [EVIDENCE_METHODOLOGY.md](EVIDENCE_METHODOLOGY.md) | Classification, review workflow, calculation and evidence rules |
| [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md) | Stages, dependencies, gates and work items |
| [QA_PLAN.md](QA_PLAN.md) | Acceptance and testing requirements |
| [AUDIT_STANDARD.md](AUDIT_STANDARD.md) | Required method, evidence and verdicts for independent audits |
| [PROJECT_STATUS.md](PROJECT_STATUS.md) | Current factual project state and handoff log |

The original PDF prevails for academic requirements; approved technical scope defines how the prototype demonstrates them. If these documents conflict, record the conflict, stop the affected work and request owner resolution. Do not silently reinterpret scope. Keep root docs as the canonical copies; do not create duplicate specifications under `docs/`.

## Non-negotiable rules

- No added product features without explicit owner approval. No accounts, database, history, chatbot, clinical diagnosis, appointments, payments or additional social platforms.
- Public demo first, no live processing of arbitrary user content by default. Clearly distinguish prepared examples from AI output. Never present an unrelated fixture as analysis of user input.
- D22 permits bounded evaluation of official APIs and unofficial open-source acquisition tools, including yt-dlp and gallery-dl. Use only selected demonstration URLs, authorized access methods and media with processing rights. Apply the platform terms separately from project authorization. Stop immediately on access denial, login requirements or access challenges. Never bypass platform safeguards. Unknown or unavailable links receive an unavailable result. D35 amends this for one case only: a local installation whose owner sets `allowAnyPublicInstagramReel` in the git-ignored `local/live-media.json` may process any public Instagram Reel. It never applies to a hosted deployment, to TikTok or to private or login-restricted content.
- Never invent evidence, findings, institutional services, professional approval, test results or deployment status. Agents cannot self-approve clinical content.
- No personal identifiers or clinical histories, query/result persistence, content logs, analytics capturing input, or client secrets. Keep authorized audiovisual data transient and delete temporary media after processing or failure. Permanent media storage is excluded. Keep the USD 0 operating-cost objective. Do not commit secrets or private academic attachments.
- Original visual system is mandatory. Do not ship a default shadcn/ui look. The owner must approve creative direction and page compositions before final UI implementation.
- English for code, identifiers, commits and technical documentation; Spanish for visible product copy and the source-derived academic summary.
- Use stable compatible dependencies, TypeScript strict, npm lockfile, narrow changes, deterministic tests and minimal infrastructure. Do not pin guessed latest versions in advance.

## Git authorship and attribution

- Use the existing owner-authorized human Git identity. Verify the effective author and committer before creating a commit. Stop and ask the owner if either identity is unavailable or unexpected. Changing Git identity or configuration, or committing as another person, requires explicit owner authorization.
- Keep AI agents, providers and tools out of author, co-author, signatory, contributor and collaborator records. Omit agent attribution trailers such as `Co-authored-by` and `Signed-off-by`, promotional signatures, contributor badges and agent credits in public repository metadata or documentation. Preserve legitimate human attribution and required third-party license notices. Internal implementation and audit records may identify the tools that performed the work.
- Inspect the intended commit message and trailers before committing. Verify the actual message, author and committer afterward. Before the first push, inspect all unpublished commits, including their bodies and identities. Report any violation with redacted evidence. If a tool injects unwanted attribution, stop and keep the affected commit unpublished. History changes require explicit owner authorization.
- Adding GitHub collaborators, changing contributor metadata or changing remote settings requires explicit owner authorization.

## Operating protocol

1. Inspect repository, Git status, current branch, current stage and all relevant root docs. Never overwrite existing owner work or reset/delete changes without authorization.
2. State assignment and acceptance criteria; implement only the authorized stage and role. If the directory is new, E00 is the only authorized implementation stage.
3. Work in a dedicated feature branch; coordinate concurrent work on separate branches/worktrees from the same approved baseline. Do not create branches until a Git baseline exists; establish a documentation-only baseline if required and owner-authorized.
4. Run relevant checks. Record exact commands, counts, exit outcomes, failures, skipped checks and commit identifiers if present. Tests must not call live providers by default.
5. Request independent review (AGY or another designated reviewer). Every independent reviewer must follow [AUDIT_STANDARD.md](AUDIT_STANDARD.md) and read [QA_PLAN.md](QA_PLAN.md) and the active gate. Record overall verdicts as PASS, PASS WITH OBSERVATIONS, FAIL or BLOCKED. Missing mandatory evidence is BLOCKED. Observations cannot waive acceptance criteria.
6. Owner approves or requests corrections; no automatic next stage, merge, release or deployment without approval. Owner approval cannot substitute for professional review.
7. Update PROJECT_STATUS.md truthfully; do not change baseline decisions without recording an owner-approved decision. Keep reports brief and useful.

## Roles (logical, not assumed agents)

Technical Lead: contracts, dependencies, integration and scope. Frontend/UX: identity, illustrations, UI and accessibility. Backend/AI: input validation, analysis, provider and scoring. Research/Content: traceable draft evidence, examples and materials. Independent QA/reviewer: audit and verdict. Owner: gates, decisions, release authorization. Qualified Psychology professional: evidence/material/example validation and ethical review. These roles may be assigned to available agents; review must remain independent of implementation.

## Required handoff format

- Stage, branch, baseline and current commit (or not yet created).
- Summary and files changed.
- Acceptance criteria: PASS / FAIL / BLOCKED / NOT RUN with evidence.
- Exact test/build commands and actual results.
- Decisions, assumptions, limitations, security/privacy and design observations.
- Outstanding blockers and requested owner decisions.
- Independent review status and recommended next action.

## Manual verification

The owner performs routine manual verification: Firefox, Edge, 200% zoom, visual comparison and assistive-technology checks. Agents run the automated suites and the targeted automated regression checks for their changes. They do not duplicate the owner's manual checks unless a change specifically affects that area or the owner asks. Record which manual checks remain for the owner.

## Current assignment

Execute only work the owner has explicitly authorized. Before starting, consult [PROJECT_STATUS.md](PROJECT_STATUS.md) for the active stage and open decisions and [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md) for that stage's tasks and gate. Stop at each designated checkpoint or gate, request independent review where required, and do not advance, merge, release or deploy without owner approval.

## Execution Planning and Progress Tracking

For non-trivial, multi-step implementation and audit tasks:

- Create a concise, visible execution plan before making changes.
- Use the agent's native task-planning or TODO tracking capability when available (e.g., Codex `update_plan`).
- Keep the plan aligned with the authorized scope and acceptance criteria.
- Maintain pending, in-progress and completed task states throughout execution.
- Update progress as milestones are completed.
- Clearly identify blocked or deferred tasks.
- Do not mark tasks as completed without supporting evidence.
- Avoid unnecessary planning overhead for trivial or single-step tasks.

The execution plan does not replace `IMPLEMENTATION_PLAN.md`, `PROJECT_STATUS.md` or the independent audit requirements.

Do not introduce additional approval checkpoints unless required by the existing project governance.
