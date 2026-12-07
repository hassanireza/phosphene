import { Icon } from "./Icon";

const STACK = ["React 19", "TypeScript", "WebGL2", "Monaco", "Vite", "GitHub Actions"];

export function Footer() {
  return (
    <footer className="footer" id="colophon">
      <div className="footer__grid">
        <div>
          <h2 className="footer__title">Colophon</h2>
          <p className="footer__copy">
            Phosphene is a small archive of films made only from code. Designed and written by Reza Hassani.
          </p>
        </div>
        <ul className="footer__links mono">
          <li>
            <a href="https://hassanireza.github.io" target="_blank" rel="noreferrer">
              Portfolio <Icon name="arrowUpRight" size={16} />
            </a>
          </li>
          <li>
            <a href="https://github.com/hassanireza" target="_blank" rel="noreferrer">
              <Icon name="github" size={16} /> GitHub <Icon name="arrowUpRight" size={16} />
            </a>
          </li>
        </ul>
        <ul className="footer__stack mono" aria-label="Built with">
          {STACK.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
      </div>
      <p className="footer__mark" aria-hidden="true">Phosphene</p>
      <p className="footer__fine mono">Vol. 01 / {new Date().getFullYear()}</p>
    </footer>
  );
}
