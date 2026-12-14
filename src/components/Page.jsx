/* The frame shared by the workspace pages. */
export function Page({ title, note, children }) {
  return (
    <div className="ws-page">
      <div className="ws-column">
        <h1>{title}</h1>
        <p className="ws-page-note">{note}</p>
        {children}
      </div>
    </div>
  );
}

export function Nothing({ children }) {
  return <p className="ws-nothing">{children}</p>;
}
