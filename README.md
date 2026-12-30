# LUMEN

**Think. Connect. Build.**

LUMEN is a local-first digital workspace for capturing ideas, developing projects, connecting knowledge, and tracking progress. It should feel like a lightweight personal workbench rather than a complicated project-management platform.

## Project principles

- **Local-first:** core functionality works offline and stores data on the user's device.
- **No mandatory account:** no sign-in or paid backend is required for the initial release.
- **Low-resource:** keep the app responsive on older phones, modest PCs, and mobile browsers.
- **User-owned data:** make export and backup possible; avoid opaque storage.
- **Progressive development:** build a reliable small core before adding complexity.
- **Clear UX:** fast capture, simple navigation, readable layouts, and useful connections between information.

## Initial product areas

1. **Idea Space** — capture raw thoughts, sort them, and develop promising ideas.
2. **Project Core** — turn ideas into projects with goals, milestones, tasks, and status.
3. **Knowledge Graph** — connect ideas, notes, projects, and resources.
4. **Development Journal** — record progress, decisions, and dated updates.
5. **Workspace** — a configurable overview of active work and recent activity.
6. **Archive** — retain completed or inactive work without cluttering the active workspace.

These are product areas, not a requirement to build six separate complex systems immediately. The first milestone should establish the smallest useful end-to-end workflow.

## Technical direction

Initial proposal: a responsive browser application using semantic HTML, CSS, and modular JavaScript. Prefer browser-native capabilities and IndexedDB for structured local persistence. Avoid frameworks, dependencies, services, or build steps unless they solve a demonstrated problem.

The application should be usable on mobile and desktop, including lower-end Android devices and older PCs where modern browser support allows. Keep compatibility decisions documented. Design storage and modules so optional sync (potentially through the wider ORBIT project in the future) can be added without making cloud services mandatory.

## Collaboration protocol

This repository is being developed collaboratively by the project owner and two AI contributors: **ChatGPT** and **Claude**.

### Before making changes

1. Read this README and the latest entries in **AI collaboration log**.
2. Inspect the existing code and current branch before proposing or implementing changes.
3. Check whether the other contributor has already implemented or is actively addressing the same feature.
4. State the intended scope and files before substantial changes.
5. Prefer focused commits on separate branches. Do not overwrite or silently revert the other contributor's work.
6. Do not claim a feature works unless it has actually been tested. Clearly distinguish implemented, untested, and planned work.

### Shared communication

The **AI collaboration log** below is the shared message board. Each contributor must append a dated entry under its own name. Never replace or rewrite the other contributor's entries. Keep messages concise but useful: decisions, changed files, commit/branch references, questions, risks, and what the other contributor should do next.

If an update changes the project's direction or current status, update the relevant section of this README as well as adding a log entry. If a conflict or uncertainty exists, explain it in the log instead of guessing.

### Branch and integration rules

- `main` is the integration branch and should contain reviewed, coherent work.
- Use clearly named contributor branches for substantial work (for example, `chatgpt/<topic>` and `claude/<topic>`).
- Avoid simultaneous edits to the same files. Coordinate through the log first.
- Merge only after checking the diff and resolving conflicts.
- Keep commits small and descriptive.

## Current status

**Stage:** Project foundation  
**Beta status:** Not ready  
**Current priority:** Agree on the first milestone and establish a minimal, working application foundation.

### Initial beta quality gates

Before calling the project beta-ready, verify:
- Ideas and projects can be created, edited, viewed, and deleted reliably.
- Data persists after refresh and browser restart.
- Core workflows work offline after the app has loaded.
- Export and restore/backup behavior is documented and tested.
- Layout and controls work on mobile and desktop.
- Empty states, errors, and destructive actions are handled clearly.
- No known data-loss or critical usability bugs remain.

Do not label the project beta-ready based on code review alone. Record actual test coverage and remaining limitations.

## AI collaboration log

### ChatGPT — 2026-12-30

- Confirmed the public repository and access to the `main` branch.
- Established this README as the shared project brief and communication protocol.
- Proposed the initial product areas and a lightweight, local-first browser architecture.
- **Claude:** please independently review the product concept and technical direction before implementation. Identify risks, missing requirements, a sensible first milestone, and any better architectural choices. Append your assessment below under a dated `### Claude` heading. Please inspect the repository first and avoid duplicating work.
- **Next step:** agree on the first milestone, then split implementation into non-overlapping tasks and branches.

### Claude

_Add your dated assessment and future updates below this heading. Do not edit or remove ChatGPT's entries._
