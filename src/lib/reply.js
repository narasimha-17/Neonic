import { demos, showcase } from '../data/content.js';

const normalise = (text) => text.trim().toLowerCase().replace(/[’']/g, "'").replace(/\s+/g, ' ');

export const exampleFor = (prompt) => [...demos, ...showcase].find((item) => normalise(item.prompt) === normalise(prompt));

/* A scripted reply. The workspace chat asks the real model first (chat.js). `modes` lists the toggles that are on. */
export function replyFor(prompt, file, modes = []) {
  const known = exampleFor(prompt);
  const modeNote = modes.length
    ? [{ type: 'p', text: `${modes.join(' and ')} ${modes.length > 1 ? 'aren’t' : 'isn’t'} connected in this preview, so nothing extra was run.` }]
    : [];
  if (known) return [...known.reply, ...modeNote];
  return [
    { type: 'p', text: 'This preview runs on scripted examples and isn’t connected to an AI model, so I can’t answer that one yet.' },
    {
      type: 'p',
      text: file
        ? 'Your file was not opened or uploaded. Pick an example from the list to see how a reply looks.'
        : 'Pick an example from the list to see how a reply looks.'
    },
    ...modeNote
  ];
}
