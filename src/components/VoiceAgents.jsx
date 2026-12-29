import { useEffect, useRef, useState } from 'react';
import Icon from './Icon.jsx';
import { Nothing, Page } from './Page.jsx';
import { answerFor, named, parseAnswers } from '../lib/agent.js';
import { agentTemplates } from '../data/workspace.js';
import { languageOf, languages, linesIn, stylesOf } from '../data/languages.js';
import { WorkflowRun } from './Workflows.jsx';
import AgentMascot from './AgentMascot.jsx';
import VoiceLibrary from './VoiceLibrary.jsx';
import { LIBRARY } from '../data/voices.js';

/*
 * Genie, the voice agent for a business: set one up, then try it in a test call. The browser does the
 * talking. There is no phone line and no AI model behind it.
 */

const LINES = ['greeting', 'answers', 'fallback'];
const templateOf = (agent) => agentTemplates.find((item) => item.label === agent.template) || agentTemplates[0];
/* True when the lines are still an example exactly as given, so changing language can't lose any work. */
const EXAMPLES = languages.flatMap(({ id }) => (stylesOf(id) ? stylesOf(id).map((style) => [id, style.id]) : [[id]]));
const untouched = (agent) => EXAMPLES.some(([language, dialect]) => {
  const example = linesIn(templateOf(agent), language, dialect);
  return LINES.every((key) => agent[key] === example[key]);
});

function useVoices() {
  const [voices, setVoices] = useState([]);
  useEffect(() => {
    const speech = window.speechSynthesis;
    if (!speech) return undefined;
    const load = () => setVoices([...speech.getVoices()]);
    load();
    speech.addEventListener('voiceschanged', load);
    return () => speech.removeEventListener('voiceschanged', load);
  }, []);
  return voices;
}

function TestCall({ agent, voice, canGoOnline, workflows, ...runProps }) {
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
  const language = languageOf(agent.language);
  const indian = language.id !== 'en';
  const lang = indian ? language.id : undefined;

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
    next.pitch = agent.pitch || 1;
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
    next.lang = indian ? `${language.id}-IN` : voice?.lang || navigator.language;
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
              <p key={item.id} data-from={item.from} lang={lang}><small>{item.from === 'agent' ? agent.name || 'Agent' : 'Caller'}</small>{item.text}</p>
            ))}
          </div>
          <form className="ws-compare-form" onSubmit={submit}>
            <input type="text" lang={lang} aria-label="What the caller says" placeholder={language.ask || 'Type what a caller says'} maxLength="300" value={text} onChange={(event) => setText(event.target.value)} />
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
        {!voice && !indian && 'No on-device voice was found, so replies show as text only. '}
        {!voice && indian && (canGoOnline
          ? `To hear ${language.name}, tick “Use an online ${language.name} voice” under Voice. Until then replies show as text only. `
          : `This browser has no ${language.name} voice, so replies show as text only. Microsoft Edge, connected to the internet, offers online voices for more Indian languages. `)}
        {voice && !voice.localService && 'The online voice sends what the agent says to the browser’s maker. '}
        {Recognition ? 'Speak uses your browser’s speech recognition, which may send the audio to the browser’s maker. Typing stays on this device.' : 'This browser can’t take speech, so type what the caller says.'}
      </p>
    </section>
  );
}

/* In this preview nothing writes the agent for you: the words you give only choose the closest template. */
const STOP = new Set(['a', 'an', 'and', 'the', 'to', 'for', 'of', 'that', 'it', 'my', 'me', 'our', 'i', 'in', 'on', 'with', 'who', 'can', 'will', 'should', 'do', 'is', 'are', 'be', 'when', 'what']);
function closestTemplate(brief) {
  const heard = brief.toLowerCase().match(/[a-z]+/g)?.filter((word) => !STOP.has(word)) || [];
  let best = { score: 0, template: agentTemplates[0] };
  agentTemplates.forEach((template) => {
    const about = `${template.label} ${template.category} ${template.note} ${template.name}`.toLowerCase().match(/[a-z]+/g);
    const score = heard.filter((word) => about.some((other) => other === word || (word.length > 3 && other.startsWith(word.slice(0, 4))))).length;
    if (score > best.score) best = { score, template };
  });
  return best.template;
}

/* The page you land on: three steps to a live agent, then the templates to start from. */
function Start({ agents, onTemplate }) {
  const [brief, setBrief] = useState('');
  const [category, setCategory] = useState('All');
  const boxRef = useRef(null);
  const categories = ['All', ...new Set(agentTemplates.map((template) => template.category))];
  const shown = agentTemplates.filter((template) => category === 'All' || template.category === category);
  const made = agents.length > 0;

  const build = (event) => {
    event?.preventDefault();
    if (!brief.trim()) { boxRef.current.focus(); return; }
    onTemplate(closestTemplate(brief));
  };

  return (
    <>
      <section className="va-steps" aria-label="Set up a voice agent">
        <ol>
          <li data-state={made ? 'done' : 'current'}>
            <span className="va-dot" aria-hidden="true">{made && <Icon name="check" />}</span>
            <div className="va-step">
              <div className="va-head">
                <div><h2>Build a voice agent</h2><p>Describe what it should do, then pick a language and voice. About 2 minutes.</p></div>
                <button type="button" className="va-build" onClick={build}>Build your voice agent</button>
              </div>
              <form className="va-brief" onSubmit={build}>
                <textarea
                  ref={boxRef}
                  rows="3"
                  maxLength="400"
                  aria-label="Describe what your voice agent should do"
                  placeholder="Describe what your voice agent should do"
                  value={brief}
                  onChange={(event) => setBrief(event.target.value)}
                  onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey) build(event); }}
                />
                <button type="submit" className="va-send" aria-label="Build the voice agent" disabled={!brief.trim()}><Icon name="up" /></button>
              </form>
              <p className="va-fine">This preview has no AI writing the agent. It opens the closest template to what you describe, and you change its lines.</p>
            </div>
          </li>
          <li data-state="todo">
            <span className="va-dot" aria-hidden="true" />
            <div className="va-step"><h2>Get a phone number</h2><p>Rent a number, or import one from your phone provider. <span className="va-tag">Not in this preview</span></p></div>
          </li>
          <li data-state="todo">
            <span className="va-dot" aria-hidden="true" />
            <div className="va-step"><h2>Deploy your agent</h2><p>Attach your agent to the phone number by creating an inbound or outbound campaign. <span className="va-tag">Not in this preview</span></p></div>
          </li>
        </ol>
      </section>

      <div className="va-bar">
        <h2>Agent templates</h2>
        <div className="va-chips" role="group" aria-label="Filter templates">
          {categories.map((name) => (
            <button key={name} type="button" aria-pressed={category === name} onClick={() => setCategory(name)}>{name}</button>
          ))}
        </div>
      </div>
      <ul className="va-grid">
        {shown.map((template) => (
          <li key={template.label}>
            <button type="button" className="va-card" aria-label={`Use template: ${template.label}`} onClick={() => onTemplate(template)}>
              <AgentMascot label={template.label} category={template.category} large />
              <Icon name="arrow" className="va-go" />
              <b>{template.label}</b>
              <span className="va-note">{template.note}</span>
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}

export default function VoiceAgents({ agents, setAgents, agentId: openId, onAgent: setOpenId, onTemplate, workflows, setWorkflows, setGroups, workspaceId, savedVoices, setSavedVoices, myVoices, setMyVoices }) {
  const voices = useVoices();
  const [view, setView] = useState('agents');
  const agent = agents.find((item) => item.id === openId);
  const change = (key, value) => setAgents((all) => all.map((item) => (item.id === openId ? { ...item, [key]: value } : item)));
  const field = (key) => ({ value: agent[key], onChange: (event) => change(key, event.target.value) });

  if (!agent) {
    return (
      <Page title="Genie" quiet>
        <div className="va-views" role="group" aria-label="Genie sections">
          <button type="button" aria-pressed={view === 'agents'} onClick={() => setView('agents')}>Agents</button>
          <button type="button" aria-pressed={view === 'voices'} onClick={() => setView('voices')}>Voices</button>
        </div>
        {view === 'voices' ? (
          <VoiceLibrary browserVoices={voices} agents={agents} setAgents={setAgents} savedVoices={savedVoices} setSavedVoices={setSavedVoices} myVoices={myVoices} setMyVoices={setMyVoices} onAgent={setOpenId} />
        ) : (
        <>
        <Start agents={agents} onTemplate={onTemplate} />

        <h2>Your agents</h2>
        {!agents.length && <Nothing>No agents yet. Pick a template to make one.</Nothing>}
        <ul className="ws-rows">
          {agents.map((item) => (
            <li key={item.id}>
              <AgentMascot label={templateOf(item).label} category={templateOf(item).category} />
              <p><b>{item.name || 'Unnamed agent'}</b><small>{item.business || 'No business name yet'} · {parseAnswers(item.answers).length} answers</small></p>
              <button type="button" className="ws-pill" aria-label={`Open ${item.name || 'unnamed agent'}`} onClick={() => setOpenId(item.id)}>Open</button>
              <button type="button" className="icon-btn" aria-label={`Delete agent ${item.name || 'unnamed agent'}`} onClick={() => setAgents((all) => all.filter((other) => other.id !== item.id))}><Icon name="close" /></button>
            </li>
          ))}
        </ul>
        </>
        )}
      </Page>
    );
  }

  const language = languageOf(agent.language);
  const indian = language.id !== 'en';
  const lang = indian ? language.id : undefined;
  /* Voices on this device only, unless you allow an online one: those send what the agent says to a server. */
  const spoken = indian ? voices.filter((item) => item.lang.toLowerCase().startsWith(language.id)) : voices;
  const onDevice = spoken.filter((item) => item.localService);
  const online = indian && !onDevice.length ? spoken.filter((item) => !item.localService) : [];
  const offered = onDevice.length ? onDevice : agent.onlineVoice ? online : [];
  const voice = offered.find((item) => item.name === agent.voice) || offered.find((item) => item.lang.startsWith(navigator.language.slice(0, 2))) || offered[0];

  /* Changing language or style brings its example lines, but never over lines you have written. */
  const apply = (changes) => setAgents((all) => all.map((item) => (item.id === openId ? { ...item, ...changes } : item)));
  const styles = stylesOf(language.id);
  const style = styles?.some((item) => item.id === agent.dialect) ? agent.dialect : 'standard';
  /*
   * A voice chosen for one language can't speak another, so the choice is made afresh. A style the new
   * language doesn't have goes back to standard; English keeps it for when you return.
   */
  const speak = (next, wanted) => {
    const dialect = stylesOf(next) && !stylesOf(next).some((item) => item.id === wanted) ? 'standard' : wanted;
    apply({ language: next, dialect, voice: '', ...(untouched(agent) && linesIn(templateOf(agent), next, dialect)) });
  };
  const styleChoices = [...myVoices, ...LIBRARY];
  const useExamples = () => apply(linesIn(templateOf(agent), language.id, agent.dialect || 'standard'));

  return (
    <Page title={agent.name || 'Unnamed agent'} note="Changes are saved in this browser as you type.">
      <button type="button" className="ws-pill" onClick={() => setOpenId(null)}>All agents</button>
      <div className="ws-agent">
        <div className="ws-fields">
          <label>Agent name<input type="text" maxLength="40" {...field('name')} /></label>
          <label>Business name<input type="text" maxLength="60" placeholder="Your business" {...field('business')} /></label>
          <label>
            Language
            <select value={language.id} onChange={(event) => speak(event.target.value, agent.dialect || 'standard')}>
              {languages.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
            </select>
            {indian && <small>{templateOf(agent).englishOnly ? `This template’s example lines are English only, so write yours in ${language.name}.` : `The example lines need checking by someone who speaks ${language.name}.`}</small>}
          </label>
          {indian && (
            <label>
              Business name in {language.name}
              <small>Optional. If the voice says your business name wrong or skips it, spell it here in {language.name} letters. Calls in {language.name} use this spelling.</small>
              <input type="text" lang={lang} maxLength="60" value={agent.businessIn?.[language.id] || ''} onChange={(event) => change('businessIn', { ...agent.businessIn, [language.id]: event.target.value })} />
            </label>
          )}
          {styles && (
            <label>
              Speaking style
              <small>Changes the words the agent uses. The voice itself has no regional accent.</small>
              <select value={style} onChange={(event) => speak(language.id, event.target.value)}>
                {styles.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
              </select>
            </label>
          )}
          {!untouched(agent) && (
            <button type="button" className="ws-pill ws-sample" onClick={useExamples}>Replace my lines with the {language.name} examples</button>
          )}
          <label>Greeting<textarea rows="2" maxLength="300" lang={lang} {...field('greeting')} /></label>
          <label>
            Answers
            <small>One per line: words to listen for, a colon, then what to say. These are examples, so change them to yours.</small>
            <textarea rows="7" maxLength="3000" lang={lang} {...field('answers')} />
          </label>
          <label>When it doesn’t know<textarea rows="2" maxLength="300" lang={lang} {...field('fallback')} /></label>
          <label>
            Voice
            <select value={voice?.name || ''} disabled={!offered.length} onChange={(event) => change('voice', event.target.value)}>
              {!offered.length && <option value="">{indian ? `No ${language.name} voice on this device` : 'No on-device voice'}</option>}
              {offered.map((item) => <option key={item.name} value={item.name}>{item.name} ({item.lang})</option>)}
            </select>
          </label>
          {online.length > 0 && (
            <label className="ws-check">
              <input type="checkbox" checked={Boolean(agent.onlineVoice)} onChange={(event) => change('onlineVoice', event.target.checked)} />
              Use an online {language.name} voice. What the agent says is sent to the browser’s maker.
            </label>
          )}
          <label>
            Voice style
            <small>A pitch and speed from the Voices tab.</small>
            <select
              value={styleChoices.some((item) => item.id === agent.style) ? agent.style : ''}
              onChange={(event) => {
                const picked = styleChoices.find((item) => item.id === event.target.value);
                apply({ style: picked?.id || '', pitch: picked?.pitch || 1, rate: picked?.rate || 1 });
              }}
            >
              <option value="">Plain voice</option>
              {styleChoices.map((item) => <option key={item.id} value={item.id}>{item.name} - {item.mood}</option>)}
            </select>
          </label>
          <label>
            Speaking speed: {agent.rate.toFixed(1)}×
            <input type="range" min="0.7" max="1.4" step="0.1" value={agent.rate} onChange={(event) => change('rate', Number(event.target.value))} />
          </label>
        </div>
        <TestCall key={agent.id} agent={agent} voice={voice} canGoOnline={online.length > 0} workflows={workflows} setWorkflows={setWorkflows} setGroups={setGroups} workspaceId={workspaceId} />
      </div>
    </Page>
  );
}
