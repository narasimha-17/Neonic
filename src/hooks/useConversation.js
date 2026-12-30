import { useCallback, useEffect, useMemo, useReducer, useRef } from 'react';

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, reducedMotion() ? 0 : ms));

/* Shown for a reply that was still on its way when its chat was closed. */
const LOST = [{ type: 'p', text: 'The reply didn’t arrive because you left this chat. Please ask again.' }];

/* A request to make a picture, so the wait for it can look like one being made. */
const PICTURE_REQUEST = /^\s*(?:(?:can|could|will|would) you\s+)?(?:please\s+)?(?:(?:generate|create|make|draw|design|paint|render|sketch)\b[^.?!\n]{0,60}?\b(?:image|picture|photo|pic|logo|illustration|drawing|artwork|wallpaper|poster)s?\b|(?:draw|paint|sketch)\s+(?:me\s+)?(?:a|an)\b)/i;

/* Show any half-played answer in full before starting something new. One still on its way is left alone. */
const settle = (message) => (message.role === 'ai' && !message.pending
  ? { ...message, typing: false, shown: message.blocks.length }
  : message);

/*
 * All changes to a conversation go through here, so each is one named step:
 *   ask      add a question (and, for a reply still on its way, a waiting answer). `from` is the id of a
 *            message being edited: it and everything after it is dropped first. `fresh` starts a new list.
 *   append   add a message
 *   patch    change one message
 *   resolve  fill in the reply that was waiting under `run`, even if other messages came since
 *   clear    empty the conversation
 *   load     bring back an earlier conversation
 */
function reducer(list, action) {
  switch (action.type) {
    case 'ask': {
      let base = list;
      if (action.fresh) base = [];
      else if (action.from !== undefined) {
        const at = list.findIndex((m) => m.id === action.from);
        if (at >= 0) base = list.slice(0, at);
      }
      return [...base.map(settle), action.question, ...(action.waiting ? [action.waiting] : [])];
    }
    case 'append':
      return [...list, action.message];
    case 'patch':
      return list.map((m) => (m.id === action.id ? { ...m, ...action.changes } : m));
    case 'resolve':
      return list.map(({ pending, ...m }) => (pending === action.run
        ? { ...m, blocks: action.blocks, shown: action.blocks.length, typing: false }
        : { ...m, ...(pending && { pending }) }));
    case 'clear':
      return [];
    case 'load':
      return action.list.map(({ pending, ...m }) => ({ ...settle(m), ...(pending && { blocks: LOST, shown: LOST.length, typing: false }), stream: false }));
    default:
      return list;
  }
}

/* Plays question-and-answer exchanges into a message list. `blocks` is a reply, or a promise of one. */
export default function useConversation() {
  const [messages, dispatch] = useReducer(reducer, []);
  const run = useRef(0);
  const nextId = useRef(0);

  useEffect(() => () => { run.current += 1; }, []);

  const send = useCallback(async (prompt, blocks, file, { fresh = false, modes, thinking, model, from } = {}) => {
    const id = ++run.current;
    const question = { id: ++nextId.current, role: 'user', text: prompt, file, modes, thinking };
    const answerId = ++nextId.current;
    const stream = !reducedMotion();

    if (typeof blocks.then === 'function') {
      const waiting = { id: answerId, role: 'ai', model, blocks: [], shown: 0, typing: true, stream, pending: id, making: PICTURE_REQUEST.test(prompt) ? 'image' : undefined };
      dispatch({ type: 'ask', question, waiting, fresh, from });
      const reply = await blocks;
      dispatch({ type: 'resolve', run: id, blocks: reply });
      return;
    }

    dispatch({ type: 'ask', question, fresh, from });
    await wait(350);
    if (id !== run.current) return;
    dispatch({ type: 'append', message: { id: answerId, role: 'ai', model, blocks, shown: 0, typing: true, stream } });
    await wait(750);
    if (id !== run.current) return;

    for (let i = 0; i < blocks.length; i++) {
      dispatch({ type: 'patch', id: answerId, changes: { typing: false, shown: i + 1 } });
      await wait(blocks[i].type === 'p' ? 620 : 420);
      if (id !== run.current) return;
    }
  }, []);

  const clear = useCallback(() => {
    run.current += 1;
    dispatch({ type: 'clear' });
  }, []);

  /* Keeps a thumbs up or down with the reply it was given to. */
  const rate = useCallback((id, feedback) => dispatch({ type: 'patch', id, changes: { feedback } }), []);

  /* Brings back an earlier conversation, with any half-played answer shown in full. */
  const load = useCallback((list) => {
    run.current += 1;
    /* New messages must not reuse the ids of the ones being brought back. */
    nextId.current = Math.max(nextId.current, ...list.map((m) => m.id));
    dispatch({ type: 'load', list });
  }, []);

  /* Something is being said or waited for: an answer is on its way or still playing. */
  const busy = useMemo(() => messages.some((m) => m.role === 'ai' && (m.pending || m.typing || m.shown < m.blocks.length)), [messages]);

  return { messages, send, clear, load, busy, rate };
}
