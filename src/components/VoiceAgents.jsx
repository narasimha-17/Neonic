import { useEffect, useRef, useState } from 'react';
import Icon from './Icon.jsx';
import { Nothing, Page } from './Page.jsx';
import { answerFor, named, parseAnswers } from '../lib/agent.js';
import { agentTemplates } from '../data/workspace.js';
import { WorkflowRun } from './Workflows.jsx';

/*
 * Genie, the voice agent for a business: set one up, then try it in a test call. The browser does the
 * talking. There is no phone line and no AI model behind it.
 */

function useVoices() {
  const [voices, setVoices] = useState([]);
  useEffect(() => {
    const speech = window.speechSynthesis;
    if (!speech) return undefined;
    /* On-device voices only: the others would send what the agent says to a server. */
    const load = () => setVoices(speech.getVoices().filter((voice) => voice.localService));
    load();
    speech.addEventListener('voiceschanged', load);
    return () => speech.removeEventListener('voiceschanged', load);
  }, []);
  return voices;
}

function TestCall({ agent, voice, workflows, ...runProps }) {
  const [after, setAfter] = useState(null); /* what was asked in the call that just ended */
  const [lines, setLines] = useState(null); /* null until a call starts */
  const [text, setText] = useState('');
  const [speaking, setSpeaking] = useState(false);
  const [listening, setListening] = useState(false);
  const [problem, setProblem] = useState('');
  const recognition = useRef(null);
  const utterance = useRef(null);
  const nextId = useRef(0);
  const logRef = useRef(null);
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;

  const hush = () => {
    recognition.current?.abort();
    utterance.current = null;
    window.speechSynthesis?.cancel();
    setSpeaking(false);
  };
  useEffect(() => hush, []);

  useEffect(() => { if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight; }, [lines]);

  const say = (words) => {
    if (!voice) return;
    window.speechSynthesis.cancel();
    const next = new SpeechSynthesisUtterance(words);
    next.voice = voice;
    next.lang = voice.lang;
    next.rate = agent.rate;
    /* A cancelled sentence reports its end late; only the newest one may change the picture. */
    const done = () => { if (utterance.current === next) setSpeaking(false); };
    next.onend = done;
    next.onerror = done;
    utterance.current = next;
    setSpeaking(true);
    window.speechSynthesis.speak(next);
  };

  const line = (from, words) => ({ id: ++nextId.current, from, text: words });

  const start = () => {
    const greeting = named(agent.greeting, agent);
    setLines([line('agent', greeting)]);
    setProblem('');
    setAfter(null);
    say(greeting);
  };

  /* Ending a call is what starts the workflows that wait for one. */
  const end = () => {
    hush();
    const questions = lines.filter((item) => item.from === 'caller').map((item) => item.text);
    setLines(null);
    if (questions.length) setAfter({ id: Date.now(), questions, ids: workflows.filter((item) => item.trigger === 'call' && item.steps.length).map((item) => item.id) });
  };

  const hear = (question) => {
    const reply = answerFor(agent, question);
    setLines((all) => [...(all || []), line('caller', question), line('agent', reply)]);
    say(reply);
  };

  const submit = (event) => {
    event.preventDefault();
    if (!text.trim()) return;
    hear(text.trim());
    setText('');
  };

  const listen = () => {
    if (listening) { recognition.current.stop(); return; }
    hush(); /* so the agent does not hear itself */
    const next = new Recognition();
    next.lang = voice?.lang || navigator.language;
    next.onresult = (event) => hear(event.results[0][0].transcript);
    next.onerror = (event) => { if (event.error !== 'aborted') setProblem('I couldn’t hear you. Check the microphone, or type instead.'); };
    next.onend = () => setListening(false);
    recognition.current = next;
    setProblem('');
    setListening(true);
    next.start();
  };

  return (
    <section className="ws-call" aria-label="Test call">
      <div className={`ws-orb${speaking ? ' speaking' : ''}${listening ? ' listening' : ''}`} aria-hidden="true"><Icon name={listening ? 'mic' : 'wave'} /></div>
      {!lines ? (
        <>
          <p className="ws-call-state">Hear how it greets a caller, then ask it something.</p>
          <button type="button" className="ws-pill ws-pill-strong" disabled={!agent.greeting.trim()} onClick={start}>Start test call</button>
        </>
      ) : (
        <>
          <p className="ws-call-state" role="status">{listening ? 'Listening…' : speaking ? 'Speaking…' : 'Your turn: ask as a caller would.'}</p>
          <div className="ws-call-log" role="log" aria-label="Call transcript" tabIndex="0" ref={logRef}>
            {lines.map((item) => (
              <p key={item.id} data-from={item.from}><small>{item.from === 'agent' ? agent.name || 'Agent' : 'Caller'}</small>{item.text}</p>
            ))}
          </div>
          <form className="ws-compare-form" onSubmit={submit}>
            <input type="text" aria-label="What the caller says" placeholder="Type what a caller says" maxLength="300" value={text} onChange={(event) => setText(event.target.value)} />
            <button type="submit" className="ws-pill" disabled={!text.trim()}>Send</button>
          </form>
          <div className="ws-call-buttons">
            {Recognition && (
              <button type="button" className="ws-pill" aria-pressed={listening} onClick={listen}><Icon name="mic" />{listening ? 'Stop' : 'Speak'}</button>
            )}
            <button type="button" className="ws-pill ws-end" onClick={end}>End call</button>
          </div>
        </>
      )}
      {after?.ids.map((id) => {
        const workflow = workflows.find((item) => item.id === id);
        return workflow && <WorkflowRun key={`${after.id}-${id}`} workflow={workflow} trigger="call" questions={after.questions} {...runProps} />;
      })}
      {problem && <p className="ws-notice" role="alert">{problem}</p>}
      <p className="ws-call-note">
        {!voice && 'No on-device voice was found, so replies show as text only. '}
        {Recognition ? 'Speak uses your browser’s speech recognition, which may send the audio to the browser’s maker. Typing stays on this device.' : 'This browser can’t take speech, so type what the caller says.'}
      </p>
    </section>
  );
}

export default function VoiceAgents({ agents, setAgents, agentId: openId, onAgent: setOpenId, onTemplate, workflows, setWorkflows, setGroups, workspaceId }) {
  const voices = useVoices();
  const agent = agents.find((item) => item.id === openId);
  const change = (key, value) => setAgents((all) => all.map((item) => (item.id === openId ? { ...item, [key]: value } : item)));
  const field = (key) => ({ value: agent[key], onChange: (event) => change(key, event.target.value) });

  if (!agent) {
    return (
      <Page title="Genie" note="Your business’s voice agent. It greets callers and answers common questions, and Autonomy workflows take it from there. Connecting a phone number isn’t available in this preview.">
        <h2>Start from a template</h2>
        <ul className="ws-tiles">
          {agentTemplates.map((template) => (
            <li key={template.label} className="ws-tile">
              <span className="ws-tile-icon"><Icon name={template.icon} /></span>
              <b>{template.label}</b>
              <p>{template.note}</p>
              <button type="button" className="ws-pill" aria-label={`Use template: ${template.label}`} onClick={() => onTemplate(template)}>Use template</button>
            </li>
          ))}
        </ul>

        <h2>Your agents</h2>
        {!agents.length && <Nothing>No agents yet. Pick a template to make one.</Nothing>}
        <ul className="ws-rows">
          {agents.map((item) => (
            <li key={item.id}>
              <span className="ws-tile-icon"><Icon name="wave" /></span>
              <p><b>{item.name || 'Unnamed agent'}</b><small>{item.business || 'No business name yet'} · {parseAnswers(item.answers).length} answers</small></p>
              <button type="button" className="ws-pill" aria-label={`Open ${item.name || 'unnamed agent'}`} onClick={() => setOpenId(item.id)}>Open</button>
              <button type="button" className="icon-btn" aria-label={`Delete agent ${item.name || 'unnamed agent'}`} onClick={() => setAgents((all) => all.filter((other) => other.id !== item.id))}><Icon name="close" /></button>
            </li>
          ))}
        </ul>
      </Page>
    );
  }

  const voice = voices.find((item) => item.name === agent.voice) || voices.find((item) => item.lang.startsWith(navigator.language.slice(0, 2))) || voices[0];

  return (
    <Page title={agent.name || 'Unnamed agent'} note="Changes are saved in this browser as you type.">
      <button type="button" className="ws-pill" onClick={() => setOpenId(null)}>All agents</button>
      <div className="ws-agent">
        <div className="ws-fields">
          <label>Agent name<input type="text" maxLength="40" {...field('name')} /></label>
          <label>Business name<input type="text" maxLength="60" placeholder="Your business" {...field('business')} /></label>
          <label>Greeting<textarea rows="2" maxLength="300" {...field('greeting')} /></label>
          <label>
            Answers
            <small>One per line: words to listen for, a colon, then what to say. These are examples, so change them to yours.</small>
            <textarea rows="7" maxLength="3000" {...field('answers')} />
          </label>
          <label>When it doesn’t know<textarea rows="2" maxLength="300" {...field('fallback')} /></label>
          <label>
            Voice
            <select value={voice?.name || ''} disabled={!voices.length} onChange={(event) => change('voice', event.target.value)}>
              {!voices.length && <option value="">No on-device voice</option>}
              {voices.map((item) => <option key={item.name} value={item.name}>{item.name} ({item.lang})</option>)}
            </select>
          </label>
          <label>
            Speaking speed: {agent.rate.toFixed(1)}×
            <input type="range" min="0.7" max="1.4" step="0.1" value={agent.rate} onChange={(event) => change('rate', Number(event.target.value))} />
          </label>
        </div>
        <TestCall key={agent.id} agent={agent} voice={voice} workflows={workflows} setWorkflows={setWorkflows} setGroups={setGroups} workspaceId={workspaceId} />
      </div>
    </Page>
  );
}
