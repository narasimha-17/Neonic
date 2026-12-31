import { useEffect, useRef, useState } from 'react';
import Icon from './Icon.jsx';
import { Nothing, Page } from './Page.jsx';
import { named, parseAnswers } from '../lib/agent.js';
import { modelReply, modelTurn, ruleTurn } from '../lib/brain.js';
import { paymentTurn, pendingQuestion } from '../lib/paymentCall.js';
import { readRecords, removeRecords, saveRecord } from '../lib/callRecords.js';
import { agentTemplates } from '../data/workspace.js';
import { languageOf, languages, linesIn, stylesOf } from '../data/languages.js';
import { WorkflowRun } from './Workflows.jsx';
import AgentMascot from './AgentMascot.jsx';
import VoiceLibrary from './VoiceLibrary.jsx';
import { LIBRARY } from '../data/voices.js';
import VoiceFace from './VoiceFace.jsx';
import { pickVoice } from '../lib/voicePick.js';
import { speak, stopSpeaking } from '../lib/speak.js';
import { serverReady } from '../lib/serverVoice.js';
import { indianOnly, isIndian } from '../lib/indian.js';
import '../voiceagent.css';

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
    const load = () => setVoices(indianOnly(speech.getVoices()));
    load();
    speech.addEventListener('voiceschanged', load);
    return () => speech.removeEventListener('voiceschanged', load);
  }, []);
  return voices;
}

function TestCall({ agent, voice, spare, workflows, ...runProps }) {
  const [after, setAfter] = useState(null); /* what was asked in the call that just ended */
  const [lines, setLines] = useState(null); /* null until a call starts */
  const [text, setText] = useState('');
  const [speaking, setSpeaking] = useState(false);
  const [listening, setListening] = useState(false);
  const [problem, setProblem] = useState('');
  const recognition = useRef(null);
  const utterance = useRef(null);
  const nextId = useRef(0);
  const [thinking, setThinking] = useState(false);
  const [noted, setNoted] = useState([]); /* bookings, messages and orders taken in this call or the last */
  const [offline, setOffline] = useState(false);
  const [records, setRecords] = useState(readRecords); /* saved from every call */
  const saved = records.filter((item) => item.agent === agent.id);
  /* What the call has said so far and where the rules have got to, read by replies that arrive later. */
  const call = useRef({ id: 0, history: [], state: {}, model: true });
  const logRef = useRef(null);
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  const language = languageOf(agent.language);
  const indian = language.id !== 'en';
  const lang = indian ? language.id : undefined;

  const hush = () => {
    recognition.current?.abort();
    utterance.current = null;
    stopSpeaking();
    setSpeaking(false);
  };
  useEffect(() => () => { call.current.id += 1; hush(); }, []);

  useEffect(() => { if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight; }, [lines]);

  const say = (words) => {
    /* Where the browser has no voice at all, there is nothing to say it with. */
    if (!voice && !spare.length && !serverReady()) return;
    /* A cancelled sentence reports its end late; only the newest one may change the picture. */
    const mine = {};
    utterance.current = mine;
    setSpeaking(true);
    const started = speak({
      text: words, language: language.id, voices: spare,
      /* With the AI voice set up, a browser voice is used only if one was chosen by name. */
      voice: agent.voice ? voice : undefined, gender: LIBRARY.find((item) => item.id === agent.style)?.gender,
      pitch: agent.pitch || 1, rate: agent.rate,
      onEnd: () => { if (utterance.current === mine) setSpeaking(false); },
      onNote: setProblem
    });
    if (!started) setSpeaking(false);
  };

  const line = (from, words) => ({ id: ++nextId.current, from, text: words });

  const start = () => {
    const greeting = named(agent.greeting, agent);
    const first = line('agent', greeting);
    call.current = { id: call.current.id + 1, history: [first], state: {}, model: true };
    setLines([first]);
    setNoted([]);
    setOffline(false);
    setThinking(false);
    setProblem('');
    setAfter(null);
    say(greeting);
  };

  /* Ending a call is what starts the workflows that wait for one. */
  const end = () => {
    hush();
    /* A call cut short still keeps what was said. */
    const { stage, details } = call.current.state;
    if (stage && stage !== 'over' && details && Object.values(details).some(Boolean)) {
      setRecords(saveRecord(agent, { type: 'Unfinished call', details: [details.name, details.phone, details.when].filter(Boolean).join(' · ') }));
    }
    call.current.id += 1;
    setThinking(false);
    const questions = lines.filter((item) => item.from === 'caller').map((item) => item.text);
    setLines(null);
    if (questions.length) setAfter({ id: Date.now(), questions, ids: workflows.filter((item) => item.trigger === 'call' && item.steps.length).map((item) => item.id) });
  };

  const hear = async (question) => {
    const now = call.current;
    const before = [...now.history];
    const asked = line('caller', question);
    now.history.push(asked);
    setLines([...now.history]);
    hush();
    setThinking(true);
    const mine = now.history.length;
    let turn = null;
    /* A payment reminder keeps its own track of the call, so nothing is asked twice. */
    const scripted = agent.template === 'Payment reminders';
    if (scripted) {
      turn = paymentTurn(agent, question, now.state);
      now.state = turn.state;
      /* The model answers the caller in its own words; the call adds the question it still needs answered. */
      if (turn.question || (!turn.end && now.state.stage === 'reason')) {
        const reply = await modelReply(agent, before, question);
        if (reply) turn = { ...turn, say: `${reply} ${pendingQuestion(agent, now.state)}` };
      }
    } else if (now.model) {
      turn = await modelTurn(agent, before, question);
      /* One bad reply is let go; after two in a row the rest of the call doesn't wait for it. */
      now.missed = turn ? 0 : (now.missed || 0) + 1;
      if (now.missed > 1) now.model = false;
    }
    /* The call ended, or the caller spoke again while this was being worked out. */
    if (call.current !== now || now.history.length !== mine) return;
    if (!turn) {
      turn = ruleTurn(agent, question, now.state);
      now.state = turn.state;
      setOffline(true);
    }
    now.history.push(line('agent', turn.say));
    setLines([...now.history]);
    setThinking(false);
    if (turn.action) { setNoted((all) => [...all, turn.action]); setRecords(saveRecord(agent, turn.action)); }
    say(turn.say);
  };

  const submit = (event) => {
    event.preventDefault();
    if (!text.trim() || thinking) return;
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
      <div className="ws-orb" aria-hidden="true">
        <VoiceFace name={LIBRARY.find((item) => item.id === agent.style)?.name || agent.name} hue={LIBRARY.find((item) => item.id === agent.style)?.hue ?? 265} state={listening ? 'listening' : speaking ? 'speaking' : undefined} />
      </div>
      {!lines ? (
        <>
          <p className="ws-call-state">Hear how it greets a caller, then ask it something.</p>
          <button type="button" className="ws-pill ws-pill-strong" disabled={!agent.greeting.trim()} onClick={start}>Start test call</button>
        </>
      ) : (
        <>
          <p className="ws-call-state" role="status">{listening ? 'Listening…' : thinking ? 'Thinking…' : speaking ? 'Speaking…' : 'Your turn: ask as a caller would.'}</p>
          <div className="ws-call-log" role="log" aria-label="Call transcript" tabIndex="0" ref={logRef}>
            {lines.map((item) => (
              <p key={item.id} data-from={item.from} lang={lang}><small>{item.from === 'agent' ? agent.name || 'Agent' : 'Caller'}</small>{item.text}</p>
            ))}
          </div>
          <form className="ws-compare-form" onSubmit={submit}>
            <input type="text" lang={lang} aria-label="What the caller says" placeholder={language.ask || 'Type what a caller says'} maxLength="300" value={text} onChange={(event) => setText(event.target.value)} />
            <button type="submit" className="ws-pill" disabled={!text.trim() || thinking}>Send</button>
          </form>
          <div className="ws-call-buttons">
            {Recognition && (
              <button type="button" className="ws-pill" aria-pressed={listening} onClick={listen}><Icon name="mic" />{listening ? 'Stop' : 'Speak'}</button>
            )}
            <button type="button" className="ws-pill ws-end" onClick={end}>End call</button>
          </div>
        </>
      )}
      {noted.length > 0 && (
        <div className="va-noted" role="status">
          <b>Noted by the agent</b>
          {noted.map((item, i) => <p key={i}><span>{item.type}</span>{item.details}</p>)}
        </div>
      )}
      {saved.length > 0 && (
        <div className="va-saved">
          <p><b>Saved from calls</b><button type="button" className="ws-inline" onClick={() => setRecords(removeRecords(agent))}>Clear</button></p>
          <ul>{saved.slice(0, 8).map((item) => <li key={item.id}><b>{item.type}</b> {item.details}<small>{new Date(item.id).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}</small></li>)}</ul>
        </div>
      )}
      {offline && <p className="ws-call-note">The AI model can’t be reached, so simpler built-in rules are answering.</p>}
      {after?.ids.map((id) => {
        const workflow = workflows.find((item) => item.id === id);
        return workflow && <WorkflowRun key={`${after.id}-${id}`} workflow={workflow} trigger="call" questions={after.questions} {...runProps} />;
      })}
      {problem && <p className="ws-notice" role="alert">{problem}</p>}
      <p className="ws-call-note">
        {!voice && !indian && !serverReady() && 'No on-device voice was found, so the browser’s default is used. '}
        {!voice && indian && !serverReady() && `This browser has no ${language.name} voice, so another voice reads it approximately. Microsoft Edge, connected to the internet, has proper voices for more Indian languages. `}
        {voice && !voice.localService && 'The online voice sends what the agent says to the browser’s maker. '}
        {!voice && serverReady() && 'The voice is made by Microsoft’s speech service, so what the agent says is sent to it. '}
        {Recognition ? 'Speak uses your browser’s speech recognition, which may send the audio to the browser’s maker. ' : 'This browser can’t take speech, so type what the caller says. '}What the caller says is sent with this agent’s details to Neonic’s model to be answered. Saved details stay in this browser until you clear them, and are not sent to anyone.
      </p>
    </section>
  );
}

/* In this preview nothing writes the agent for you: the words you give only choose the closest template. */
/* The words that point to each template. A word counts only whole, or with a plain ending such as "s" or "ing". */
const TOPICS = {
  'Receptionist': 'reception receptionist greet front desk hours open opening address direction location',
  'Appointment booking': 'appointment book booking reservation reserve schedule slot clinic salon doctor',
  'Customer support': 'support complaint problem issue help refund return warranty broken',
  'Order enquiries': 'order delivery deliver track shipping shipment parcel food menu restaurant',
  'Sales discovery': 'sale sell lead prospect interested interest qualify demo offer',
  'Payment reminders': 'payment pay due overdue invoice bill emi loan collection',
  'Renewal reminders': 'renewal renew subscription expiry expire membership policy',
  'Property enquiries': 'property flat apartment house rent estate plot villa',
  'Cart recovery': 'cart abandoned checkout'
};
const ENDINGS = ['', 's', 'es', 'ed', 'd', 'ing'];
function closestTemplate(brief) {
  const heard = brief.toLowerCase().match(/[a-z]+/g) || [];
  let best = { score: 0, template: agentTemplates[0] };
  agentTemplates.forEach((template) => {
    const words = (TOPICS[template.label] || '').split(' ');
    const score = heard.filter((said) => words.some((word) => ENDINGS.some((end) => said === word + end))).length;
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
              <h2>Build a voice agent</h2>
              <p>Describe what it should do, then pick a language and voice. About 2 minutes.</p>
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

/* A setting on one line: its name, and a small dropdown at the end. */
function Pick({ label, note, value, onChange, disabled, children }) {
  return (
    <label className="va-line">
      <span>{label}{note && <small>{note}</small>}</span>
      <span className="va-select">
        <select value={value} disabled={disabled} onChange={(event) => onChange(event.target.value)}>{children}</select>
        <Icon name="chevron" />
      </span>
    </label>
  );
}

/* The answers are kept as text, one "words: reply" a line, and edited here a line at a time. */
function Answers({ value, lang, onChange }) {
  const rows = value ? value.split('\n').map((line) => {
    const colon = line.indexOf(':');
    return colon < 0 ? [line, ''] : [line.slice(0, colon), line.slice(colon + 1).replace(/^ /, '')];
  }) : [];
  const write = (next) => onChange(next.map(([listen, say]) => `${listen}: ${say}`).join('\n').slice(0, 3000));
  const set = (at, part, text) => write(rows.map((row, i) => (i === at ? row.map((old, j) => (j === part ? text : old)) : row)));
  return (
    <div className="va-answers">
      <p>Answers<small>When a caller says any of these words, it gives the reply. These are examples, so change them to yours.</small></p>
      <ul>
        {rows.map(([listen, say], i) => (
          <li key={i}>
            <input type="text" lang={lang} aria-label={`Words to listen for, answer ${i + 1}`} placeholder="Words to listen for" value={listen} onChange={(event) => set(i, 0, event.target.value.replace(/:/g, ''))} />
            <textarea rows="2" lang={lang} aria-label={`Reply, answer ${i + 1}`} placeholder="What to say" value={say} onChange={(event) => set(i, 1, event.target.value.replace(/\n/g, ' '))} />
            <button type="button" className="icon-btn" aria-label={`Remove answer ${i + 1}`} onClick={() => write(rows.filter((_, other) => other !== i))}><Icon name="close" /></button>
          </li>
        ))}
      </ul>
      <button type="button" className="ws-pill" onClick={() => write([...rows, ['', '']])}><Icon name="plus" />Add an answer</button>
    </div>
  );
}

export default function VoiceAgents({ agents, setAgents, agentId: openId, onAgent: setOpenId, onTemplate, workflows, setWorkflows, setGroups, workspaceId, savedVoices, setSavedVoices, myVoices, setMyVoices }) {
  const voices = useVoices();
  const [view, setView] = useState('agents');
  const agent = agents.find((item) => item.id === openId);
  const change = (key, value) => setAgents((all) => all.map((item) => (item.id === openId ? { ...item, [key]: value } : item)));
  const field = (key) => ({ value: agent[key], onChange: (event) => change(key, event.target.value) });

  /* An agent set to another language while its template had only English lines gets that language's. Lines you wrote stay. */
  useEffect(() => {
    if (!agent?.language || agent.language === 'en' || !templateOf(agent).englishOnly) return;
    const english = linesIn(templateOf(agent), 'en');
    if (LINES.every((key) => agent[key] === english[key])) setAgents((all) => all.map((item) => (item.id === agent.id ? { ...item, ...linesIn(templateOf(agent), agent.language, agent.dialect) } : item)));
  }, [openId]);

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
  /* Indian voices: those on this device first, else the browser's online ones, which send what is said to its maker. */
  const spoken = indian ? voices.filter((item) => item.lang.toLowerCase().startsWith(language.id)) : voices;
  const onDevice = spoken.filter((item) => item.localService);
  const offered = onDevice.some(isIndian) || (!indian && !spoken.some(isIndian)) ? onDevice : spoken;
  /* Unless a voice was picked by name, the style's man or woman decides, then the reader's own accent. */
  const gender = LIBRARY.find((item) => item.id === agent.style)?.gender;
  const local = (item) => item.lang.startsWith(navigator.language.slice(0, 2));
  const voice = offered.find((item) => item.name === agent.voice) || pickVoice([...offered].sort((a, b) => local(b) - local(a)), gender);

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
    <Page title={agent.name || 'Unnamed agent'} note="Changes are saved in this browser as you type." back={{ label: 'All agents', onClick: () => setOpenId(null) }}>
      <div className="ws-agent va-editor">
        <div className="va-edit">
          <section>
            <h2>Who it is</h2>
            <div className="va-pair">
              <label className="va-text">Agent name<input type="text" maxLength="40" {...field('name')} /></label>
              <label className="va-text">Business name<input type="text" maxLength="60" placeholder="Your business" {...field('business')} /></label>
            </div>
            <Pick label="Language" note={indian && `The example lines need checking by someone who speaks ${language.name}.`} value={language.id} onChange={(value) => speak(value, agent.dialect || 'standard')}>
              {languages.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
            </Pick>
            {styles && (
              <Pick label="Speaking style" note="Changes the words the agent uses. The voice itself has no regional accent." value={style} onChange={(value) => speak(language.id, value)}>
                {styles.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
              </Pick>
            )}
            {indian && (
              <label className="va-text">
                Business name in {language.name}
                <input type="text" lang={lang} maxLength="60" value={agent.businessIn?.[language.id] || ''} onChange={(event) => change('businessIn', { ...agent.businessIn, [language.id]: event.target.value })} />
                <small>Optional. If the voice says your business name wrong or skips it, spell it here in {language.name} letters.</small>
              </label>
            )}
          </section>

          <section>
            <h2>What it says</h2>
            {!untouched(agent) && (
              <button type="button" className="ws-pill ws-sample" onClick={useExamples}>Replace my lines with the {language.name} examples</button>
            )}
            <label className="va-text">Greeting<textarea rows="2" maxLength="300" lang={lang} {...field('greeting')} /></label>
            <Answers value={agent.answers} lang={lang} onChange={(value) => change('answers', value)} />
            <label className="va-text">When it doesn’t know<textarea rows="2" maxLength="300" lang={lang} {...field('fallback')} /></label>
          </section>

          <section>
            <h2>How it sounds</h2>
            <Pick label="Voice" value={serverReady() && !agent.voice ? '' : voice?.name || ''} disabled={!offered.length && !serverReady()} onChange={(value) => change('voice', value)}>
              {serverReady() && <option value="">AI voice (most natural)</option>}
              {!offered.length && !serverReady() && <option value="">{indian ? `No ${language.name} voice on this device` : 'No on-device voice'}</option>}
              {/* The maker and the language are already known here, so the name alone is shown. */}
              {offered.map((item) => <option key={item.name} value={item.name}>{item.name.replace(/^(Microsoft|Google) | [-(].*$/g, '')}{indian ? '' : ` · ${item.lang}`}</option>)}
            </Pick>
            <Pick
              label="Voice style"
              note="A pitch and speed from the Voices tab."
              value={styleChoices.some((item) => item.id === agent.style) ? agent.style : ''}
              onChange={(value) => {
                const picked = styleChoices.find((item) => item.id === value);
                apply({ style: picked?.id || '', pitch: picked?.pitch || 1, rate: picked?.rate || 1, voice: '' });
              }}
            >
              <option value="">Plain voice</option>
              {styleChoices.map((item) => <option key={item.id} value={item.id}>{item.name} · {item.mood}</option>)}
            </Pick>
            <label className="va-line va-speed">
              <span>Speaking speed</span>
              <input type="range" min="0.7" max="1.4" step="0.1" value={agent.rate} onChange={(event) => change('rate', Number(event.target.value))} />
              <b>{agent.rate.toFixed(1)}×</b>
            </label>
          </section>
        </div>
        <TestCall key={agent.id} agent={agent} voice={voice} spare={voices} workflows={workflows} setWorkflows={setWorkflows} setGroups={setGroups} workspaceId={workspaceId} />
      </div>
    </Page>
  );
}
