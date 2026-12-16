import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import Icon from './Icon.jsx';
import { Head, download } from './BIParts.jsx';
import { Chart, ChartTable, csvOfChart } from './BIChart.jsx';
import { SUGGESTIONS, ask } from '../data/biTable.js';

const bold = (text) => text.split(/\*\*(.+?)\*\*/g).map((part, i) => (i % 2 ? <b key={i}>{part}</b> : part));

function Answer({ item, onStudio, onPin, onFull }) {
  const [table, setTable] = useState(false);
  const { result } = item;
  if (!result.ok) return <p className="bi-say">{item.text}</p>;
  const { cfg, data } = result;
  const title = result.answer.replace(/\*\*/g, '');
  return (
    <div className="bi-say">
      <p>{bold(result.answer)}</p>
      <ul className="bi-read" aria-label="How I read the question">
        {result.reading.map(([key, value]) => <li key={key + value}><span>{key}</span>{value}</li>)}
      </ul>
      {result.scalar !== undefined && <p className="bi-scalar"><b>{result.scalar.toLocaleString('en-US', { maximumFractionDigits: 2 })}</b></p>}
      {data && data.categories.length > 0 && (
        <div className="bi-mini-chart">
          <Chart data={data} type={cfg.type} height={cfg.type === 'bar' ? 200 : 230} label={title} />
          {table && <ChartTable data={data} />}
        </div>
      )}
      <div className="bi-say-actions">
        <button type="button" className="bi-ghost bi-tiny" onClick={() => onStudio(cfg)}><Icon name="wand" />Open in Chart studio</button>
        {data && <button type="button" className="bi-ghost bi-tiny" aria-pressed={table} onClick={() => setTable((on) => !on)}>{table ? 'Hide table' : 'Table'}</button>}
        {data && <button type="button" className="bi-ghost bi-tiny" onClick={() => onPin(cfg, title.split(':')[0])}>Pin to dashboard</button>}
        {data && <button type="button" className="bi-ghost bi-tiny" onClick={() => onFull({ cfg, title: title.split(':')[0] })}>Big screen</button>}
        {data && <button type="button" className="bi-ghost bi-tiny" onClick={() => download('neonic-bi-answer.csv', csvOfChart(data))}>CSV</button>}
      </div>
    </div>
  );
}

export default function Ask({ table, source, onStudio, onPin, onFull, side = false }) {
  const [log, setLog] = useState([]);
  const [draft, setDraft] = useState('');
  const next = useRef(0);
  const logRef = useRef(null);
  const boxRef = useRef(null);
  const ideas = useMemo(() => SUGGESTIONS.filter((text) => ask(text, table, source).ok), [table, source]);

  useLayoutEffect(() => {
    const box = boxRef.current;
    box.style.height = 'auto';
    box.style.height = `${Math.min(box.scrollHeight, 120)}px`;
  }, [draft]);
  useEffect(() => { if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight; }, [log]);

  const send = (text) => {
    const question = text.trim();
    if (!question) return;
    const result = ask(question, table, source);
    setLog((all) => [...all, { id: ++next.current, role: 'user', text: question }, { id: ++next.current, role: 'bot', text: result.ok ? result.answer : result.message, result }]);
    setDraft('');
  };

  return (
    <section className={side ? 'bi-ask bi-ask-side' : 'bi-card bi-ask'} aria-label="Ask data">
      {side ? (
        <p className="bi-chatdock-note"><span className="bi-sample" title="There is no AI model here. Questions are matched to your columns with fixed rules.">No AI model</span>Reading {table.rows.length.toLocaleString('en-US')} rows, {table.columns.length} columns</p>
      ) : (
        <Head icon="chat" title="Ask data" note={`Reading the pipeline output: ${table.rows.length.toLocaleString('en-US')} rows, ${table.columns.length} columns`}>
          <span className="bi-sample" title="There is no AI model here. Questions are matched to your columns with fixed rules.">No AI model</span>
        </Head>
      )}
      <div className="bi-log" ref={logRef} role="log" aria-live="polite" aria-label="Conversation">
        <div className="bi-msg" data-role="bot">
          <p className="bi-say">I can answer questions about the output table of your pipeline. There’s no AI model behind me: I match your words to the columns ({table.columns.join(', ')}) and work the answer out from the rows. Name a measure and a column, like “revenue by country”.</p>
        </div>
        {log.map((item) => (
          <div key={item.id} className="bi-msg" data-role={item.role}>
            {item.role === 'user' ? <p className="bi-me-say">{item.text}</p> : <Answer item={item} onStudio={onStudio} onPin={onPin} onFull={onFull} />}
          </div>
        ))}
      </div>
      {ideas.length > 0 && (
        <div className="bi-ideas" role="group" aria-label="Questions to try">
          {ideas.map((text) => <button key={text} type="button" onClick={() => send(text)}>{text}</button>)}
        </div>
      )}
      <form className="bi-ask-form" onSubmit={(event) => { event.preventDefault(); send(draft); }}>
        <textarea
          ref={boxRef}
          rows="1"
          aria-label="Ask a question about your data"
          placeholder="Ask about your data, for example “top 3 categories by revenue”"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); send(draft); } }}
        />
        <button type="submit" className="bi-send" aria-label="Send" disabled={!draft.trim()}><Icon name="arrow" /></button>
      </form>
    </section>
  );
}
