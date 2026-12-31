import { Fragment, useEffect, useLayoutEffect, useRef, useState } from 'react';
import Icon from './Icon.jsx';
import { StepMark, TRIGGERS } from './FlowCanvas.jsx';
import { workflowSteps } from '../data/workspace.js';

/*
 * The canvas of the node editor, worked like n8n's: drag a node to move it (its connectors follow), drag
 * the background to pan, scroll to pan, Ctrl+scroll to zoom, and drop a node from the list anywhere, or
 * on a connector to put it in between. `spots` is where each node sits, the trigger first.
 */
const NODE = 100; /* a node's width */
const TILE = 60; /* its square */
const SPACING = 150; /* between nodes that haven't been placed by hand */
export const DRAG_TYPE = 'application/x-neonic-node';

/* Where every node is: the saved place, or just after the node before it. */
export function placesOf(spots, count) {
  const places = [];
  for (let k = 0; k < count; k += 1) places.push(spots?.[k] || (k ? [places[k - 1][0] + SPACING, places[k - 1][1]] : [0, 0]));
  return places;
}

/* The ports of a node: where a connector arrives and where one leaves. */
const inPort = ([x, y]) => [x + (NODE - TILE) / 2, y + TILE / 2];
const outPort = ([x, y]) => [x + (NODE + TILE) / 2, y + TILE / 2];
const middle = (from, to) => [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2];
const curve = ([x1, y1], [x2, y2]) => {
  const bend = Math.max(36, Math.abs(x2 - x1) / 2);
  return `M ${x1} ${y1} C ${x1 + bend} ${y1}, ${x2 - bend} ${y2}, ${x2} ${y2}`;
};
const clamp = (zoom) => Math.min(1.8, Math.max(0.4, zoom));
const kindOf = (id) => {
  const step = workflowSteps[id];
  return step.tool ? 'AI and tools' : step.agent ? 'Agent' : step.real ? 'Action' : 'Simulated';
};

export default function FlowGraph({ trigger, steps, spots, picked, gap, full, hint, onPick, onGap, onPlace, onDrop, onTidy }) {
  const box = useRef(null);
  const [view, setView] = useState({ x: 40, y: 40, zoom: 1 });
  const [drag, setDrag] = useState(null); /* a node being moved, or the background being panned */
  const moved = useRef(false); /* so letting go after a drag isn't taken for a click */
  const [icon, when] = TRIGGERS[trigger] || TRIGGERS.manual;

  const places = placesOf(spots, steps.length + 1).map((place, k) => (drag?.node === k ? drag.at : place));
  const last = places[places.length - 1];
  const end = [outPort(last)[0] + 46, outPort(last)[1]];

  /* Shows the whole workflow, centred, without blowing a short one up. */
  const fit = (at = places) => {
    const { clientWidth: width, clientHeight: height } = box.current;
    const xs = at.map((place) => place[0]);
    const ys = at.map((place) => place[1]);
    const [left, top] = [Math.min(...xs), Math.min(...ys)];
    const [wide, tall] = [Math.max(...xs) + NODE + 50 - left, Math.max(...ys) + TILE + 56 - top];
    const zoom = clamp(Math.min(1, (width - 40) / wide, (height - 70) / tall));
    setView({ zoom, x: (width - wide * zoom) / 2 - left * zoom, y: (height - tall * zoom) / 2 - top * zoom });
  };
  useLayoutEffect(() => fit(), []);

  /* A node picked or added out of sight is brought into view. */
  useEffect(() => {
    if (picked === null) return;
    const [x, y] = places[picked];
    const { clientWidth: width, clientHeight: height } = box.current;
    setView((now) => {
      const shift = (at, size, room) => (at < 12 ? 12 - at : at + size > room - 12 ? room - 12 - size - at : 0);
      return { ...now, x: now.x + shift(now.x + x * now.zoom, NODE * now.zoom, width), y: now.y + shift(now.y + y * now.zoom, (TILE + 48) * now.zoom, height) };
    });
  }, [picked, steps.length]);

  /* Zooms about a point of the canvas, keeping what is under it where it is. */
  const zoomBy = (factor, px = box.current.clientWidth / 2, py = box.current.clientHeight / 2) => setView((now) => {
    const zoom = clamp(now.zoom * factor);
    const k = zoom / now.zoom;
    return { zoom, x: px - (px - now.x) * k, y: py - (py - now.y) * k };
  });

  /* React's wheel events can't stop the page scrolling, so this one is added by hand. */
  useEffect(() => {
    const element = box.current;
    const wheel = (event) => {
      event.preventDefault();
      if (event.ctrlKey || event.metaKey) {
        const rect = element.getBoundingClientRect();
        zoomBy(Math.exp(-event.deltaY * 0.004), event.clientX - rect.left, event.clientY - rect.top);
      } else {
        setView((now) => ({ ...now, x: now.x - event.deltaX, y: now.y - event.deltaY }));
      }
    };
    element.addEventListener('wheel', wheel, { passive: false });
    return () => element.removeEventListener('wheel', wheel);
  }, []);

  const down = (event, node) => {
    if (event.button !== 0 || (node === undefined && event.target.closest('button'))) return;
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    moved.current = false;
    const from = node === undefined ? [view.x, view.y] : places[node];
    setDrag({ node, from, at: from, start: [event.clientX, event.clientY] });
  };
  const move = (event) => {
    if (!drag) return;
    const [dx, dy] = [event.clientX - drag.start[0], event.clientY - drag.start[1]];
    if (!moved.current && Math.hypot(dx, dy) < 4) return;
    moved.current = true;
    if (drag.node === undefined) setView((now) => ({ ...now, x: drag.from[0] + dx, y: drag.from[1] + dy }));
    else setDrag({ ...drag, at: [drag.from[0] + dx / view.zoom, drag.from[1] + dy / view.zoom] });
  };
  const up = () => {
    if (drag?.node !== undefined && moved.current) onPlace(places.map((place) => place.map(Math.round)), drag.node);
    setDrag(null);
  };
  const handlers = (node) => ({ onPointerDown: (event) => down(event, node), onPointerMove: move, onPointerUp: up, onPointerCancel: () => setDrag(null) });

  /* A node dragged in from the list: onto a connector it goes in between, anywhere else at the end. */
  const drop = (event) => {
    const id = event.dataTransfer.getData(DRAG_TYPE);
    if (!workflowSteps[id] || full) return;
    event.preventDefault();
    const rect = box.current.getBoundingClientRect();
    const point = [(event.clientX - rect.left - view.x) / view.zoom, (event.clientY - rect.top - view.y) / view.zoom];
    const on = steps.findIndex((_, i) => {
      const at = middle(outPort(places[i]), inPort(places[i + 1]));
      return Math.hypot(point[0] - at[0], point[1] - at[1]) < 40;
    });
    /* In between, it takes its place in the row; at the end it stays where it was let go. */
    onDrop(id, on < 0 ? steps.length : on, on < 0 ? [Math.round(point[0] - NODE / 2), Math.round(point[1] - TILE / 2)] : undefined, places);
  };

  const plus = (place, [x, y]) => (
    <button type="button" className="fb-plus" style={{ left: x, top: y }} aria-label={place === steps.length ? 'Add a step at the end' : `Add a step before step ${place + 1}`} aria-pressed={gap === place} disabled={full} onClick={() => onGap(place)}>
      <svg viewBox="0 0 12 12" aria-hidden="true"><path d="M6 2v8M2 6h8" /></svg>
    </button>
  );

  return (
    <div
      className="fb-canvas"
      ref={box}
      data-panning={drag && drag.node === undefined ? '' : undefined}
      style={{ backgroundPosition: `${view.x}px ${view.y}px`, backgroundSize: `${18 * view.zoom}px ${18 * view.zoom}px` }}
      onDragOver={(event) => { if (event.dataTransfer.types.includes(DRAG_TYPE)) event.preventDefault(); }}
      onDrop={drop}
      {...handlers()}
    >
      <div className="fb-world" style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.zoom})` }}>
        <svg className="fb-wires" aria-hidden="true">
          {steps.map((_, i) => {
            const [x, y] = inPort(places[i + 1]);
            return (
              <Fragment key={i}>
                <path d={curve(outPort(places[i]), [x - 8, y])} />
                <polygon points={`${x - 10},${y - 5} ${x - 3},${y} ${x - 10},${y + 5}`} />
              </Fragment>
            );
          })}
          {!full && <path className="fb-dashed" d={`M ${outPort(last)[0]} ${end[1]} H ${end[0]}`} />}
        </svg>

        {places.map((place, k) => {
          const id = steps[k - 1];
          return (
            <button
              key={k ? `${id}-${k}` : 'trigger'}
              type="button"
              className={k ? 'fb-node' : 'fb-node fb-trigger'}
              style={{ left: place[0], top: place[1] }}
              aria-pressed={picked === k}
              {...handlers(k)}
              onClick={() => { if (!moved.current) onPick(k); moved.current = false; }}
            >
              {k ? <StepMark id={id} title={undefined} /> : <i style={{ '--hue': 350 }}><Icon name={icon} /></i>}
              <b>{k ? workflowSteps[id].label : when}</b>
              <small>{k ? kindOf(id) : 'Trigger'}</small>
            </button>
          );
        })}

        {steps.map((_, i) => <Fragment key={i}>{plus(i, middle(outPort(places[i]), inPort(places[i + 1])))}</Fragment>)}
        {!full && plus(steps.length, end)}
      </div>

      <p className="fb-hint">{hint}</p>
      <div className="fb-zoom" role="group" aria-label="Canvas view">
        <button type="button" onClick={() => zoomBy(1.2)} aria-label="Zoom in" title="Zoom in">+</button>
        <button type="button" onClick={() => zoomBy(1 / 1.2)} aria-label="Zoom out" title="Zoom out">−</button>
        <button type="button" onClick={() => fit()}>Fit</button>
        <button type="button" onClick={() => { onTidy(); fit(placesOf(null, steps.length + 1)); }}>Tidy up</button>
      </div>
    </div>
  );
}
