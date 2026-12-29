/* The frame shared by the workspace pages. */
export function Page({ title, note, quiet, children }) {
  return (
    <div className="ws-page">
      <div className="ws-column">
        <h1 className={quiet ? 'sr-only' : undefined}>{title}</h1>
        {note && <p className="ws-page-note">{note}</p>}
        {children}
      </div>
    </div>
  );
}

export function Nothing({ children }) {
  return <p className="ws-nothing">{children}</p>;
}
