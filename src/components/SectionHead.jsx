import Reveal from './Reveal.jsx';

export default function SectionHead({ eyebrow, id, title, children }) {
  return (
    <Reveal as="header" className="section-head">
      <p className="eyebrow">{eyebrow}</p>
      <h2 id={id}>{title}</h2>
      {children && <p>{children}</p>}
    </Reveal>
  );
}
