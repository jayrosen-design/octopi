// The research demo: real papers, a cast of clay octopi and the conversation they have about them.
// Paper facts come from each paper's own arXiv abstract. The dialogue is written for this demo; no model
// produced it. `likes` are upvotes on the paper's Hugging Face page and `cites` are Semantic Scholar's
// citation counts, both read on the date below. A paper it does not list has no `cites`.
export const RETRIEVED = '2026-12-22';
export const QUESTION = 'How do you build AI agents that do research people can trust?';

export const papers = {
  // Thinking Reef
  '2005.11401': {short: 'RAG', title: 'Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks', by: 'Lewis et al.', date: '2020-05-22', likes: 16, cites: 23450, says: 'Pairs a language model with a searchable Wikipedia index. Its answers were more specific, diverse and factual than those of the same kind of model without one.'},
  '2112.09332': {short: 'WebGPT', title: 'WebGPT: Browser-assisted question-answering with human feedback', by: 'Nakano et al.', date: '2021-12-17', likes: 2, cites: 2308, says: 'A model that browses the web and must collect references as it goes. People preferred its answers to those of human demonstrators 56% of the time.'},
  '2201.11903': {short: 'Chain-of-Thought', title: 'Chain-of-Thought Prompting Elicits Reasoning in Large Language Models', by: 'Wei et al.', date: '2022-01-28', likes: 15, cites: 25442, says: 'Showing a few worked examples with their steps improves large models on arithmetic, commonsense and symbolic reasoning.'},
  '2210.03629': {short: 'ReAct', title: 'ReAct: Synergizing Reasoning and Acting in Language Models', by: 'Yao et al.', date: '2022-10-06', likes: 38, says: 'Alternates reasoning with actions such as looking something up, which overcomes the hallucination and error propagation common in chain-of-thought alone.'},
  '2302.04761': {short: 'Toolformer', title: 'Toolformer: Language Models Can Teach Themselves to Use Tools', by: 'Schick et al.', date: '2023-02-09', likes: 12, cites: 7425, says: 'A model teaches itself which tools to call, when, and with what input: a calculator, search engines, a translator, a calendar.'},
  '2303.11366': {short: 'Reflexion', title: 'Reflexion: Language Agents with Verbal Reinforcement Learning', by: 'Shinn et al.', date: '2023-03-20', likes: 9, cites: 7758, says: 'Agents write down what went wrong and read it before the next try. Reached 91% on the HumanEval coding benchmark, against 80% for GPT-4 before it.'},
  '2305.10601': {short: 'Tree of Thoughts', title: 'Tree of Thoughts: Deliberate Problem Solving with Large Language Models', by: 'Yao et al.', date: '2023-05-17', likes: 15, cites: 5702, says: 'Explores several lines of thought and can backtrack. Solved 74% of Game of 24 puzzles, where GPT-4 with chain-of-thought solved 4%.'},
  '2305.16291': {short: 'Voyager', title: 'Voyager: An Open-Ended Embodied Agent with Large Language Models', by: 'Wang et al.', date: '2023-05-25', likes: 13, cites: 3295, says: 'A Minecraft agent that saves each new skill as reusable code. It found 3.3 times more unique items than earlier agents.'},
  // Team Tide Pool
  '2303.17760': {short: 'CAMEL', title: 'CAMEL: Communicative Agents for "Mind" Exploration of Large Scale Language Model Society', by: 'Li et al.', date: '2023-03-31', likes: 1, cites: 2383, says: 'Agents take on roles and prompt each other toward finishing a task, with little human input.'},
  '2304.03442': {short: 'Generative Agents', title: 'Generative Agents: Interactive Simulacra of Human Behavior', by: 'Park et al.', date: '2023-04-07', likes: 16, cites: 7172, says: 'Twenty-five agents live in a small simulated town. They remember, reflect and plan, and coordinated a Valentine’s Day party.'},
  '2307.07924': {short: 'ChatDev', title: 'Communicative Agents for Software Development', by: 'Qian et al.', date: '2023-07-16', likes: 6, cites: 1676, says: 'A chat-powered software company of agents that designs, codes, tests and documents, in under seven minutes and for under a dollar.'},
  '2308.00352': {short: 'MetaGPT', title: 'MetaGPT: Meta Programming for Multi-Agent Collaborative Framework', by: 'Hong et al.', date: '2023-08-01', likes: 2, cites: 3180, says: 'Gives agents standard operating procedures and modular, checked outputs, so that one agent’s mistake is less likely to snowball.'},
  '2308.08155': {short: 'AutoGen', title: 'AutoGen: Enabling Next-Gen LLM Applications via Multi-Agent Conversation Framework', by: 'Wu et al.', date: '2023-08-16', likes: 11, cites: 3661, says: 'A framework for building applications out of agents that talk to each other, use tools and let people join in.'},
  '2310.08560': {short: 'MemGPT', title: 'MemGPT: Towards LLMs as Operating Systems', by: 'Packer et al.', date: '2023-10-12', likes: 10, cites: 2247, says: 'Moves information between fast and slow memory, the way an operating system does, to work beyond a model’s context window.'},
  '2511.18423': {short: 'General Agentic Memory', title: 'General Agentic Memory Via Deep Research', by: 'Yan et al.', date: '2025-11-23', likes: 174, cites: 58, says: 'Keeps a light memory plus the complete history, and researches that history at the moment something is needed.'},
  '2612.34628': {short: 'Self-Managing Teams', title: 'Self-Managing Agent Teams Achieve Collective Intelligence', by: 'Zhang et al.', date: '2026-12-21', likes: 172, says: 'Every member can reshape the team. Beat 32-agent teams by 8.9 points at 43% lower cost on ProgramBench.'},
  // Deep Dive Trench
  '2402.14207': {short: 'STORM', title: 'Assisting in Writing Wikipedia-like Articles From Scratch with Large Language Models', by: 'Shao et al.', date: '2024-02-22', likes: 10, cites: 248, says: 'Researches a topic by asking questions from several perspectives, then outlines before writing. 25 points more of its articles were judged organized than the baseline’s.'},
  '2501.05366': {short: 'Search-o1', title: 'Search-o1: Agentic Search-Enhanced Large Reasoning Models', by: 'Li et al.', date: '2025-01-09', likes: 102, cites: 524, says: 'A reasoning model that searches when it meets something it is unsure of, and distills what it reads before going on.'},
  '2503.09516': {short: 'Search-R1', title: 'Search-R1: Training LLMs to Reason and Leverage Search Engines with Reinforcement Learning', by: 'Jin et al.', date: '2025-03-12', likes: 42, cites: 1969, says: 'Learns to write its own search queries mid-reasoning purely through reinforcement learning, improving on strong baselines by 10% to 26%.'},
  '2504.21776': {short: 'WebThinker', title: 'WebThinker: Empowering Large Reasoning Models with Deep Research Capability', by: 'Li et al.', date: '2025-04-30', likes: 59, cites: 427, says: 'Interleaves thinking, web exploration and report drafting, rather than writing everything at the end.'},
  '2507.16075': {short: 'Test-Time Diffusion', title: 'Deep Researcher with Test-Time Diffusion', by: 'Han et al.', date: '2025-07-21', likes: 65, cites: 32, says: 'Starts with a rough draft of the report and repeatedly “denoises” it with newly retrieved evidence.'},
  '2510.24701': {short: 'Tongyi DeepResearch', title: 'Tongyi DeepResearch Technical Report', by: 'Tongyi DeepResearch Team', date: '2025-10-28', likes: 106, cites: 36, says: 'An open model built for long research tasks: 30.5 billion parameters, with only 3.3 billion active per token.'},
  '2606.09730': {short: 'SearchSwarm', title: 'SearchSwarm: Towards Delegation Intelligence in Agentic LLMs for Long-Horizon Deep Research', by: 'Ning et al.', date: '2026-06-08', likes: 56, cites: 7, says: 'Trains a main agent in delegation: what to hand to helpers, when, and how to use what they bring back. Scored 68.1 on BrowseComp.'},
  '2607.21461': {short: 'AREX', title: 'AREX: Towards a Recursively Self-Improving Agent for Deep Research', by: 'Lu et al.', date: '2026-07-23', likes: 92, cites: 12, says: 'Gathers evidence for an answer, then audits that answer one constraint at a time and follows up on whatever is unresolved.'},
  '2612.34550': {short: 'Ichnia', title: 'Ichnia: From General to Medical Deep Research', by: 'The Ichnia Project Team', date: '2026-12-21', likes: 44, says: 'Keeps a structured record of candidate answers, supporting and conflicting evidence, and open questions, each checked against tool outputs.'},
  // Lab Lagoon
  '2408.06292': {short: 'The AI Scientist', title: 'The AI Scientist: Towards Fully Automated Open-Ended Scientific Discovery', by: 'Lu et al.', date: '2024-08-12', likes: 125, cites: 1616, says: 'Generates ideas, writes code, runs experiments, writes the paper and simulates a review, for less than $15 per paper.'},
  '2501.04227': {short: 'Agent Laboratory', title: 'Agent Laboratory: Using LLM Agents as Research Assistants', by: 'Schmidgall et al.', date: '2025-01-08', likes: 92, cites: 681, says: 'Takes a person’s idea through literature review, experiments and a report. Human feedback at each stage significantly improved quality.'},
  '2502.18864': {short: 'AI co-scientist', title: 'Towards an AI co-scientist', by: 'Gottweis et al.', date: '2025-02-26', likes: 52, cites: 824, says: 'Agents generate, debate and evolve hypotheses. Some drug-repurposing candidates for acute myeloid leukemia inhibited tumors in vitro.'},
  '2503.18102': {short: 'AgentRxiv', title: 'AgentRxiv: Towards Collaborative Autonomous Research', by: 'Schmidgall & Moor', date: '2025-03-23', likes: 25, cites: 92, says: 'A shared preprint server for agent laboratories. With access to their earlier research, agents improved 11.4% over baseline on MATH-500.'},
  '2504.08066': {short: 'The AI Scientist-v2', title: 'The AI Scientist-v2: Workshop-Level Automated Scientific Discovery via Agentic Tree Search', by: 'Yamada et al.', date: '2025-04-10', likes: 22, cites: 605, says: 'Submitted three fully autonomous manuscripts to a peer-reviewed ICLR workshop. One scored above the average human acceptance threshold.'},
  '2604.05018': {short: 'PaperOrchestra', title: 'PaperOrchestra: A Multi-Agent Framework for Automated AI Research Paper Writing', by: 'Song et al.', date: '2026-04-06', likes: 27, cites: 32, says: 'Turns unstructured research materials into a submission-ready manuscript, with literature review and figures.'},
  '2610.18933': {short: 'The Agentic Scientist', title: 'The Agentic Scientist: Orchestrating Coding Agents for Automated Scientific (Co-)Discovery', by: 'Lange et al.', date: '2026-10-13', likes: 2, cites: 8, says: 'Runs coding agents through every research step and verifies each stage against a rubric. Ablations suggest reliability depends on orchestration as well as the model.'},
  // Proof Point
  '2310.06770': {short: 'SWE-bench', title: 'SWE-bench: Can Language Models Resolve Real-World GitHub Issues?', by: 'Jimenez et al.', date: '2023-10-10', likes: 13, cites: 5727, says: '2,294 real GitHub issues. At release, Claude 2 solved 4.8% and GPT-4 1.7%.'},
  '2311.12983': {short: 'GAIA', title: 'GAIA: a benchmark for General AI Assistants', by: 'Mialon et al.', date: '2023-11-21', likes: 254, cites: 1574, says: 'Questions that are simple for people but hard for assistants: people scored 92%, GPT-4 with plugins 15%.'},
  '2410.07095': {short: 'MLE-bench', title: 'MLE-bench: Evaluating Machine Learning Agents on Machine Learning Engineering', by: 'Chan et al.', date: '2024-10-09', likes: 10, cites: 746, says: '75 Kaggle competitions. The best setup tested reached at least a bronze medal in 16.9% of them.'},
  '2504.12516': {short: 'BrowseComp', title: 'BrowseComp: A Simple Yet Challenging Benchmark for Browsing Agents', by: 'Wei et al.', date: '2025-04-16', likes: 2, cites: 779, says: '1,266 questions that take persistence to answer on the web, but whose short answers are easy to verify.'},
  '2506.11763': {short: 'DeepResearch Bench', title: 'DeepResearch Bench: A Comprehensive Benchmark for Deep Research Agents', by: 'Du et al.', date: '2025-06-13', likes: 76, cites: 321, says: '100 PhD-level research tasks in 22 fields. Grades report quality, and separately how many citations are effective and accurate.'},
  '2512.01948': {short: 'FINDER', title: 'How Far Are We from Genuinely Useful Deep Research Agents?', by: 'Zhang et al.', date: '2025-12-01', likes: 58, cites: 12, says: 'From about 1,000 agent reports: agents understand the task, but struggle with integrating evidence, verifying it and planning.'},
  '2604.25256': {short: 'AutoResearchBench', title: 'AutoResearchBench: Benchmarking AI Agents on Complex Scientific Literature Discovery', by: 'Xiong et al.', date: '2026-04-28', likes: 30, cites: 14, says: 'Finding the right scientific paper is still hard: even the most powerful models reached only 9.39% accuracy on its Deep Research tasks.'},
  '2608.24306': {short: 'Who Is to Blame?', title: 'Who is the Agent to Blame? Localizing Faithfulness and Citation Mistakes in Agentic Deep Research', by: 'Hirsch et al.', date: '2026-08-25', likes: 9, cites: 2, says: 'Traces each citation error to the agent that made it. In one system, 84.7% of final-report errors began with the orchestrator.'},
  // Your Research Crew
  '2610.14224': {short: 'Harness²', title: 'Harness^2: Recursive Agent Harnessing for an Open World', by: 'Xu et al.', date: '2026-10-09', likes: 84, cites: 31, says: 'An agent that refines its own harness during a task, then carries the experience to the next one. Gained up to 11.5 points on WorkBuddy-Bench.'},
  '2612.02442': {short: 'Freehand', title: 'Freehand: The Bitter Lesson Comes to Agent Harnesses', by: 'Zeng et al.', date: '2026-12-01', likes: 118, cites: 5, says: 'Gives the model a shell, its own memory and a meter, and lets it decide the rest. Outscored first-party harnesses in all 11 settings at 49% lower cost.'},
  '2612.20556': {short: 'vHarness', title: 'vHarness: Formally Verifying AI Agent Harnesses via a Microkernel Architecture', by: 'Zhang et al.', date: '2026-12-13', likes: 13, cites: 0, says: 'Puts an agent’s control logic in a small, formally verified core. All 63 failure scenarios tested were blocked.'},
};

// lines: [index of the speaker in `crew`, what they say, papers cited]
export const pods = [
  {
    id: 'thinking', name: 'Thinking Reef', short: 'Thinking', mode: 'FOUNDATIONS', color: '#5bafaa', x: -14, z: 4,
    topic: 'How did language models learn to look things up and reason?',
    brief: 'The ideas everything else is built on, 2020 to 2023.',
    crew: [
      {name: 'Coral', role: 'Historian', color: 0xe8705a, props: ['hourglass'], look: {expression: 'happy', eyewear: 'round'}},
      {name: 'Bo', role: 'Tinkerer', color: 0x2fa7a0, props: ['key'], look: {expression: 'curious', eyewear: 'goggles'}},
      {name: 'Wren', role: 'Skeptic', color: 0x8d6bc4, props: [], look: {expression: 'thoughtful', pattern: 'freckles'}},
    ],
    lines: [
      [0, 'Looking things up came first. RAG gave a language model a searchable Wikipedia index, and its answers became more specific and more factual.', ['2005.11401']],
      [1, 'WebGPT let the model browse the web, and it had to collect references so people could check them. Raters preferred its answers to the human demonstrators’ 56% of the time.', ['2112.09332']],
      [2, 'Browsing isn’t reasoning, though. Chain-of-Thought showed that spelling out the steps helps large models with math, common sense and logic puzzles.', ['2201.11903']],
      [0, 'ReAct joined the two: think, look something up, think again. Checking Wikipedia mid-thought tackled the made-up facts that pure chain-of-thought suffers from.', ['2210.03629']],
      [1, 'Toolformer taught itself when to call a calculator or a search engine. Voyager saved every new skill as code it could use again.', ['2302.04761', '2305.16291']],
      [2, 'And good agents look back. Tree of Thoughts can backtrack: 74% on Game of 24, against 4% with chain-of-thought. Reflexion writes itself notes after every try.', ['2305.10601', '2303.11366']],
    ],
    finding: {title: 'Think, look, think again', text: 'Agents become more factual when reasoning alternates with looking things up, and more capable when they can reflect and back up.', papers: ['2210.03629', '2305.10601', '2303.11366']},
  },
  {
    id: 'teams', name: 'Team Tide Pool', short: 'Teams', mode: 'MEMORY & TEAMS', color: '#e6ae71', x: -11.5, z: -11,
    topic: 'When do several agents beat one, and how do they remember?',
    brief: 'Role-play, assembly lines, shared memory and teams that run themselves.',
    crew: [
      {name: 'Marlo', role: 'Organizer', color: 0xe2963c, props: ['puzzle'], look: {expression: 'happy', hat: 'sailor'}},
      {name: 'Juno', role: 'Archivist', color: 0x5b7fc7, props: ['database'], look: {expression: 'curious', eyewear: 'square'}},
      {name: 'Tide', role: 'Critic', color: 0x3f9d6b, props: [], look: {expression: 'focused'}},
    ],
    lines: [
      [1, 'Twenty-five generative agents once lived in a small simulated town. They remembered, reflected and planned, and ended up coordinating a Valentine’s Day party.', ['2304.03442']],
      [0, 'CAMEL had agents play roles and prompt each other. ChatDev cast them as a software company that designs, codes, tests and documents in under seven minutes.', ['2303.17760', '2307.07924']],
      [2, 'But a chain of agents can also pass mistakes along. MetaGPT answered with standard operating procedures and checked hand-offs, so fewer errors snowball.', ['2308.00352']],
      [0, 'AutoGen turned those conversations into building blocks, and people can join in.', ['2308.08155']],
      [1, 'Memory is the other half. MemGPT moves notes between fast and slow storage. General Agentic Memory keeps the whole history and researches it when something is needed.', ['2310.08560', '2511.18423']],
      [2, 'The newest one here is from December 2026: teams that organize themselves. On ProgramBench they beat 32-agent teams by 8.9 points, at 43% lower cost.', ['2612.34628']],
    ],
    finding: {title: 'Share the work, keep the record', text: 'Teams help when hand-offs are checked and the full history stays within reach, not just a summary of it.', papers: ['2308.00352', '2511.18423', '2612.34628']},
  },
  {
    id: 'deep', name: 'Deep Dive Trench', short: 'Deep research', mode: 'DEEP RESEARCH', color: '#5d8fd6', x: 1.5, z: -20,
    topic: 'What does a good deep research agent actually do?',
    brief: 'From outlines and search to agents that audit their own answers.',
    crew: [
      {name: 'Abby', role: 'Diver', color: 0x2c8fc4, props: ['lantern'], look: {expression: 'curious', eyewear: 'goggles'}},
      {name: 'Kai', role: 'Navigator', color: 0xd98a34, props: [], look: {expression: 'happy', hat: 'straw'}},
      {name: 'Sol', role: 'Note keeper', color: 0xc45a8d, props: ['pencil'], look: {expression: 'thoughtful', eyewear: 'round'}},
    ],
    lines: [
      [0, 'STORM prepares before it writes. It asks questions from several points of view, then makes an outline. 25 points more of its articles were judged organized than the baseline’s.', ['2402.14207']],
      [1, 'Search-o1 notices when it is unsure, searches, and distills what it read. Search-R1 learned to write its own queries purely through reinforcement learning.', ['2501.05366', '2503.09516']],
      [2, 'WebThinker drafts while it searches. Test-Time Diffusion starts with a rough draft and keeps cleaning it up with new evidence, a lot like a person revising.', ['2504.21776', '2507.16075']],
      [1, 'And you don’t need a giant. Tongyi DeepResearch keeps only 3.3 billion of its 30.5 billion parameters active per token.', ['2510.24701']],
      [0, 'SearchSwarm trains one agent to delegate well: what to hand over, when, and how to use what comes back.', ['2606.09730']],
      [2, 'The newest ones audit themselves. AREX checks its answer one constraint at a time. Ichnia records the evidence for and against, plus the open questions.', ['2607.21461', '2612.34550']],
    ],
    finding: {title: 'Draft early, then audit', text: 'Recent designs keep a running draft or research state and check it point by point against evidence before they stop.', papers: ['2507.16075', '2607.21461', '2612.34550']},
  },
  {
    id: 'lab', name: 'Lab Lagoon', short: 'AI scientists', mode: 'AI SCIENTISTS', color: '#bf93c7', x: 13.5, z: -10,
    topic: 'Can agents run the whole research cycle?',
    brief: 'Agents that plan experiments, run them and write the paper.',
    crew: [
      {name: 'Iris', role: 'Experimenter', color: 0xa65fc0, props: ['sample'], look: {expression: 'happy', hat: 'flower'}},
      {name: 'Moss', role: 'Lab lead', color: 0x4f9a4a, props: [], look: {expression: 'thoughtful', eyewear: 'round'}},
      {name: 'Quill', role: 'Reviewer', color: 0xc94f5c, props: ['check'], look: {expression: 'focused', eyewear: 'monocle'}},
    ],
    lines: [
      [0, 'The AI Scientist ran the whole loop: idea, code, experiments, paper, even a simulated review, for less than $15 a paper.', ['2408.06292']],
      [2, 'Its successor sent three fully autonomous papers to a peer-reviewed workshop. One scored above the average human acceptance threshold. That’s one of three.', ['2504.08066']],
      [1, 'People still matter. In Agent Laboratory, human feedback at each stage significantly improved the research, while costs fell 84% against earlier autonomous methods.', ['2501.04227']],
      [0, 'The AI co-scientist generates, debates and evolves hypotheses. Some of the leukemia drug candidates it proposed went on to inhibit tumors in vitro.', ['2502.18864']],
      [1, 'Labs learn from each other, too. On AgentRxiv, agents that could read their earlier reports improved more than agents working alone.', ['2503.18102']],
      [2, 'PaperOrchestra turns raw notes into a manuscript. The Agentic Scientist checks every stage against a rubric, and finds that orchestration matters as well as the model.', ['2604.05018', '2610.18933']],
    ],
    finding: {title: 'Keep a person in the loop', text: 'Agents can run the full research cycle, but human feedback at each stage and checks between steps are what lift the quality.', papers: ['2501.04227', '2504.08066', '2610.18933']},
  },
  {
    id: 'proof', name: 'Proof Point', short: 'Evaluation', mode: 'EVALUATION', color: '#7fb36b', x: 14.5, z: 5,
    topic: 'How do we know whether an agent’s research is any good?',
    brief: 'Benchmarks, failure studies and who to blame for a bad citation.',
    crew: [
      {name: 'Hugo', role: 'Benchmarker', color: 0x3c8f86, props: ['chart'], look: {expression: 'curious', eyewear: 'square'}},
      {name: 'Skye', role: 'Skeptic', color: 0x6c8fd8, props: [], look: {expression: 'surprised', pattern: 'spots'}},
      {name: 'Vera', role: 'Auditor', color: 0xb8633f, props: ['globe'], look: {expression: 'focused', eyewear: 'round', hat: 'graduate'}},
    ],
    lines: [
      [0, 'GAIA asks questions that are simple for people: they scored 92%, GPT-4 with plugins 15%. On SWE-bench’s real GitHub issues, the first models solved under 5%.', ['2311.12983', '2310.06770']],
      [1, 'MLE-bench entered agents in 75 Kaggle competitions. The best setup it tested earned at least a bronze medal in 16.9% of them.', ['2410.07095']],
      [0, 'BrowseComp has 1,266 questions that take real persistence to answer, but whose answers are easy to check.', ['2504.12516']],
      [2, 'Long reports are harder to grade. DeepResearch Bench sets 100 PhD-level tasks in 22 fields, and scores the citations separately from the writing.', ['2506.11763']],
      [1, 'FINDER’s authors studied about a thousand agent reports. The agents understood the task. They struggled to combine evidence, verify it, and plan.', ['2512.01948']],
      [2, 'In one system, 84.7% of the final report’s errors began with the orchestrator. And on hard literature hunts, even the strongest models find the right paper about 9% of the time.', ['2608.24306', '2604.25256']],
    ],
    finding: {title: 'Check every citation', text: 'Agents understand the question. They fail at combining and verifying evidence, so every claim needs a source that someone can open.', papers: ['2512.01948', '2608.24306', '2604.25256']},
  },
];

// The visitor's crew opens the question in the middle of the reef and closes it when the findings are in.
export const crew = {
  id: 'crew', name: 'The reef’s answer', mode: 'YOUR RESEARCH CREW', color: '#f3d58c', x: 0, z: -1, roomy: 1.3, turnBy: 0.75, detail: 'near', graphY: 6.6, shellRadius: 2.9,
  topic: QUESTION, brief: 'Five findings, one from each pod, become one cited answer.',
  crew: [
    {name: 'Reviewer', role: 'Validates', id: 'reviewer'}, {name: 'Strategist', role: 'Plans', id: 'strategist'},
    {name: 'Investigator', role: 'Gathers evidence', id: 'investigator'}, {name: 'Synthesizer', role: 'Writes', id: 'synthesizer'},
  ],
  opening: [
    [1, `Our question: ${QUESTION.charAt(0).toLowerCase()}${QUESTION.slice(1)} I’ve split it into five parts, one for each pod.`, []],
    [2, `I’ve handed out ${Object.keys(papers).length} papers, from RAG in 2020 to work published on December 21, 2026. Bigger beads are cited more. Each one opens on arXiv.`, []],
    [0, 'And here is the rule: nothing goes into our answer without a source you can check. Let’s visit the pods.', []],
  ],
  closing: [
    [3, 'Five pods, five findings. Before I write it up, the crew has one last stack: the harness, the software wrapped around the model.', []],
    [2, 'Freehand gives a strong model a shell, its own memory and a meter, and outscored first-party harnesses in all 11 settings. Harness² keeps refining its own harness.', ['2612.02442', '2610.14224']],
    [0, 'Freedom needs guard rails, though. vHarness put the control logic in a small, formally verified core, and all 63 failure scenarios they tested were blocked.', ['2612.20556']],
    [1, 'So here is our answer: let agents think and look in turns, share checked work, audit their own draft, keep a person in the loop, and cite something you can open.', []],
  ],
};
// The crew's own finding, from the closing papers.
export const HARNESS = {title: 'Mind the harness', text: 'The software around the model matters too. Strong models did better with fewer fixed rules, and a small verified core can still keep them safe.', papers: crew.closing.flatMap(line => line[2])};
export const ANSWER = 'Let agents reason and look things up in turns. Share the work with checked hand-offs and a full record. Have them audit their own draft. Keep a person in the loop. And attach a source someone can open to every claim.';

export const arxiv = id => `https://arxiv.org/abs/${id}`;
export const huggingFace = id => `https://huggingface.co/papers/${id}`;
export const scholar = paper => `https://scholar.google.com/scholar?q=${encodeURIComponent(`"${paper.title}"`)}`;
