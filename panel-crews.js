// Who sits on the panel, what each round asks of them, and what the scripted demos say.
import {ANSWER, HARNESS, QUESTION, arxiv, papers, pods} from './demo-data.js';

const TINTS = [['#e7f2e9', '#b7d7bf'], ['#fbefdf', '#e5cfb2'], ['#f7e8ef', '#e1c0d0'], ['#e8edf4', '#c1cddd']];
// `seat` is the octopus on the home reef that speaks for this member.
const seats = (...people) => people.map(([image, name, lens], seat) => ({image, name, lens, seat, tint: TINTS[seat][0], border: TINTS[seat][1]}));
export const CREWS = {
  research: seats(['strategist', 'Strategist', 'Scope and evidence gaps'], ['investigator', 'Investigator', 'Source quality and findings'], ['synthesizer', 'Synthesizer', 'Connections and implications'], ['reviewer', 'Reviewer', 'Unsupported claims and limitations']),
  experts: seats(['researcher', 'Researcher', 'Evidence & uncertainty'], ['teacher', 'School Teacher', 'Classroom reality'], ['idesigner', 'Instructional Designer', 'Learning & accessibility'], ['leader', 'Education Leader', 'Strategy & resources']),
  documents: seats(['lead', 'Lead Editor', 'Structure and the final version'], ['copy', 'Copy Editor', 'Grammar, concision and voice, never facts'], ['fact', 'Fact Checker', 'Claims, names and numbers that need a source'], ['a11y', 'Audience & Accessibility', 'Plain language and whether readers can follow it']),
};

const ALL = [0, 1, 2, 3];
const round = (title, note, ask, who = ALL) => ({title, note, ask, who});
const REACT = 'React to the prior round, adding a concrete agreement, challenge or refinement.';
const NOTES = 'Give your suggested changes as a short list. Quote the words you would change and say what to change them to.';
export const EXPERT_ROUNDS = [
  round('PERSPECTIVES', 'Independent perspectives', 'Give an independent perspective.'),
  round('DISCUSSION', 'Compare perspectives', REACT),
  round('CHALLENGE', 'Challenge assumptions', REACT),
  round('REFINEMENT', 'Refine recommendations', REACT),
];
export const METHODS = {
  guided: {name: 'Guided Co-Write', rounds: [
    round('PLAN', 'The Lead Editor plans the edit', 'Say what this document should do, for whom, and what each specialist should look at.', [0]),
    round('NOTES', 'Specialists suggest changes', `Follow the Lead Editor’s plan. ${NOTES}`, [1, 2, 3]),
    round('DECIDE', 'The Lead Editor weighs the notes', 'Say which suggestions to take, which to leave, and why.', [0]),
  ]},
  parallel: {name: 'Parallel Review', rounds: [round('REVIEWS', 'Everyone reviews at once', `Review independently. ${NOTES}`)]},
  pipeline: {name: 'Pipeline', rounds: [
    round('STRUCTURE', 'Lead Editor', `Work on structure only. ${NOTES}`, [0]),
    round('FACTS', 'Fact Checker', `Build on the notes so far. ${NOTES}`, [2]),
    round('CLARITY', 'Copy Editor', `Build on the notes so far. ${NOTES}`, [1]),
    round('READERS', 'Audience & Accessibility', `Build on the notes so far. ${NOTES}`, [3]),
  ]},
  roundtable: {name: 'Roundtable', rounds: [round('OPENING', 'Everyone shares a view', NOTES), round('DEBATE', 'Settle the disagreements', 'React to the other editors. Say where you agree, where you would hold your ground, and why.')]},
};
export const RESEARCH_ROUNDS = [round('PERSPECTIVES', 'Evidence review', 'Give an independent perspective.')];
export const SOLO_ROUNDS = [round('ANSWER', 'One specialist answers', 'Answer the question directly in your own voice, then name what you are unsure about.', [0])];

const EXPERT_REPLIES = {
  researcher: ['I would start by defining the outcome we want to improve and checking the strength of evidence for the intended age group. This demo has not gathered evidence for your question.', 'Building on the classroom view, feasibility and effectiveness should be evaluated separately. A practical tool is not automatically an effective one.', 'A challenge for the panel: how would we distinguish a learning benefit from novelty or additional teacher attention?', 'My final recommendation is to document the baseline, uncertainties, and evaluation method before drawing conclusions.'],
  teacher: ['Before recommending a pilot, I would check the weekly preparation time, available devices, and what happens when the technology fails.', 'A short learning check would help. I would keep it small enough to fit inside an ordinary lesson.', 'My challenge is equal participation. Shared devices should not mean that some students spend the activity waiting.', 'I would start small, protect preparation time, and collect student feedback alongside the learning checks.'],
  idesigner: ['I would map the experience to a specific learning goal, include an accessible alternative, and decide how to measure understanding.', 'The workload concern suggests reusing one lesson structure rather than introducing a different activity every week.', 'We should check that the alternative activity supports the same goal, rather than treating accessibility as an afterthought.', 'I would pair each activity with a short comprehension check and offer equivalent ways to participate.'],
  leader: ['I would ask who owns the pilot, what it costs, and what evidence would justify continuing or stopping it.', 'I agree with setting a narrow scope. A named owner and a small pilot make it easier to surface problems early.', 'Before committing resources, I would want a stop condition and a plan for supporting teachers if the pilot grows.', 'I would approve a bounded exploration only after the goals, owner, resources, and review date are explicit.'],
};

// The Deep Research demo replays the reef demo's findings: real papers, scripted voices.
const findings = [...pods.map(pod => pod.finding), HARNESS];
const cited = [...new Set(findings.flatMap(finding => finding.papers))];
const cite = ids => ids.map(id => `[${cited.indexOf(id) + 1}]`).join(' ');
const years = cited.map(id => papers[id].date.slice(0, 4)).sort();
export const WORKED = {
  question: QUESTION,
  sources: cited.map(id => ({title: papers[id].title, url: arxiv(id), content: papers[id].says})),
  replies: {
    strategist: `I split the question into ${findings.length} parts: ${findings.map(finding => finding.title.toLowerCase()).join('; ')}.`,
    investigator: `I picked ${cited.length} papers, from ${years[0]} to ${years.at(-1)}. ${findings[2].text} ${cite(findings[2].papers)}`,
    synthesizer: ANSWER,
    reviewer: 'Every source here opens on arXiv. The summaries come from abstracts, so read the paper itself before you rely on a number.',
  },
  report: ['WORKED EXAMPLE: REAL PAPERS, SCRIPTED DISCUSSION', ANSWER, ...findings.map(finding => `${finding.title}\n${finding.text} ${cite(finding.papers)}`), `Sources\n${cited.map((id, i) => `[${i + 1}] ${papers[id].title} — ${arxiv(id)}`).join('\n')}`].join('\n\n'),
};

// Documents demo: simple checks the browser can really make on the visitor's own text.
const count = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const quote = text => `“${text.length > 90 ? `${text.slice(0, 88).trimEnd()}…` : text}”`;
export function draftNotes(text) {
  const words = text.split(/\s+/).filter(Boolean), paragraphs = text.split(/\n\s*\n/).filter(part => part.trim());
  const sentences = (text.match(/[^.!?\n]+(?:[.!?](?=\S)[^.!?\n]*)*[.!?]*/g) || []).map(part => part.trim()).filter(part => /\w/.test(part));
  const size = sentence => sentence.split(/\s+/).length, long = sentences.filter(sentence => size(sentence) > 25).sort((a, b) => size(b) - size(a));
  const claims = sentences.filter(sentence => /\d|\b(always|never|proven?|best|first|only|most|every|studies|research shows|experts)\b/i.test(sentence));
  const wordy = [...new Set((text.match(/\b(in order to|utili[sz]e|leverage|very|really|basically|due to the fact that|at this point in time|a number of)\b/gi) || []).map(word => word.toLowerCase()))];
  const vague = text.match(/\b(click here|read more|learn more)\b/i), heavy = paragraphs.filter(part => size(part) > 120), average = Math.round(words.length / Math.max(1, sentences.length));
  const notes = {
    lead: [`${count(words.length, 'word')} in ${count(paragraphs.length, 'paragraph')}. It opens with ${quote(sentences[0] || text)} Make sure a reader learns there who this is for and what you want from them.`,
      `Take the fact checks first: ${claims.length ? `${count(claims.length, 'sentence')} to source` : 'nothing obvious to source'}. Then the ${long.length ? count(long.length, 'long sentence') : 'wording'}. Your original stays as it is.`],
    copy: [long.length ? `${count(long.length, 'sentence')} over 25 words. Split this one first: ${quote(long[0])}` : `No sentence runs past 25 words, and the average is ${average}. That reads well.`,
      wordy.length ? `I would also trim ${wordy.map(word => `“${word}”`).join(', ')}.` : 'I found none of the filler words I look for.'],
    fact: [claims.length ? `${count(claims.length, 'sentence')} with a number or a strong claim. Start here: ${quote(claims[0])} What is the source?` : 'I found no numbers or absolute claims to check.',
      claims.length > 1 ? `Another to source: ${quote(claims[1])}` : 'Nothing more to source from me.'],
    a11y: [`${average} words per sentence on average. ${average > 20 ? 'Aim for 20 or fewer for a general audience.' : 'That suits a general audience.'} ${vague ? `Replace “${vague[0]}” with words that say where the link goes.` : ''}`.trim(),
      heavy.length ? `${count(heavy.length, 'paragraph')} over 120 words. Break ${heavy.length === 1 ? 'it' : 'them'} up or add a heading.` : 'Paragraphs are short enough to scan.'],
  };
  return notes;
}

export function demoReply(member, turn, mode, notes) {
  if (mode === 'research') return WORKED.replies[member.image];
  return mode === 'documents' ? notes[member.image][turn] : EXPERT_REPLIES[member.image][turn];
}
export function demoSummary(mode, crew, notes) {
  if (mode === 'research') return WORKED.report;
  if (mode === 'documents') return ['DEMO NOTES: CHECKS MADE IN YOUR BROWSER, NO AI', ...crew.map(member => `${member.name}\n${notes[member.image].join(' ')}`), 'Next step\nConnect NaviGator for full suggestions and a revised draft.'].join('\n\n');
  if (crew.length === 1) return `DEMO ANSWER — NOT A RESEARCHED ANSWER\n\n${EXPERT_REPLIES[crew[0].image][0]}\n\nEvidence gaps\nNo websites were searched in this demo. Connect NaviGator and Tavily to investigate your actual question.`;
  return `DEMO SUMMARY — NOT A RESEARCHED ANSWER\n\nDirect answer\nStart with a small, measurable exploration rather than assuming the proposed approach will work.\n\nPanel synthesis\nAgree on the learning goal, protect teacher preparation time, and provide equivalent ways to participate.\n\nTrade-offs\nA smaller pilot limits exposure and workload, but may not reveal whether an approach will scale.\n\nRecommended next step\nWrite a one-page pilot brief with an owner, available resources, baseline, and review date.\n\nEvidence gaps\nNo websites were searched in this demo. Connect NaviGator and Tavily to investigate your actual question.\n\nExpert contributions\n${crew.map(member => `${member.name}: ${member.lens.toLowerCase()}.`).join(' ')}`;
}
