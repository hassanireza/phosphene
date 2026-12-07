import { useEffect, useRef, useState } from "react";
import type { editor as MonacoEditor } from "monaco-editor";
import { copyText } from "../../core/clipboard";
import type { Film } from "../../domain/Film";
import { Icon } from "../Icon";

const cache = new Map<string, string>();

/** Fetches and memoises source files so switching back to a film is instant. */
class SourceLoader {
  private constructor() {}

  static async load(url: string): Promise<string> {
    const hit = cache.get(url);
    if (hit !== undefined) return hit;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Could not load ${url}`);
    const text = await res.text();
    cache.set(url, text);
    return text;
  }
}

type Engine = "loading" | "monaco" | "plain";

/**
 * Read-only Monaco editor for the film's source. One editor instance lives for
 * the whole theater visit; changing film swaps its model text and language.
 * If Monaco cannot load, the code is still shown as plain monospaced text.
 */
export function CodePanel({ film }: { film: Film }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const editorRef = useRef<MonacoEditor.IStandaloneCodeEditor | null>(null);
  const [text, setText] = useState<string | null>(() => cache.get(film.codeUrl) ?? null);
  const [failed, setFailed] = useState(false);
  const [engine, setEngine] = useState<Engine>("loading");
  const [wrap, setWrap] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let off = false;
    setFailed(false);
    const cached = cache.get(film.codeUrl);
    if (cached !== undefined) {
      setText(cached);
      return;
    }
    setText(null);
    SourceLoader.load(film.codeUrl)
      .then((t) => !off && setText(t))
      .catch(() => !off && setFailed(true));
    return () => {
      off = true;
    };
  }, [film.codeUrl]);

  useEffect(() => {
    if (text === null) return;
    let off = false;
    import("../../engine/monacoSetup")
      .then(({ monaco, THEME }) => {
        const host = hostRef.current;
        if (off || !host) return;
        const existing = editorRef.current;
        if (existing) {
          const model = existing.getModel();
          if (model) {
            model.setValue(text);
            monaco.editor.setModelLanguage(model, film.code.language);
          }
          existing.setScrollTop(0);
        } else {
          editorRef.current = monaco.editor.create(host, {
            value: text,
            language: film.code.language,
            theme: THEME,
            readOnly: true,
            domReadOnly: true,
            automaticLayout: true,
            minimap: { enabled: false },
            fontFamily: '"JetBrains Mono", ui-monospace, "SFMono-Regular", Menlo, monospace',
            fontSize: window.innerWidth < 700 ? 12 : 13,
            lineHeight: window.innerWidth < 700 ? 19 : 21,
            tabSize: 4,
            detectIndentation: false,
            renderLineHighlight: "none",
            guides: { indentation: true, highlightActiveIndentation: true, bracketPairs: true },
            bracketPairColorization: { enabled: true },
            stickyScroll: { enabled: true, maxLineCount: 3 },
            folding: true,
            foldingHighlight: false,
            showFoldingControls: "mouseover",
            lineNumbersMinChars: 3,
            padding: { top: 14, bottom: 20 },
            scrollBeyondLastLine: false,
            smoothScrolling: true,
            overviewRulerLanes: 0,
            hideCursorInOverviewRuler: true,
            overviewRulerBorder: false,
            scrollbar: { verticalScrollbarSize: 8, horizontalScrollbarSize: 8, alwaysConsumeMouseWheel: false },
            contextmenu: false,
            wordWrap: "off",
            ariaLabel: `${film.code.filename}, read-only source`,
          });
        }
        setEngine("monaco");
      })
      .catch(() => !off && setEngine("plain"));
    return () => {
      off = true;
    };
  }, [text, film.code.language, film.code.filename]);

  useEffect(() => {
    editorRef.current?.updateOptions({ wordWrap: wrap ? "on" : "off" });
  }, [wrap, engine]);

  useEffect(
    () => () => {
      editorRef.current?.dispose();
      editorRef.current = null;
    },
    [],
  );

  const copy = async () => {
    if (text === null) return;
    if (await copyText(text)) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    }
  };

  return (
    <section className="code" aria-label={`Source of ${film.title}`}>
      <header className="code__head">
        <div className="code__file mono">
          <Icon name="code" size={16} />
          <span className="code__name">{film.code.filename}</span>
          <span className="code__lang">{film.languageLabel}</span>
        </div>
        <div className="code__tools">
          <button type="button" className="pbtn" aria-label="Toggle line wrap" aria-pressed={wrap} onClick={() => setWrap((w) => !w)}>
            <Icon name="wrap" size={18} />
          </button>
          <button type="button" className="pbtn" aria-label={copied ? "Copied" : "Copy source"} onClick={copy}>
            <Icon name={copied ? "check" : "copy"} size={18} />
          </button>
          <a className="pbtn" aria-label="Download source" href={film.codeUrl} download={film.code.filename}>
            <Icon name="download" size={18} />
          </a>
        </div>
      </header>

      <div className="code__body">
        <div ref={hostRef} className="code__editor" data-engine={engine} />
        {engine === "plain" && text !== null && (
          <pre className="code__plain mono" tabIndex={0}>
            {text}
          </pre>
        )}
        {engine !== "plain" && text === null && !failed && <p className="code__status mono">Loading source</p>}
        {failed && <p className="code__status mono">The source could not be loaded.</p>}
      </div>
    </section>
  );
}

