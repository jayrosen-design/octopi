// One place for what every built-in octopus looks like, in 3D and in its small picture.
export const LOOKS = {
  strategist: {color: 0x7a4fb5, props: ['scroll', 'compass'], look: {expression: 'thoughtful'}},
  investigator: {color: 0x1f97a8, props: ['lens'], look: {expression: 'curious'}},
  synthesizer: {color: 0xb83a66, props: ['book', 'quill'], look: {expression: 'happy', eyewear: 'round'}},
  reviewer: {color: 0x2f7a45, props: ['stamp'], look: {expression: 'focused', eyewear: 'round'}},
  researcher: {color: 0x2f7a45, props: ['sample'], look: {expression: 'focused', eyewear: 'round'}},
  teacher: {color: 0xe08a3c, props: ['mug', 'chart'], look: {expression: 'happy', eyewear: 'square'}},
  idesigner: {color: 0xd0628a, props: ['puzzle', 'pencil'], look: {expression: 'curious', hat: 'beret'}},
  leader: {color: 0x4567b0, props: ['spyglass'], look: {expression: 'thoughtful', eyewear: 'round', hat: 'graduate'}},
  lead: {color: 0x1f97a8, props: ['quill', 'book'], look: {expression: 'happy', eyewear: 'round'}},
  copy: {color: 0x7a4fb5, props: ['pencil'], look: {expression: 'focused', eyewear: 'square'}},
  fact: {color: 0x2f7a45, props: ['check', 'lens'], look: {expression: 'focused', eyewear: 'monocle'}},
  a11y: {color: 0xd4566f, props: ['conch'], look: {expression: 'happy', hat: 'flower'}},
};

// Research saved before the 3D portraits existed names the older artwork.
const OLDER = {
  'strategist-agent.png': 'strategist', 'searcher-agent.png': 'investigator', 'writer-agent.png': 'synthesizer', 'researcher-agent.png': 'reviewer', 'teacher.png': 'teacher', 'instructional-designer.png': 'idesigner', 'edu-leader.png': 'leader',
};
export function avatar(name) {
  const id = OLDER[name] || name;
  return LOOKS[id] ? `assets/octopi/${id}.webp` : `src/assets/personas/${name}`;
}
