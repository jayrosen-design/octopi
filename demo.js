// The research demo: directs a whole reef of octopi through a scripted conversation about real papers.
// Papers swim into each pod's bubble as they are cited, findings travel to the middle, and a cited report grows.
import * as THREE from 'three';
import {gardenScene} from './garden-scene.js';
import {gardenWorld} from './garden-world.js?v=5';
import {noteBead} from './clay-graph.js';
import {clayGrab} from './clay-grab.js?v=attached5';
import {coarse} from './clay-scene.js';
import {mountMusic, setMusicScene} from './music.js?v=claypods1';
import {LOOKS} from './crew-looks.js';
import {WORKED} from './panel-crews.js';
import {saveResearch} from './research-store.js?v=home3';
import {ANSWER, HARNESS, QUESTION, RETRIEVED, arxiv, crew, huggingFace, papers, pods, scholar} from './demo-data.js';

const $ = id => document.getElementById(id);
const el = (tag, text, cls) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; };
const hex = color => (typeof color === 'number' ? `#${color.toString(16).padStart(6, '0')}` : color);
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
mountMusic($('musicToggle'), 'reef');

// ---------- the cast ----------
const blankTeam = team => Object.assign(team, {nodes: [], links: [], added: [], talk: [], ideas: [], held: true});
for (const pod of pods) { blankTeam(pod).room = new Set(pod.lines.flatMap(line => line[2])).size + 1; }
blankTeam(crew).room = 9;
crew.crew = crew.crew.map(member => ({...LOOKS[member.id], ...member}));
const teams = [crew, ...pods];

// ---------- the timeline ----------
// One beat is one spoken line, or one finding on its way to the middle of the reef.
const chapters = [
  {team: crew, name: 'The question', short: 'Question', lines: crew.opening},
  ...pods.map(pod => ({team: pod, name: pod.name, short: pod.short, lines: pod.lines, finding: pod.finding})),
  {team: crew, name: 'The answer', short: 'Answer', lines: crew.closing, last: true},
];
const beats = chapters.flatMap((chapter, c) => [
  ...chapter.lines.map(([who, text, cites], i) => ({chapter: c, team: chapter.team, who: chapter.team.crew[who], text, cites, first: i === 0, shot: i})),
  ...(chapter.finding ? [{chapter: c, team: chapter.team, finding: chapter.finding, cites: chapter.finding.papers}] : []),
]);
const podOf = id => pods.find(pod => pod.lines.some(line => line[2].includes(id))) || crew;
const reading = beat => (beat.finding ? 7.5 : Math.max(4.5, 1.6 + beat.text.length / 17));

// ---------- the scene ----------
const portrait = () => innerWidth / innerHeight < 1 || innerWidth <= 800;
const wide = () => (portrait() ? {position: [3, 30, 52], target: [0, 1, -6]} : {position: [9, 17, 37], target: [0, 3, -5]});
const world = await gardenScene($('world'), wide());
const {scene, camera, controls, renderer} = world;
controls.maxDistance = 90;
// The part of the screen the notes and the player leave free; speech stays inside it and the camera centers on it.
const free = {left: 12, top: 90, right: innerWidth - 12, bottom: innerHeight - 90};
function frame() {
  const panel = $('panel').getBoundingClientRect(), player = document.querySelector('.demo-player').getBoundingClientRect(), side = !portrait();
  Object.assign(free, {left: 12, top: side ? 96 : 150, right: (side ? panel.left : innerWidth) - 12, bottom: (side ? innerHeight : panel.top) - player.height - 34});
  const top = side ? 80 : 66, x = (free.left + free.right) / 2, y = (top + free.bottom) / 2;
  camera.setViewOffset(innerWidth, innerHeight, innerWidth / 2 - x, innerHeight / 2 - y, innerWidth, innerHeight);
}
const garden = gardenWorld({
  scene, camera, controls, canvas: renderer.domElement, host: document.body, teams,
  metrics: {labelLift: 2.9, speechLift: 2.95, bubbles: coarse ? 60 : 140},
  directed: {onPick, free: () => free}, obstacles: [document.querySelector('.demo-title')],
});
const grab = clayGrab({scene, camera, controls, canvas: renderer.domElement, objects: [...world.movable, ...garden.grabObjects], bounds: 34, floor: 0, onDrop() {}, onTap: root => { if (root.userData.team) onPick(root.userData.team); return true; }, status() {}, onPickup() {}});
garden.setGrab(grab);

// ---------- papers and findings that swim ----------
const swimming = [];
function swim(color, size, from, to, seconds, arrive) {
  if (still || !playing) { arrive(); return; }
  const bead = noteBead(size, color), middle = from.clone().lerp(to, 0.5).setY(Math.max(from.y, to.y) + 4);
  bead.userData.glow = 1; bead.position.copy(from); scene.add(bead);
  swimming.push({bead, curve: new THREE.QuadraticBezierCurve3(from, middle, to), seconds, elapsed: 0, arrive});
}
function finishSwimming() { for (const s of swimming.splice(0)) { scene.remove(s.bead); s.arrive(); } }
const bubbleAt = team => garden.bubbleOf(team).position.clone();
// Bead size follows citations on a log scale: 0 is small, 25,000 is about twice as wide.
const paperNode = id => ({id, title: papers[id].short, type: 'paper', weight: 0.78 + Math.log10((papers[id].cites || 0) + 1) * 0.17, origin: 'arXiv', note: papers[id].says, url: arxiv(id)});
const papersOf = pod => [...new Set(pod.lines.flatMap(line => line[2]))];
function addPaper(team, id) { if (!team.nodes.some(node => node.id === id)) garden.addNode(team, paperNode(id)); }
// Each cited paper is tied to the one discussed before it, so the graph follows the conversation.
const threads = (team, until) => { const cited = until.filter(beat => beat.team === team && !beat.finding).flatMap(beat => beat.cites); return cited.slice(1).map((id, i) => [cited[i], id]); };
function tie(team, pairs) { team.links = pairs.map(pair => pair.map(id => team.nodes.findIndex(node => node.id === id))).filter(([a, b]) => a >= 0 && b >= 0); garden.rebuild(team); }
const DEAL = 1; // the opening line on which the Investigator hands every pod its papers
function deal() {
  crew.nodes.length = 0; garden.rebuild(crew);
  pods.forEach((pod, p) => papersOf(pod).forEach((id, i) => swim('#ffd27a', 0.24, bubbleAt(crew), bubbleAt(pod), 1.5 + i * 0.32 + p * 0.12, () => addPaper(pod, id))));
}
const findingNode = pod => ({id: `${pod.id}-finding`, title: pod.finding.title, type: 'finding', origin: pod.name, note: pod.finding.text});
const answerNode = pod => ({id: pod.id, title: pod.finding.title, type: 'finding', color: pod.color, origin: pod.name, note: pod.finding.text});
// A finding hangs on the papers behind it; in the middle, the findings form a ring.
const findingLinks = team => (team === crew ? crew.nodes.filter(node => node.type === 'finding').map((node, i, ring) => [node.id, ring[(i + 1) % ring.length].id]).filter(([a, b]) => a !== b) : team.finding.papers.map(id => [`${team.id}-finding`, id]));
function addFinding(pod) {
  if (!pod.nodes.some(node => node.type === 'finding')) garden.addNode(pod, findingNode(pod));
  if (!crew.nodes.some(node => node.id === pod.id)) garden.addNode(crew, answerNode(pod));
  for (const team of [pod, crew]) tie(team, [...threads(team, beats.slice(0, now + 1)), ...findingLinks(team)]);
}

// ---------- the director ----------
let now = -1, left = 0, playing = false, speed = 1, following = true, finished = false;
const spot = new THREE.Vector3();
function shoot(beat) {
  document.body.classList.toggle('focused', !beat.finding);
  if (!following) return;
  const {team} = beat, tall = portrait(), at = (x, y, z) => new THREE.Vector3(team.x + x, y, team.z + z), time = still ? 0.01 : 2.2;
  if (beat.finding) { garden.look(null, new THREE.Vector3(...wide().target), new THREE.Vector3(...wide().position), still ? 0.01 : 2.6); return; }
  const big = team === crew, back = (big ? 1.3 : 1) * (tall ? 1.35 : 1), side = team.x > 4 ? -1 : 1;
  // Each line gets its own angle: the whole pod, then closer from either side.
  const shots = [[3 * side, 6.4, 15], [-5 * side, 5.4, 13.2], [5.5 * side, 7.6, 13]], [x, y, z] = shots[beat.shot % 3];
  garden.look(team, at(0, big ? 4.7 : 4, 0), at(x * back, y * (big ? 1.15 : 1), z * back), time);
}
function say(beat) {
  const {team, cites} = beat;
  if (beat.finding) {
    const arrive = () => { addFinding(team); renderReport(); };
    swim(team.color, 0.42, bubbleAt(team), bubbleAt(crew), 3.4, arrive);
  } else {
    garden.direct(team, beat.who.name, beat.text, true);
    if (now === DEAL) deal();
    if (cites.length) {
      cites.forEach((id, i) => { if (team === crew) swim('#ffd27a', 0.3, spot.copy(bubbleAt(crew)).add({x: i ? 9 : -9, y: 8, z: 6}).clone(), bubbleAt(crew), 1.6 + i * 0.5, () => { addPaper(crew, id); garden.light(crew, cites); }); });
      tie(team, [...threads(team, beats.slice(0, now + 1)), ...findingLinks(team)]);
    }
  }
  garden.light(beat.finding ? crew : team, cites);
}
// Everything up to a beat, without the show: used when jumping.
function rebuildUntil(index) {
  finishSwimming();
  for (const team of teams) { team.nodes.length = team.links.length = 0; }
  $('chat').replaceChildren();
  if (index > DEAL) for (const pod of pods) pod.nodes.push(...papersOf(pod).map(paperNode)); else crew.nodes.push(...pods.flatMap(papersOf).map(paperNode));
  beats.slice(0, index).forEach(beat => {
    const {team, finding, cites} = beat;
    if (finding) { team.nodes.push(findingNode(team)); crew.nodes.push(answerNode(team)); }
    else if (team === crew) crew.nodes.push(...cites.map(paperNode));
    log(beat);
  });
  for (const team of teams) tie(team, [...threads(team, beats.slice(0, index)), ...findingLinks(team)]);
}
function go(index, jump = false) {
  if (index >= beats.length) { finish(); return; }
  index = Math.max(0, index);
  if (jump || index !== now + 1) rebuildUntil(index); else finishSwimming();
  const beat = beats[index], chapter = chapters[beat.chapter];
  now = index; left = reading(beat); finished = false;
  $('chapterName').textContent = beat.chapter ? chapter.name : QUESTION;
  $('chapterTopic').textContent = beat.finding ? `Finding: ${beat.finding.title}` : beat.chapter ? (chapter.last ? QUESTION : beat.team.topic) : 'Six teams of clay octopi work it out together.';
  shoot(beat); say(beat); log(beat); showCiting(beat); renderChapters(); renderReport();
}
function finish() {
  finished = true; setPlaying(false); now = beats.length - 1;
  crew.talking = false;
  if (following) garden.look(null, new THREE.Vector3(...wide().target), new THREE.Vector3(...wide().position), still ? 0.01 : 3);
  $('chapterTopic').textContent = 'The report is ready. Tap any pod or paper to explore.';
  $('play').textContent = 'Replay';
  renderChapters(); renderReport(); showTab('report');
}
function setPlaying(on) {
  playing = on;
  $('play').textContent = on ? 'Pause' : finished ? 'Replay' : 'Play';
  controls.autoRotate = on && !still;
}
function follow(on) { following = on; $('follow').hidden = on; if (on && now >= 0) shoot(beats[now]); }

$('play').onclick = () => { if (finished) { go(0, true); setPlaying(true); } else setPlaying(!playing); };
$('next').onclick = () => go(now + 1);
$('previous').onclick = () => go(now - 1);
$('speed').onclick = () => { speed = speed === 1 ? 1.5 : speed === 1.5 ? 2 : 1; $('speed').textContent = `${speed}×`; $('speed').setAttribute('aria-label', `${speed}× playback speed`); };
$('follow').onclick = () => follow(true);
controls.autoRotateSpeed = 0.35;
controls.addEventListener('start', () => { following = false; $('follow').hidden = false; });
addEventListener('keydown', e => {
  if (e.target.closest('button,a,select,[role=tabpanel]') || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key === ' ') { e.preventDefault(); $('play').click(); } else if (e.key === 'ArrowRight') $('next').click(); else if (e.key === 'ArrowLeft') $('previous').click();
});
// Tapping a pod visits it; tapping a paper opens its card. The tour waits meanwhile.
function onPick(team, node) {
  setPlaying(false);
  if (node && papers[node.id]) { openPaper(node.id); return; }
  if (node) { showTab('report'); return; }
  const chapter = chapters.findIndex(c => c.team === team && !(c.last && now < beats.length - crew.closing.length));
  follow(true);
  if (team !== crew && chapter !== beats[now].chapter) go(beats.findIndex(beat => beat.chapter === chapter), true); else shoot({team, shot: 0});
}

// ---------- notes: chat, papers, report ----------
const tabs = ['chat', 'papers', 'report'];
function showTab(name, focus) {
  for (const tab of tabs) { const on = tab === name; $(`tab-${tab}`).setAttribute('aria-selected', on); $(`tab-${tab}`).tabIndex = on ? 0 : -1; $(`pane-${tab}`).hidden = !on; }
  if (focus) $(`tab-${name}`).focus();
  fold(false);
}
tabs.forEach((name, i) => {
  $(`tab-${name}`).onclick = () => showTab(name);
  $(`tab-${name}`).onkeydown = e => { const step = {ArrowRight: 1, ArrowLeft: -1}[e.key]; if (step) { e.stopPropagation(); showTab(tabs[(i + step + tabs.length) % tabs.length], true); } };
});
function fold(folded) { document.body.classList.toggle('folded', folded); $('fold').setAttribute('aria-expanded', !folded); $('foldText').textContent = folded ? 'Chat, papers and report' : 'Back to the reef'; const pane = $('pane-chat'); pane.scrollTop = pane.scrollHeight; }
$('fold').onclick = () => fold(!document.body.classList.contains('folded'));

function citeButtons(ids) {
  const box = el('div', null, 'demo-cites');
  for (const id of ids) { const b = el('button', papers[id].short); b.type = 'button'; b.onclick = () => { setPlaying(false); openPaper(id); }; box.append(b); }
  return box;
}
function log(beat) {
  const list = $('chat'), pane = $('pane-chat'), stick = pane.scrollHeight - pane.scrollTop - pane.clientHeight < 120;
  if (beat.first) list.append(el('h2', chapters[beat.chapter].name));
  const row = el('article', null, 'demo-line'), face = el('i'), box = el('div');
  face.style.setProperty('--clay', hex(beat.finding ? beat.team.color : beat.who.color)); face.setAttribute('aria-hidden', 'true');
  if (beat.finding) box.append(el('b', `${beat.team.name} found: ${beat.finding.title}`), el('p', beat.finding.text));
  else { const name = el('b', `${beat.who.name} `); name.append(el('small', beat.who.role)); box.append(name, el('p', beat.text)); }
  if (beat.cites.length) box.append(citeButtons(beat.cites));
  row.append(face, box); list.append(row);
  if (stick) pane.scrollTop = pane.scrollHeight;
}
const cited = ({cites}) => (cites === undefined ? 'citation count not available' : cites ? `${cites.toLocaleString('en-US')} citation${cites === 1 ? '' : 's'}` : 'not cited yet');
function showCiting(beat) {
  const box = $('now'); box.replaceChildren(); box.hidden = !beat.cites.length;
  if (beat.finding) { box.hidden = true; return; }
  beat.cites.forEach((id, i) => { const paper = papers[id], a = el('a'); a.href = arxiv(id); a.target = '_blank'; a.rel = 'noopener noreferrer'; a.style.animationDelay = `${i * 0.15}s`; a.append(el('b', paper.short), el('span', `${paper.by}, ${paper.date.slice(0, 4)}${paper.cites ? ` · ${cited(paper)}` : ''} ↗`)); a.setAttribute('aria-label', `${a.textContent}, opens on arXiv`); box.append(a); });
  frame();
}

const day = date => new Date(`${date}T12:00`).toLocaleDateString('en-US', {year: 'numeric', month: 'short', day: 'numeric'});
const arrival = [...new Set(beats.flatMap(beat => beat.cites))];
function renderPapers() {
  const order = $('sort').value, ids = [...arrival];
  if (order === 'new') ids.sort((a, b) => papers[b].date.localeCompare(papers[a].date));
  if (order === 'likes') ids.sort((a, b) => papers[b].likes - papers[a].likes);
  if (order === 'cites') ids.sort((a, b) => (papers[b].cites ?? -1) - (papers[a].cites ?? -1));
  $('paperList').replaceChildren(...ids.map(id => {
    const paper = papers[id], li = el('li'), links = el('div', null, 'demo-links');
    li.id = `paper-${id}`; li.style.setProperty('--tone', podOf(id).color); li.tabIndex = -1;
    for (const [label, href] of [['arXiv', arxiv(id)], ['Hugging Face', huggingFace(id)], ['Google Scholar', scholar(paper)]]) { const a = el('a', `${label} ↗`); a.setAttribute('aria-label', `${label} ↗: ${paper.title}`); a.href = href; a.target = '_blank'; a.rel = 'noopener noreferrer'; links.append(a); }
    li.append(el('h3', paper.title), el('small', `${paper.by} · ${day(paper.date)} · ${cited(paper)} · ${paper.likes} upvote${paper.likes === 1 ? '' : 's'} on Hugging Face`), el('p', paper.says), links);
    return li;
  }));
}
$('paperNote').textContent = `${arrival.length} papers. Summaries come from each paper’s abstract. Citations are from Semantic Scholar and upvotes from Hugging Face, both read on ${day(RETRIEVED)}.`;
$('sort').onchange = renderPapers;
function openPaper(id) {
  showTab('papers');
  for (const li of $('paperList').children) li.classList.toggle('lit', li.id === `paper-${id}`);
  const card = $(`paper-${id}`); card.scrollIntoView({block: 'center', behavior: still ? 'auto' : 'smooth'}); card.focus({preventScroll: true});
}

const found = () => pods.filter(pod => crew.nodes.some(node => node.id === pod.id));
const reported = () => [...new Set([...found().flatMap(pod => pod.finding.papers), ...(finished ? HARNESS.papers : [])])];
function renderReport() {
  const report = $('report'), sources = reported(), parts = [el('h2', QUESTION)];
  if (finished) parts.push(el('p', ANSWER, 'demo-answer'));
  for (const finding of [...found().map(pod => pod.finding), ...(finished ? [HARNESS] : [])]) {
    const text = el('p', `${finding.text} `);
    text.append(el('small', finding.papers.map(id => `[${sources.indexOf(id) + 1}]`).join(' ')));
    parts.push(el('h3', finding.title), text);
  }
  if (!finished) parts.push(el('p', found().length ? `${found().length} of ${pods.length} findings are in. The rest arrive as the pods finish.` : 'The report grows here as each pod sends its finding to the middle of the reef.', 'demo-wait'));
  if (sources.length) {
    const list = el('ol');
    for (const id of sources) { const li = el('li'), a = el('a', papers[id].title); a.href = arxiv(id); a.target = '_blank'; a.rel = 'noopener noreferrer'; li.append(`${papers[id].by} (${papers[id].date.slice(0, 4)}). `, a); list.append(li); }
    parts.push(el('h3', 'Sources'), list);
  }
  report.replaceChildren(...parts);
  for (const id of ['copyReport', 'saveReport']) $(id).hidden = !finished;
}
function markdown() {
  const sources = reported(), cite = ids => ids.map(id => `[${sources.indexOf(id) + 1}](${arxiv(id)})`).join(' ');
  return [`# ${QUESTION}`, '', ANSWER, '', ...[...pods.map(pod => pod.finding), HARNESS].flatMap(finding => [`## ${finding.title}`, '', `${finding.text} ${cite(finding.papers)}`, '']), '## Sources', '', ...sources.map((id, i) => `${i + 1}. ${papers[id].by} (${papers[id].date.slice(0, 4)}). [${papers[id].title}](${arxiv(id)})`), '', '_From the Octopi AI reef demo: a scripted conversation over real papers._'].join('\n');
}
$('copyReport').onclick = async () => { try { await navigator.clipboard.writeText(markdown()); $('reportStatus').textContent = 'Copied.'; } catch { $('reportStatus').textContent = 'The browser did not allow copying. Select the text above instead.'; } };
$('saveReport').onclick = () => {
  const saved = saveResearch({id: 'reef-demo', kind: 'Demo research', mode: 'research', title: QUESTION, question: QUESTION, summary: WORKED.report, completed: true, sources: WORKED.sources});
  const status = $('reportStatus');
  if (!saved) { status.textContent = 'This browser is not storing data, so the report was not saved. Copy it instead.'; return; }
  const link = el('a', 'Open your projects'); link.href = 'projects.html';
  status.replaceChildren('Saved. ', link);
};

function renderChapters() {
  const at = beats[Math.max(now, 0)].chapter;
  [...$('chapters').children].forEach((b, c) => {
    const mine = beats.map((beat, i) => (beat.chapter === c ? i : -1)).filter(i => i >= 0);
    b.style.setProperty('--done', finished ? 1 : THREE.MathUtils.clamp((now - mine[0] + 1) / mine.length, 0, 1));
    if (c === at) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
  });
}
chapters.forEach((chapter, c) => { const b = el('button', chapter.short); b.type = 'button'; b.dataset.number = c + 1; b.setAttribute('aria-label', `${chapter.short}, chapter ${c + 1}: ${chapter.name}`); b.title = chapter.name; b.style.setProperty('--tone', chapter.team.color); b.onclick = () => { follow(true); go(beats.findIndex(beat => beat.chapter === c), true); setPlaying(true); }; $('chapters').append(b); });

// ---------- run ----------
fold(portrait()); // phones start with the whole screen for the reef
renderPapers(); renderReport(); frame();
addEventListener('resize', frame);
new ResizeObserver(frame).observe($('panel'));
new ResizeObserver(frame).observe(document.querySelector('.demo-player'));
setMusicScene('reef');
const asked = pods.findIndex(pod => pod.id === location.hash.slice(1));
go(asked < 0 ? 0 : beats.findIndex(beat => beat.chapter === asked + 1), asked >= 0);
setPlaying(true);
let ready = false;
world.run((time, dt) => {
  // Pods the camera is not on keep talking among themselves.
  pods.forEach((pod, i) => { if (pod === beats[now].team && !beats[now].finding) return; const beat = time / 3.4 + i * 0.37; pod.speaker = pod.crew[Math.floor(beat) % 3].name; pod.talking = beat % 1 < 0.6; });
  if (playing) {
    left -= dt * speed;
    const beat = beats[now];
    if (!beat.finding) beat.team.talking = left > 1.2;
    if (left <= 0) go(now + 1);
  }
  for (const s of [...swimming]) {
    s.elapsed += dt * speed;
    const t = Math.min(1, s.elapsed / s.seconds);
    s.curve.getPoint(t * t * (3 - 2 * t), s.bead.position);
    if (t === 1) { swimming.splice(swimming.indexOf(s), 1); scene.remove(s.bead); s.arrive(); }
  }
  grab.update(dt);
  garden.update(time, dt);
  if (!ready) { ready = true; requestAnimationFrame(() => $('loading').classList.add('done')); }
});
