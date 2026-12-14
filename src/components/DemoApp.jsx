import { useCallback, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from 'react';
import useConversation from '../hooks/useConversation.js';
import { replyFor } from '../lib/reply.js';
import { demos } from '../data/content.js';
import { Message } from './Messages.jsx';
import Composer from './Composer.jsx';
import Icon from './Icon.jsx';
import { Mark } from './Brand.jsx';

export default function DemoApp({ ref }) {
  const { messages, send, clear } = useConversation();
  const [active, setActive] = useState('');
  const logRef = useRef(null);
  const composerRef = useRef(null);

  const playDemo = useCallback((demo) => {
    setActive(demo.id);
    send(demo.prompt, demo.reply, demo.file, { fresh: true });
  }, [send]);

  useEffect(() => { playDemo(demos[0]); }, [playDemo]);

  useImperativeHandle(ref, () => ({
    focus: () => composerRef.current?.focus(),
    tryPrompt: (prompt, file, modes) => {
      setActive('');
      send(prompt, replyFor(prompt, file, modes), file, { fresh: true, modes });
    }
  }), [send]);

  /* Follow the answer, but never push the question above the top of the window. */
  useLayoutEffect(() => {
    const log = logRef.current;
    const question = [...log.querySelectorAll('.msg-user')].at(-1);
    if (!question) { log.scrollTop = 0; return; }
    log.scrollTo({ top: Math.min(log.scrollHeight - log.clientHeight, question.offsetTop - 14), behavior: 'smooth' });
  }, [messages]);

  const newChat = () => { setActive(''); clear(); };
  const submit = (text, file, modes) => { setActive(''); send(text, replyFor(text, file, modes), file, { modes }); };

  return (
    <div className="app">
      <div className="app-bar">
        <span className="window-dots" aria-hidden="true"><i /><i /><i /></span>
        <span className="app-title"><Mark width="20" height="16" /> Neonic</span>
        <span className="badge" title="Responses are pre-written examples. No AI model is connected.">Interactive demo · scripted replies</span>
      </div>

      <div className="app-body">
        <aside className="app-side" aria-label="Example conversations">
          <button className="side-new" type="button" onClick={newChat}><Icon name="plus" /> New chat</button>
          <p className="side-label">Examples</p>
          <div className="side-list">
            {demos.map((demo) => (
              <button key={demo.id} type="button" aria-pressed={active === demo.id} onClick={() => playDemo(demo)}>
                <Icon name={demo.icon} />
                <span><b>{demo.title}</b><small>{demo.kind}</small></span>
              </button>
            ))}
          </div>
        </aside>

        <div className="chat">
          <div className="chat-log" ref={logRef} tabIndex="0" role="log" aria-label="Conversation" aria-live="polite">
            {messages.length === 0 ? (
              <div className="empty">
                <Mark width="80" height="63" />
                <h2>What can I help you with?</h2>
                <div className="suggestions">
                  {demos.map((demo) => (
                    <button key={demo.id} type="button" onClick={() => playDemo(demo)}>
                      <Icon name={demo.icon} />
                      <span><b>{demo.kind}</b><small>{demo.prompt}</small></span>
                    </button>
                  ))}
                </div>
              </div>
            ) : messages.map((message) => <Message key={message.id} {...message} />)}
          </div>
          <Composer ref={composerRef} onSend={submit} />
        </div>
      </div>
    </div>
  );
}
