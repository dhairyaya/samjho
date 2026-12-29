export function RecheckNotice() {
  return (
    <section
      className="recheck-notice"
      data-testid="recheck-notice"
      aria-labelledby="recheck-heading"
    >
      <h1 id="recheck-heading" className="recheck-title">
        Being re-checked
      </h1>
      <p className="recheck-copy">
        Some details are being re-checked, so they are hidden until verified.
        Check the official source or come back later.
      </p>
      <a className="button-primary" href="/">
        Home
      </a>
    </section>
  );
}
