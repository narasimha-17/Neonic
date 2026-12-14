import { useRef, useState } from 'react';
import Reveal from './Reveal.jsx';
import SectionHead from './SectionHead.jsx';
import Icon from './Icon.jsx';
import { UserMessage, AssistantMessage } from './Messages.jsx';
import { showcase } from '../data/content.js';

export default function Showcase({ onTry }) {
  const [selected, setSelected] = useState(0);
  const listRef = useRef(null);
  const tabs = useRef([]);

  const select = (index) => {
    setSelected(index);
    const list = listRef.current;
    const tab = tabs.current[index];
    list.scrollTo({ left: tab.offsetLeft - (list.clientWidth - tab.offsetWidth) / 2 });
  };

  const onKeyDown = (event) => {
    const moves = { ArrowRight: selected + 1, ArrowLeft: selected - 1, Home: 0, End: showcase.length - 1 };
    if (!(event.key in moves)) return;
    event.preventDefault();
    const next = (moves[event.key] + showcase.length) % showcase.length;
    select(next);
    tabs.current[next].focus();
  };

  return (
    <section className="section section-tint" id="product" aria-labelledby="product-title">
      <div className="container">
        <SectionHead eyebrow="Product" id="product-title" title={<>One AI. <span className="gradient-text">Multiple Possibilities.</span></>}>
          Pick a way of working and see how a conversation with Neonic could go.
        </SectionHead>

        <Reveal className="showcase">
          <div className="tabs" role="tablist" aria-label="Example workflows" ref={listRef} onKeyDown={onKeyDown}>
            {showcase.map((item, i) => (
              <button
                key={item.id}
                ref={(node) => { tabs.current[i] = node; }}
                type="button"
                role="tab"
                className="tab"
                id={`tab-${item.id}`}
                aria-controls={`panel-${item.id}`}
                aria-selected={selected === i}
                tabIndex={selected === i ? 0 : -1}
                onClick={() => select(i)}
              >
                <Icon name={item.icon} />{item.tab}
              </button>
            ))}
          </div>

          {/* Panels share one grid cell, so switching tabs never changes the page height. */}
          <div className="panels">
            {showcase.map((item, i) => (
              <div
                key={item.id}
                className={`panel${selected === i ? ' is-active' : ''}`}
                role="tabpanel"
                id={`panel-${item.id}`}
                aria-labelledby={`tab-${item.id}`}
                tabIndex="0"
              >
                <div className="panel-info">
                  <h3>{item.heading}</h3>
                  <p>{item.text}</p>
                  <ul>{item.points.map((point) => <li key={point}><Icon name="check" />{point}</li>)}</ul>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => onTry(item.prompt)}>
                    Try this in the demo<Icon name="arrow" />
                  </button>
                </div>
                <div className="panel-chat">
                  <UserMessage text={item.prompt} />
                  <AssistantMessage blocks={item.reply} />
                </div>
              </div>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
