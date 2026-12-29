export function Footer() {
  return (
    <footer className="site-footer" data-testid="global-footer">
      <div className="site-footer__inner">
        <p className="footer-trust" data-testid="trust-line">
          Independent guide. Not a government website.
        </p>
        <ul className="footer-links">
          <li>
            <a className="footer-link" href="/about">
              About
            </a>
          </li>
          <li>
            <a className="footer-link" href="/about#corrections">
              Report a correction
            </a>
          </li>
        </ul>
      </div>
    </footer>
  );
}
