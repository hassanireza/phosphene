import { useState } from "react";
import { copyText } from "../../core/clipboard";
import { Env } from "../../core/Env";
import type { Film } from "../../domain/Film";
import { Icon } from "../Icon";

/** Title, one line of description, tags, a few specs and the command that renders the film. */
export function FilmInfo({ film }: { film: Film }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    if (await copyText(film.run)) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    }
  };

  return (
    <article className="info">
      <p className="info__eyebrow mono">
        <span>Film {film.number}</span>
        <span>{film.year}</span>
        <span>{film.duration}</span>
        <span>{film.languageLabel}</span>
      </p>
      <h2 className="info__title">{film.title}</h2>
      {film.subtitle && <p className="info__subtitle">{film.subtitle}</p>}
      <p className="info__blurb">{film.blurb}</p>

      <ul className="info__tags mono" aria-label="Tags">
        {film.tags.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>

      <dl className="info__specs">
        {film.specs.map((s) => (
          <div key={s.label}>
            <dt className="mono">{s.label}</dt>
            <dd>{s.value}</dd>
          </div>
        ))}
      </dl>

      {film.run && (
        <div className="info__run">
          <code className="mono">
            <span aria-hidden="true">$ </span>
            {film.run}
          </code>
          <button type="button" className="pbtn" aria-label={copied ? "Copied" : "Copy command"} onClick={copy}>
            <Icon name={copied ? "check" : "copy"} size={18} />
          </button>
        </div>
      )}

      {Env.hoverCapable && (
        <p className="info__keys mono">Space play / arrows seek / shift + arrows switch film / , . frame step / esc close</p>
      )}
    </article>
  );
}
