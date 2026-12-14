import { useCallback, useEffect, useRef, useState } from 'react';

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, reducedMotion() ? 0 : ms));

/* Shown for a reply that was still on its way when its chat was closed. */
const LOST = [{ type: 'p', text: 'The reply didn’t arrive because you left this chat. Please ask again.' }];

/* Show any half-played answer in full before starting something new. One still on its way is left alone. */
const settle = (message) => (message.role === 'ai' && !message.pending
  ? { ...message, typing: false, shown: message.blocks.length }
  : message);

/* Plays question-and-answer exchanges into a message list. `blocks` is a reply, or a promise of one. */
export default function useConversation() {
  const [messages, setMessages] = useState([]);
  const run = useRef(0);
  const nextId = useRef(0);

  useEffect(() => () => { run.current += 1; }, []);

  const send = useCallback(async (prompt, blocks, file, { fresh = false, modes } = {}) => {
    const id = ++run.current;
    const question = { id: ++nextId.current, role: 'user', text: prompt, file, modes };
    const answerId = ++nextId.current;
    const stream = !reducedMotion();
    const update = (changes) => setMessages((list) => list.map((m) => (m.id === answerId ? { ...m, ...changes } : m)));

    if (typeof blocks.then === 'function') {
      const waiting = { id: answerId, role: 'ai', blocks: [], shown: 0, typing: true, stream, pending: id };
      setMessages((list) => [...(fresh ? [] : list.map(settle)), question, waiting]);
      const reply = await blocks;
      /* Filled in even if another message has been sent meanwhile. */
      setMessages((list) => list.map(({ pending, ...m }) => (pending === id
        ? { ...m, blocks: reply, shown: reply.length, typing: false }
        : { ...m, ...(pending && { pending }) })));
      return;
    }

    setMessages((list) => [...(fresh ? [] : list.map(settle)), question]);
    await wait(350);
    if (id !== run.current) return;
    setMessages((list) => [...list, { id: answerId, role: 'ai', blocks, shown: 0, typing: true, stream }]);
    await wait(750);
    if (id !== run.current) return;

    for (let i = 0; i < blocks.length; i++) {
      update({ typing: false, shown: i + 1 });
      await wait(blocks[i].type === 'p' ? 620 : 420);
      if (id !== run.current) return;
    }
  }, []);

  const clear = useCallback(() => {
    run.current += 1;
    setMessages([]);
  }, []);

  /* Brings back an earlier conversation, with any half-played answer shown in full. */
  const load = useCallback((list) => {
    run.current += 1;
    /* New messages must not reuse the ids of the ones being brought back. */
    nextId.current = Math.max(nextId.current, ...list.map((m) => m.id));
    setMessages(list.map(({ pending, ...m }) => ({ ...settle(m), ...(pending && { blocks: LOST, shown: LOST.length, typing: false }), stream: false })));
  }, []);

  return { messages, send, clear, load };
}
