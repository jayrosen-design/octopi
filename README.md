# Octopi AI · Research reef

**Octopi 3D AI Research** — an interactive, browser-based research environment where four clay octopus agents (Strategist, Investigator, Synthesizer, Reviewer) plan, gather evidence, write and review a cited report while you watch, steer and decide. Their findings grow into knowledge bubbles that can be shared with a garden of collaborating pods, exported as project files, or synced to Google Drive.

Repository: <https://github.com/jayrosen-design/octopi>

- **Zero build step.** Static HTML/CSS/ES modules plus a 100-line Python bridge that also runs as a Vercel function. No npm, no bundler.
- **Demo first, live when connected.** Everything runs as an explicitly labelled demo. Add a UF NaviGator key (chat models + Kokoro speech) and a Tavily key (web search) for real research.
- **Local-first.** Accounts, research, agent collections and garden bubbles live in `localStorage`; optional Firebase auth and Google Drive sync layer on top.
- **Live 3D on every screen.** Three.js `WebGPURenderer` with TSL clay, falling back to WebGL 2. Phones get the same animated octopi, and the workshop works by touch.
- **A guided demo.** `demo.html` plays a whole reef discussing 43 published papers on AI research agents, ending in a cited report.

---

## Table of contents

1. [Quick start](#quick-start)
2. [The experience](#the-experience)
3. [Architecture](#architecture)
4. [Pages](#pages)
5. [Module reference](#module-reference)
6. [Research pipeline](#research-pipeline) and [The demo](#the-demo)
7. [Window messaging protocol](#window-messaging-protocol)
8. [Data model and storage](#data-model-and-storage)
9. [Agent collections and pod bubbles](#agent-collections-and-pod-bubbles)
10. [Accounts and authentication](#accounts-and-authentication)
11. [Project files and Google Drive](#project-files-and-google-drive)
12. [Bridge API](#bridge-api)
13. [3D scene](#3d-scene)
14. [Audio](#audio)
15. [Navigation and responsive layout](#navigation-and-responsive-layout)
16. [Configuration](#configuration)
17. [Security and privacy](#security-and-privacy)
18. [What is live and what is illustrative](#what-is-live-and-what-is-illustrative)
19. [Verification](#verification)
20. [Repository layout](#repository-layout)

---

## Quick start

```bash
git clone https://github.com/jayrosen-design/octopi.git
cd octopi
python server.py          # Python 3, no packages required
# open http://127.0.0.1:8765/
```

The server serves the static files and acts as a fixed-destination bridge to the providers. Live research and speech need this bridge, either from `server.py` or from the [Vercel function](#deploying-to-vercel); the demo, the 3D scenes and the local storage features work from any static host.

Optional environment keys (used by `server.py` when the browser does not supply its own; the Vercel function ignores them):

| Variable | Purpose |
| --- | --- |
| `UF_NAVIGATOR_API_KEY` or `NAVIGATOR_TOOLKIT_API_KEY` | UF NaviGator chat completions, model list and Kokoro speech |
| `TAVILY_API_KEY` | Tavily web search and page extraction |

Three.js 0.184.0 is included in `vendor/three/`, so the 3D scenes need no network. Internet access is needed for the providers, fonts, and — when configured — the Firebase and Google Identity SDKs.

---

## The experience

```mermaid
flowchart LR
    W[welcome.html<br/>Intro] --> A[account.html<br/>Local · Google · Firebase guest]
    W -- Continue as guest --> H
    A --> H[index.html<br/>The reef]
    H -- Ask a question --> D[Research desk overlay<br/>plan · search · review · report]
    D --> C[Octopi chat sidebar]
    H -- Tap an agent --> P[Agent panel<br/>own collection → crew bubble]
    H -- Octopi Garden --> G[garden.html<br/>Pods and knowledge graphs]
    H -- Projects --> F[projects.html<br/>Export · Import · Google Drive]
    H -- Mold an Agent --> S[workshop.html<br/>Clay sculpting]
    W -- Watch the reef research --> T[demo.html<br/>Guided demo]
    T -- save the report --> F
    D -- saved --> F
    P -- contribute --> G
```

1. **Welcome** explains the crew. First-time visitors to `index.html` are redirected here until they either sign in or continue as a guest.
2. **Account** creates a local device account (name only) or signs in with Google / as an anonymous Firebase guest when a Firebase config is present.
3. **The reef** (`index.html`) is the home: the four-agent crew in the foreground with their own data bubble, the Garden pods behind them, and the composer with **Deep Research**, **Experts** and **Documents** modes.
4. Starting a question opens the **research desk** as an in-scene overlay (left) and the **octopi chat** (right). The camera re-frames the open water between them.
5. Each agent keeps an **own collection**; one tap contributes it to the crew's shared bubble, which grows live in the Garden.
6. **The demo** (`demo.html`) needs no keys: five pods and your crew talk through 43 real papers, their bubbles fill as they go, and the findings become one cited report. See [The demo](#the-demo).
7. **Projects** gathers everything as a single project file for export, import, or Google Drive sharing with collaborators.

---

## Architecture

```mermaid
flowchart TB
    subgraph Browser["Browser (static ES modules)"]
        direction TB
        subgraph Pages
            IDX[index.html]
            GAR[garden.html]
            WS[workshop.html]
            DEM[demo.html]
            PNL[panel.html<br/>iframe inside index]
            FLOW[welcome · account · projects · about]
        end
        subgraph Scene["3D scene modules"]
            GW[garden-world.js]
            RR[research-reef.js]
            CA[clay-rig.js · clay-agent.js · clay-props.js<br/>crew-looks.js · clay-lineup.js · fidelity.js]
            CG[clay-grab.js · clay-tools.js<br/>clay-contacts.js · clay-dynamics.js]
            CO[clay-scene.js · garden-scene.js<br/>clay-ocean.js · clay-texture.js · clay-graph.js]
        end
        subgraph State["Local-first state"]
            RS[research-store.js]
            AC[agent-collections.js]
            AS[agent-store.js]
            PF[project-files.js]
            OA[octopi-account.js]
            OC[octopi-config.js]
            LS[(localStorage)]
        end
        subgraph Shell["Shared shell"]
            NAV[site-navigation.js]
            MUS[music.js · water-audio.js]
            VOICE[navigator-voice.js]
        end
    end
    subgraph Server["server.py (127.0.0.1:8765) or Vercel"]
        ST[Static files]
        API["/api/* bridge"]
    end
    subgraph Cloud["External services"]
        NAVG[UF NaviGator<br/>chat · models · kokoro]
        TAV[Tavily<br/>search · extract]
        FB[Firebase Auth]
        GD[Google Drive API]
    end
    IDX --> GW & RR & CA & CG & CO
    IDX <-- postMessage --> PNL
    PNL --> API
    VOICE --> API
    API --> NAVG & TAV
    RS & AC & AS & PF & OA & OC --> LS
    OA -. on demand .-> FB
    PF -. on demand .-> GD
    DEM --> GW
    NAV --> OA
```

Design principles:

- **No framework, no build.** Every page is a self-contained HTML file importing ES modules. Three.js is loaded through an import map from the copy in `vendor/three/`.
- **The panel is an iframe.** `panel.html` owns the research pipeline. The reef embeds it (`?embedded=1&unified=1&overlay=1&mode=…`) and mirrors its events into the scene through `postMessage`. Opened on its own, it sends the visitor to the reef with the desk open.
- **Local-first state.** Modules under *State* each own one `localStorage` key and publish DOM `CustomEvent`s so any open view re-renders. Cross-tab updates arrive through the `storage` event.
- **Providers are only reached through the bridge.** The browser never calls NaviGator or Tavily directly; `api/index.py` forwards to fixed hosts and redacts provider error bodies.

---

## Pages

| Page | Role | Key modules |
| --- | --- | --- |
| `welcome.html` | Intro and first-visit gate; "Begin" or "Continue as a guest" | `octopi-account.js` |
| `account.html` | Local account, Google / Firebase guest sign-in, connection settings (Firebase config, Google client ID, Drive folder) | `octopi-account.js`, `octopi-config.js` |
| `index.html` | The reef: crew, Garden pods, composer, research desk overlay, octopi chat, agent panel with collections | almost everything |
| `panel.html` | Research, expert and document panel (embedded in the reef) | `panel.js`, `panel-crews.js`, `panel-layout.js` |
| `garden.html` | Full-size Garden: visit pods, pilot an octopus, knowledge graphs, share notes between pods | `garden.js` → `garden-scene.js`, `garden-world.js` |
| `demo.html` | Guided demo: the reef discusses 43 real papers and writes a cited report | `demo.js`, `demo-data.js`, `garden-world.js` |
| `workshop.html` | Clay workshop: sculpt, dress and save a custom agent, by mouse or touch, with WebGPU or WebGL 2 | `workshop.js` |
| `projects.html` | Project files: stats, saved research, agent collections, pod bubbles, export/import, Drive sync | `project-files.js`, `agent-collections.js` |
| `about.html` | How the pieces fit and what is illustrative | — |
| `landing.html` | Legacy redirect to `index.html` | — |

---

## Module reference

### Scene

| Module | Responsibility |
| --- | --- |
| `garden-world.js` | Mounts the Garden (pods, octopi, world labels, speech bubbles, knowledge graphs, travel panel, inspector, pilot HUD) either full-page or compact behind the reef. Accepts extra teams (the crew), listens for `garden-knowledge-updated` / `storage` to grow bubbles live. Exposes `expand()`, `releasePilot()`, `report()`. With the `directed` option a script runs the conversation instead (used by the demo). |
| `garden-scene.js` | Camera, light, terrain and render loop shared by the Garden and the demo. |
| `garden-data.js` | The four authored demo pods, their ideas, dialogue and reference URLs. |
| `research-reef.js` | Research bubbles above the crew: DOM orb per collection, source **chips** inside the orb (favicon or number) mirrored by beads on the sphere, speech bubbles, merge animation. Feeds from `octopi-evidence` messages. |
| `clay-rig.js` | The octopus itself: one shared clay material whose arms, eyelids and mouth move on the GPU. |
| `clay-agent.js` | Assembles an octopus from the rig, look and held items; blinking, gaze, breathing. |
| `clay-props.js` | The 22 clay items an octopus can hold. At most two at a time; the other arms stay free. |
| `crew-looks.js` | One place for each named octopus's color, look and items, and its portrait in `assets/octopi/`. |
| `clay-lineup.js` | Live octopi in ordinary page elements (cards, the welcome page) on one shared canvas. |
| `clay-scene.js` | Phone and performance helpers: mesh merging, adaptive resolution, pausing off-screen scenes. |
| `clay-graph.js` | Knowledge-bubble shells, note beads and threads, drawn as instances. |
| `fidelity.js` | TSL caustics and the environment map. |
| `clay-grab.js` | Picking, dragging and dropping clay objects; the fading control hint. |
| `clay-tools.js`, `clay-contacts.js`, `clay-dynamics.js` | Tool click animations, contact/settling and lightweight spring physics. |
| `clay-ocean.js`, `clay-texture.js` | Trench environment, walls, lights; procedural clay textures. |
| `octopus-control.js` | WASD / arrow / touch-pad piloting of an octopus. |
| `workshop.js` | Look, sculpting tools, held items, undo, save to `agent-store.js`. |

### State

| Module | Key | Responsibility |
| --- | --- | --- |
| `research-store.js` | `deepsea-research-v1` | Saved research records (`RESEARCH_LIMIT`, 24; the oldest demo run makes room first), starter collections, `resumeResearch()`, points. |
| `agent-collections.js` | `octopi-agent-collections-v1` | Per-agent items; `recordEvidence()` routes pipeline events to the right agent; `contributeToPod()` writes into the Garden store. |
| `agent-store.js` | `deepsea-clay-agents-v1` | Up to four molded custom agents. |
| `project-files.js` | `octopi-project-meta-v1` | Bundles all keys into one JSON project; merge/replace import; Google Drive folder, save, list, load, share. |
| `octopi-account.js` | `octopi-account-v1`, `octopi-intro-seen` | Local account; on-demand Firebase anonymous/Google sign-in; `watchAccount()`. |
| `octopi-config.js` | `octopi-config-v1` | Firebase config, Google client ID, Drive folder name; defaults in file, overrides in storage. |
| Garden (in `garden-world.js`) | `octopi-garden-knowledge-v1` | Notes added to each pod's bubble. |

### Shell

| Module | Responsibility |
| --- | --- |
| `site-navigation.js/.css` | Builds the nav on every page: brand, Explore menu (collapsible under 1100px), Sound menu, account chip; first-visit intro gate; page fade transitions; moves page buttons (`gridShow`, `musicToggle`, `mute`, `connect`) into the bar. |
| `music.js` | Scene music with cross-tab ownership handoff (`octopi-audio-owner`). |
| `water-audio.js` | Procedural per-octopus water sounds, six-voice limit, `octopi-fx` setting. |
| `navigator-voice.js` | Kokoro speech through `/api/speech`, Listen buttons, auto-read. |
| `garden-preload.js` | Low-priority background warm-up of Garden resources. |

---

## Research pipeline

`panel.js` implements the Deep Researcher flow. Nothing searches until the plan is approved.

```mermaid
sequenceDiagram
    autonumber
    actor U as User
    participant R as index.html (reef)
    participant P as panel.html (iframe)
    participant S as Bridge (server.py or Vercel)
    participant N as NaviGator
    participant T as Tavily

    U->>R: Type question, Start research
    R->>P: load panel.html?embedded&unified&overlay&mode=research
    U->>P: Create research plan
    P->>S: POST /api/chat (plan prompt)
    S->>N: chat/completions
    N-->>P: objective · scope · queries · structure
    U->>P: Edit and Approve plan
    P-->>R: octopi-evidence {action: plan}
    loop up to 3 queries
        P->>S: POST /api/search
        S->>T: /search
        T-->>P: results (deduplicated by URL)
        P-->>R: octopi-evidence {action: sources}
    end
    P->>S: POST /api/extract (top 3 URLs)
    S->>T: /extract
    T-->>P: full page text or snippet fallback
    par Four perspectives
        P->>S: POST /api/chat ×4 (Strategist, Investigator, Synthesizer, Reviewer)
        S->>N: chat/completions
        N-->>P: 90–140 word reviews citing [n]
    end
    P-->>R: octopi-evidence {action: chat} ×4, {action: merge}
    P->>S: POST /api/chat (synthesis under plan headers)
    N-->>P: report
    P->>P: strip citations not in evidence pool
    P-->>R: octopi-evidence {action: review}, {action: report}
    P->>P: saveResearch() → localStorage
    R->>R: recordEvidence() → agent collections
```

Modes:

| Mode | URL | Rounds | Agents |
| --- | --- | --- | --- |
| Deep Research | `panel.html?mode=research` | plan → 1 evidence review → report | Strategist, Investigator, Synthesizer, Reviewer |
| Experts | `panel.html` | 4 rounds (perspectives, discussion, challenge, refinement) → moderator synthesis; a panel of 1 answers directly | Researcher, School Teacher, Instructional Designer, Education Leader (panel of 1, 2 or 4, the selected expert first) |
| Documents | `panel.html` with `panel-doc-method` | Guided (plan → notes → decide), Parallel Review (1 round), Pipeline (one editor after another) or Roundtable (2 rounds) → edited version | Lead Editor, Copy Editor, Fact Checker, Audience & Accessibility |

Crews, rounds and demo wording live in `panel-crews.js`.

Budget: a Deep Research run uses six model calls, up to three searches and one extraction. A live expert panel of four uses 17 model requests, a panel of two 9, and one expert 1. Documents uses 5 to 9, depending on the method. The connection dialog shows the number for the current run.

Without keys, each mode still runs as a labelled demo. Experts gives scripted replies and example source cards. Documents makes simple checks of your own text in the browser (long sentences, claims that need a source, vague links). Deep Research offers **Watch an example**, a scripted discussion of 18 real papers; it does not search your question.

Citation policy: the synthesizer may only cite `[n]` for gathered sources; the reviewer step replaces any other reference with `[citation unavailable]` and appends a numbered source list. This bounds references to the evidence pool; it is not independent fact-checking.

---

## The demo

`demo.html` is a guided tour of the reef answering one question: *how do you build AI agents that do research people can trust?* Five pods and the visitor's crew discuss 43 papers. Cited papers swim into the speaker's bubble and link up, each pod's finding travels to the middle, and the report grows section by section.

- **Controls.** Play, pause, back, next, speed, chapters (also `demo.html#lab` and so on), Space and the arrow keys. Drag to look around; **Follow the tour** takes the camera back. Tap a pod to visit it or a bead to open its paper.
- **Notes.** Chat, Papers (sort by order, date, citations or upvotes; links to arXiv, Hugging Face and Google Scholar) and Report (copy as Markdown, or save to Projects).
- **What is real.** Titles, authors, dates and links are real, and each summary is written from the paper's abstract. Citations are Semantic Scholar counts and upvotes are Hugging Face counts, both read on the date in `RETRIEVED`; a paper Semantic Scholar does not list says so. Bead size follows citations. The octopi's conversation is scripted, and the page says so.
- **Updating it.** Edit `demo-data.js`: add a paper to `papers`, then cite its arXiv id in a line. `tests/data.test.mjs` fails if a citation has no entry or a paper is never discussed.

---

## Window messaging protocol

The reef and the embedded panel talk over `postMessage` with `location.origin` checks on both sides.

```mermaid
flowchart LR
    P[panel.js] -- "octopi-evidence<br/>reset · sources · chat · round · status · busy<br/>merge · plan · report · review" --> R[index.html]
    P -- "octopi-music {scene: reef|search}" --> R
    R -- "octopi-followup {text}" --> P
    W[water-audio.js in iframe] -- "octopi-water-ready" --> R
    R -- "octopi-water-state {active, enabled}" --> W
```

Every `octopi-evidence` message carries `session` (research id) and `question`. In the reef:

- `chat | reset | sources | merge` → `research-reef.js` (bubbles, beads, speech).
- all actions → `sceneChat()` (right sidebar: messages, round headings, status, busy state).
- all actions → `agent-collections.recordEvidence()` (sources → Investigator, plan → Strategist, report → Synthesizer, review → Reviewer, chat → the speaking agent).

---

## Data model and storage

```mermaid
erDiagram
    ACCOUNT {
        string id
        string name
        string provider "local | anonymous | google"
        string email
        string photo
        number created
    }
    RESEARCH {
        string id
        string title
        string question
        string kind "Live research | Demo research"
        string mode "research | experts | documents"
        boolean completed
        string summary
        json setup "panel size, first expert, document method"
        number updated
    }
    SOURCE {
        string title
        string url
        string content
        boolean fullText
    }
    DISCUSSION {
        string expert
        string text
        number round
    }
    COLLECTION_ITEM {
        string id
        string type "source | plan | report | review | chat | note"
        string title
        string url
        string note
        string research
        boolean demo
        string[] contributed "pod ids"
    }
    POD_NOTE {
        string id
        string title
        string type "shared"
        string origin
        string note
        string url
        string kind
    }
    CUSTOM_AGENT {
        string id
        string name
        string desc
        json shape
    }
    PROJECT_META {
        string name
        string driveFileId
        string driveFolderId
        number lastSync
        string[] contributors
    }
    RESEARCH ||--o{ SOURCE : "sources"
    RESEARCH ||--o{ DISCUSSION : "discussion"
    RESEARCH ||--o{ COLLECTION_ITEM : "research id"
    COLLECTION_ITEM }o--o{ POD_NOTE : "contributeToPod"
    PROJECT_META ||--o{ RESEARCH : "bundle"
    PROJECT_META ||--o{ COLLECTION_ITEM : "bundle"
    PROJECT_META ||--o{ POD_NOTE : "bundle"
    PROJECT_META ||--o{ CUSTOM_AGENT : "bundle"
```

`localStorage` keys:

| Key | Owner | Contents |
| --- | --- | --- |
| `octopi-account-v1` | `octopi-account.js` | Current account |
| `octopi-intro-seen` | `octopi-account.js` | Skip the welcome gate |
| `octopi-config-v1` | `octopi-config.js` | Firebase config, Google client ID, Drive folder name |
| `deepsea-research-v1` | `research-store.js` | Up to 24 research records |
| `octopi-agent-collections-v1` | `agent-collections.js` | `{agentId: [items]}` (60 per agent) |
| `octopi-garden-knowledge-v1` | `garden-world.js` / `agent-collections.js` | `{podId: [notes]}` (24 per pod) |
| `deepsea-clay-agents-v1` | `agent-store.js` | Up to 4 molded agents |
| `octopi-project-meta-v1` | `project-files.js` | Project name, Drive ids, contributors |
| `octopi-points` | `research-store.js` | Awarded points |
| `octopi-provider-keys-v1` | `panel.js` | **Opt-in only**: NaviGator/Tavily keys and model |
| `octopi-fx`, `octopi-audio-owner` | audio | Water-sound setting, cross-tab music owner |

`sessionStorage` (per tab): `panel-question`, `panel-resume`, `panel-custom-agent`, `panel-expert-size`, `panel-lead`, `panel-doc-method`, `panel-home-mode`, `octopi-show-grid`, `deepsea-music`.

Events dispatched on `window` so open views re-render: `octopi-account`, `octopi-config`, `research-updated`, `collections-updated`, `garden-knowledge-updated`, `project-updated`, `drive-connected`.

---

## Agent collections and pod bubbles

Each agent stores what it produced. Items can be contributed to any pod's bubble; the Garden picks the change up immediately.

```mermaid
flowchart LR
    E[octopi-evidence events] --> RE[recordEvidence]
    RE -->|sources| I[Investigator collection]
    RE -->|plan| S[Strategist collection]
    RE -->|report| Y[Synthesizer collection]
    RE -->|review| V[Reviewer collection]
    RE -->|chat| I & S & Y & V
    I & S & Y & V -->|"contributeToPod(agent, pod, ids)"| K[(octopi-garden-knowledge-v1)]
    K -->|garden-knowledge-updated| GW[garden-world refreshShared → rebuild graph]
    K -->|storage event| GW2[other tabs]
```

Entry points:

- **Reef agent panel** — tap an agent → *Own collection* shows the latest items and **Contribute N to crew bubble**.
- **projects.html** — checkbox any items across agents, pick a target pod, **Add to bubble**.
- **Garden share control** — combine one pod's notes into another (demo garden behaviour).

Contributed notes carry `origin: "<Agent>'s collection"`, the original URL when present, and a citation string, so the Garden inspector can show *Open source ↗* and *Copy citation*.

---

## Accounts and authentication

```mermaid
stateDiagram-v2
    [*] --> NoAccount
    NoAccount --> Local: createLocalAccount(name)
    NoAccount --> FirebaseGuest: signInAnonymously()
    NoAccount --> Google: signInWithPopup(GoogleAuthProvider)
    Local --> NoAccount: signOut()
    FirebaseGuest --> NoAccount: signOut()
    Google --> NoAccount: signOut()
    FirebaseGuest --> Google: link account (Firebase console feature)
    note right of Local
        Device only. Name labels saved work.
        Always available, no configuration.
    end note
    note right of Google
        Requires Firebase web config
        with Google + Anonymous enabled.
    end note
```

- The Firebase SDK (`firebase-app.js`, `firebase-auth.js` 10.x from `gstatic.com`) is imported **only** when `hasFirebase()` is true, so pages stay fully functional offline or without a project.
- `onAuthStateChanged` mirrors the Firebase user into `octopi-account-v1`; the nav chip and every page react through `watchAccount()`.
- `restoreFirebaseSession()` re-attaches the listener on load so refreshes keep Google/guest sessions.
- The welcome gate in `site-navigation.js` sends first-time visitors who land on `index.html` to `welcome.html` unless an account or `octopi-intro-seen` exists, or the URL carries `workspace`/`agent` parameters.

---

## Project files and Google Drive

A project file is one JSON document (`format: "octopi-project", version: 1`) containing research, molded agents, agent collections, garden bubbles and points, plus author and contributors.

```mermaid
sequenceDiagram
    actor A as Alice
    participant PA as projects.html (Alice)
    participant GIS as Google Identity Services
    participant D as Google Drive API
    participant PB as projects.html (Bob)
    actor B as Bob

    A->>PA: Connect Google Drive
    PA->>GIS: initTokenClient(scope: drive.file)
    GIS-->>PA: access token (1h)
    PA->>D: find or create folder "Octopi AI"
    A->>PA: Save project to Drive
    PA->>D: multipart upload alice.octopi.json (PATCH if exists)
    A->>PA: Share folder with bob@…
    PA->>D: permissions (role: writer)
    B->>PB: Connect Drive, Load a shared project…
    PB->>D: list JSON files in folder
    PB->>D: GET file?alt=media
    PB->>PB: importBundle(merge) → localStorage
    B->>PB: work, then Save project to Drive
```

Merge semantics (`importBundle(bundle, 'merge')`): records are unioned by `id`, newer `updated` wins; collections merge per agent; pod notes append unknown ids. Nothing already on this device is dropped: incoming items fill the room left under each cap, newest first, and the page says how many did not fit; contributors are unioned; your project name is kept unless it is still the default. `replace` adopts the file wholesale. Import also works from a downloaded `.octopi.json` without Drive.

Scope is `https://www.googleapis.com/auth/drive.file` — the app can only see files it created. Tokens live in page memory.

---

## Bridge API

`api/index.py` holds the bridge and limits JSON bodies to 180 kB. It runs in two places:

- **On your computer:** `server.py` extends it into a `ThreadingHTTPServer` on `127.0.0.1:8765`. It only accepts requests whose `Host`/`Origin` are the local preview, rejects `.py`/`.env`/dot-files, and can lend its environment keys.
- **On Vercel:** the file is a function, and `vercel.json` sends every `/api/<action>` to it. It only accepts requests from pages on its own `https` address, and never lends keys: every visitor uses their own.

| Method | Path | Body | Upstream | Notes |
| --- | --- | --- | --- | --- |
| GET | `/api/status` | — | — | `{navigator: bool, tavily: bool}` — whether the server can lend keys; always `false` on Vercel |
| POST | `/api/models` | `navigatorKey?` | `GET api.ai.it.ufl.edu/v1/models` | list of chat model ids |
| POST | `/api/search` | `query` (1–4000 chars), `tavilyKey?` | `POST api.tavily.com/search` | 6 results, basic depth, content ≤ 5000 chars |
| POST | `/api/extract` | `urls` (1–3 http/https), `tavilyKey?` | `POST api.tavily.com/extract` | raw content ≤ 12 000 chars each |
| POST | `/api/chat` | `model`, `messages` (1–20), `navigatorKey?` | `POST api.ai.it.ufl.edu/v1/chat/completions` | `max_tokens 1600`, `temperature .5` |
| POST | `/api/speech` | `text` (≤ 4000), `voice`, `speed` (.5–2), `navigatorKey?` | `POST api.ai.it.ufl.edu/v1/audio/speech` | model `kokoro`, MP3 ≤ 12 MB locally, 4.4 MB on Vercel |

Errors are normalised: provider HTTP errors → `502` with a generic message, unreachable → `502`, validation → `400`. Provider response bodies are never echoed to the browser.

### Deploying to Vercel

Import the repository in Vercel and deploy. `vercel.json` already selects the plain-site preset, so no build command, output folder or environment variable is needed. Visitors paste their own keys in **Connect NaviGator**.

---

## 3D scene

```mermaid
flowchart TB
    subgraph Renderer
        WG[WebGPURenderer<br/>fallback WebGL 2]
        TSL[TSL caustics · env map]
    end
    subgraph SceneGraph["Scene graph"]
        OCEAN[clay-ocean: trench, walls, lights]
        CREW[4 crew octopi + custom agents]
        PODS[Garden pods: 4 teams × 3 octopi]
        GRAPH[Knowledge graphs per pod<br/>nodes · links · shell]
        ORBS[Research orbs + source beads]
    end
    subgraph Overlays["DOM overlays"]
        LBL[gw-world-label per pod]
        SPEECH[agent-speech · gw-speech]
        ORBUI[research-orb buttons with source chips]
        HUD[travel panel · inspector · pilot HUD · scene menu]
    end
    WG --> SceneGraph
    SceneGraph -- project to screen each frame --> Overlays
    CAM[Camera framing<br/>setViewOffset between panels<br/>portrait lift on phones] --> WG
```

- **Renderer.** `WebGPURenderer` from `vendor/three/three.webgpu.min.js` (0.184.0); `renderMode` in the Scene menu reports *WebGPU reef* or *WebGL 2 reef*.
- **Octopi.** Built procedurally by `clay-rig.js` and `clay-agent.js`. Arms, eyelids and mouths move in the vertex shader, so dozens of octopi share one material and a phone can draw them. Each holds up to two items and keeps its other arms free. Grouped octopi look at whoever is talking. Custom agents from the workshop join the crew row.
- **Performance.** Still objects are merged, repeated ones are instanced, resolution adapts to the device, and scenes pause when they are off-screen or the tab is hidden.
- **Crew bubble.** The front crew is injected into `garden-world.js` as an extra team (`CREW` in `index.html`) with its own graph (`graphY 5.05`, `shellRadius 1.4`) that also retains saved live research.
- **Research orbs.** One orb per collection above an owner octopus; sources render as chips inside the orb (favicon or index) with matching beads on the sphere so nothing floats loose. A merge collapses beads into the orb.
- **Camera framing.** `frameBetweenPanels()` applies `camera.setViewOffset`: horizontally to centre the water between the desk and the chat on desktop, vertically to lift the crew above the composer on portrait phones.
- **Interaction.** `clay-grab.js` picks octopi, tools, pebbles and coral; empty-water drags orbit. Garden travel buttons and world labels `visit()` a pod; **Take control** pilots an octopus with WASD/arrows or the touch pad; Escape releases.

---

## Audio

- **Music** (`music.js`): reef and search loops, original to this project and generated by `python3 src/make_music.py` (needs numpy and ffmpeg). Starts after a permitted interaction, cross-tab handoff through `octopi-audio-owner`.
- **Water sounds** (`water-audio.js`): procedural swishes and bubble tones per octopus with stereo placement, distance attenuation and a six-voice cap; embedded frames follow the parent's state.
- **Speech** (`navigator-voice.js`): NaviGator Kokoro (`af_heart` default) through `/api/speech`; Listen buttons per message, optional auto-read of the selected pod. No browser TTS fallback.

All three live under one **♫ Sound** menu in the nav; the menu collapses to inline when a page has a single control.

---

## Navigation and responsive layout

```mermaid
flowchart LR
    subgraph Desktop["≥ 1101px"]
        N1[Brand · Home Demo Garden Projects Mold-an-Agent About · My octopi · ♫ Sound · account]
        S1[Garden pill top-left · Explore reef + ⚙ Scene top-right]
        O1[Desk overlay left · Chat overlay right · camera centred between]
    end
    subgraph Tablet["701–1100px"]
        N2[Brand · ♫ Sound · account · Explore ▾ menu]
    end
    subgraph Phone["≤ 700px"]
        N3[Brand · ♫ · avatar · Explore ▾ with My octopi inside]
        S3[Garden pill + ⚙ Scene docked in one top row<br/>Explore reef inside the menu]
        O3[Desk / Chat tabs · one panel at a time · ocean stays visible above]
        C3[Name-only pod labels · 2 research bubbles · lean composer]
    end
```

- `site-navigation.js` builds the bar once per page and applies `aria-current`. Same-origin page changes fade out over 160 ms (`page-leave`) and fade in on arrival (`page-enter`); `prefers-reduced-motion` disables the transitions.
- Phone-specific rules live in `unified-home.css` (`@media (max-width:700px)`), `garden-world.css` (`@media (max-width:800px)`) and `site-navigation.css` (`@media (max-width:800px)`).
- The welcome, account and projects pages share `flow.css`, written mobile-first.

---

## Configuration

`octopi-config.js` holds deployment defaults; `account.html` lets a user paste overrides that are stored in `octopi-config-v1`.

```js
export const DEFAULT_CONFIG = {
  firebase: null,          // {apiKey, authDomain, projectId, appId, …}
  googleClientId: '',      // OAuth 2.0 Web client ID with Drive API enabled
  driveFolderName: 'Octopi AI'
};
```

Firebase: enable **Anonymous** and **Google** under *Authentication → Sign-in method*; add your domain under *Authorized domains* (localhost is included by default).

Google Drive: create a *Web application* OAuth client in Google Cloud, enable the **Google Drive API**, and add your origin (for example `http://127.0.0.1:8765`) to *Authorized JavaScript origins*.

Provider keys: enter them in the research desk's **Connect NaviGator** dialog. They stay in tab memory unless **Remember these keys on this device** is ticked (stored unencrypted in `octopi-provider-keys-v1`; **Clear keys** removes them).

---

## Security and privacy

- The bridge accepts only requests from its own site (`Host`/`Origin`), forwards to fixed provider hosts, never logs, and redacts provider error bodies.
- No keys ship with the app. Browser-supplied keys travel only to the site's own bridge (`127.0.0.1:8765`, or the Vercel function on a deployed site) and onward to the matching provider. `server.py` uses its environment keys only when the request omits one; the Vercel function never uses any.
- Research questions, evidence and speech text are sent to NaviGator/Tavily and may consume provider credits. **Stop** cancels subsequent steps; requests already sent may still finish.
- `postMessage` handlers verify `origin` and `source` on both sides. External source links open with `rel="noopener noreferrer"`; only `http(s)` URLs are rendered as links.
- Drive access is limited to `drive.file`. Firebase and Google SDKs load only when configured.
- All persistent data is in this browser unless the user exports it or syncs to Drive.

---

## What is live and what is illustrative

| Live when connected | Illustrative / authored |
| --- | --- |
| Plan generation, web search, page extraction, perspectives, synthesis, citation bounding | Demo runs in the panel: scripted replies and example source cards; the Deep Research example uses real papers |
| Links, titles, authors and dates of the 43 papers in `demo.html` | The conversation in `demo.html` |
| Kokoro speech | Garden pod conversations, cross-pod introductions, graph *positions* (authored relationships, not embeddings) |
| Saved research, collections, pod contributions, project files, Drive sync | Starter collections in the reef |
| Firebase sign-in when configured | The animated mini-browser (represents activity, not a remote browser) |

AI-generated reports can contain mistakes. Open the sources, check citations and apply judgement before relying on a result.

---

## Verification

```bash
node --test tests/data.test.mjs      # merge, storage caps, papers, panel crews, file references
python -m unittest tests/test_bridge.py   # the provider bridge, locally and as the Vercel function
python server.py &                   # then, with Playwright installed:
node --test tests/browser.test.mjs   # every page on a phone, the clay shader, the panel modes, the demo
```

The browser tests run in headless Chromium with software WebGL 2 and an emulated iPhone 13. They check that each page loads without errors and fits the screen, that the panel modes and the demo finish, and that live runs send the right requests to a stand-in provider. They do not measure frame rate on real hardware, and WebGPU has not been tested there.

Not verified with credentials: live NaviGator/Tavily runs, Firebase sign-in against a real project, Google Drive round trips with a real client ID. The local server is a single-user preview, not a hosted multi-user service. The Vercel function was built and run with Vercel's own tools against stand-in providers, not on a live deployment.

---

## Repository layout

```
octopi/
├─ server.py                 Local static server, using the bridge below
├─ api/index.py              Provider bridge, and the Vercel function
├─ vercel.json               Vercel routing for /api
├─ index.html                The reef (home)
├─ welcome.html · account.html · projects.html · about.html · landing.html
├─ panel.html · panel.js · panel-crews.js · panel.css · panel-layout.js · unified-workspace.css
├─ demo.html · demo.js · demo.css · demo-data.js
├─ garden.html · garden.js · garden.css · garden-data.js · garden-scene.js · garden-world.js · garden-world.css · garden-preload.js · reef-scene.css
├─ workshop.html · workshop.js · workshop.css
├─ research-reef.js · research-store.js · agent-collections.js · agent-store.js
├─ project-files.js · octopi-account.js · octopi-config.js
├─ site-navigation.js · site-navigation.css · navigation.css · flow.css · home.css · unified-home.css
├─ clay-rig.js · clay-agent.js · clay-props.js · crew-looks.js · clay-lineup.js · clay-scene.js · clay-graph.js
├─ clay-grab.js · clay-tools.js · clay-contacts.js · clay-dynamics.js · clay-ocean.js · clay-texture.js · clay-interaction.css
├─ fidelity.js · octopus-control.js
├─ music.js · water-audio.js · navigator-voice.js
├─ src/assets/personas/      Original agent portraits
├─ src/make_music.py         Composes assets/bgm-reef.mp3 and assets/bgm-search.mp3
├─ assets/                   Music, imagery and rendered octopus portraits (assets/octopi)
├─ vendor/three/             Three.js 0.184.0 (MIT)
└─ tests/                    Node, Python and browser tests
```

Cache-busting is manual: stylesheet and module URLs carry `?v=` tokens that are bumped when a file changes.

---

Octopi AI is an interactive research prototype built on UF NaviGator. Experimental — AI output may be inaccurate; verify claims and citations.
