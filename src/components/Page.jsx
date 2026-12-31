import Icon from './Icon.jsx';
/* The frame shared by the workspace pages. */
export function Page({ title, note, quiet, back, children }) {
  return (
    <div className="ws-page">
      <div className="ws-column">
        {/* `back` is { label, onClick }: an arrow to the left of the title. */}
        {back ? (
          <div className="ws-titled">
            <button type="button" className="icon-btn" aria-label={back.label} title={back.label} onClick={back.onClick}><Icon name="back" /></button>
            <h1>{title}</h1>
          </div>
        ) : <h1 className={quiet ? 'sr-only' : undefined}>{title}</h1>}
        {note && <p className="ws-page-note">{note}</p>}
        {children}
      </div>
    </div>
  );
}

export function Nothing({ children }) {
  return <p className="ws-nothing">{children}</p>;
}
