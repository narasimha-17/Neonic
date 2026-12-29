import Icon from './Icon.jsx';
import '../studio.css';

/* The large picture tiles of the studio pages. */
export default function Tiles({ items, onPick }) {
  return (
    <ul className="is-tiles">
      {items.map((tool) => (
        <li key={tool.title}>
          <button type="button" onClick={() => onPick(tool)}>
            <img src={tool.photo} alt="" />
            <span><b>{tool.title}</b><small>{tool.text}</small></span>
            <Icon name="arrow" />
          </button>
        </li>
      ))}
    </ul>
  );
}
