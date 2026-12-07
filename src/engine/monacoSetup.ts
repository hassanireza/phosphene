/**
 * Monaco, trimmed to what a read-only source viewer needs. This module is only
 * reached through a dynamic import() from CodePanel, so none of it (about a
 * megabyte of editor code plus one worker) is downloaded until a visitor
 * opens a film's source.
 */
import * as monaco from "monaco-editor/editor/editor.api.js";
import "monaco-editor/editor/browser/coreCommands.js";
import "monaco-editor/editor/browser/widget/codeEditor/codeEditorWidget.js";
import "monaco-editor/features/codicon/register.js";
import "monaco-editor/features/folding/register.js";
import "monaco-editor/features/find/register.js";
import "monaco-editor/features/stickyScroll/register.js";
import "monaco-editor/features/bracketMatching/register.js";
import "monaco-editor/features/clipboard/register.js";
import "monaco-editor/features/contextmenu/register.js";
import "monaco-editor/features/wordHighlighter/register.js";
import "monaco-editor/features/tokenization/register.js";
import "monaco-editor/features/smartSelect/register.js";
import "monaco-editor/languages/definitions/python/register.js";
import "monaco-editor/languages/definitions/javascript/register.js";
import "monaco-editor/languages/definitions/typescript/register.js";
import "monaco-editor/languages/definitions/html/register.js";
import "monaco-editor/languages/definitions/css/register.js";
import "monaco-editor/languages/definitions/shell/register.js";
import "monaco-editor/languages/definitions/markdown/register.js";
import EditorWorker from "monaco-editor/editor/editor.worker.js?worker";

self.MonacoEnvironment = {
  getWorker: () => new EditorWorker(),
};

export const THEME = "phosphene";

/** Black glass surface, bone text, spectral accents drawn from the dispersion palette. */
monaco.editor.defineTheme(THEME, {
  base: "vs-dark",
  inherit: true,
  rules: [
    { token: "", foreground: "c9cfd2" },
    { token: "comment", foreground: "66727a", fontStyle: "italic" },
    { token: "keyword", foreground: "b9a8dc" },
    { token: "keyword.flow", foreground: "b9a8dc" },
    { token: "string", foreground: "9fcfae" },
    { token: "string.escape", foreground: "c5e3cf" },
    { token: "number", foreground: "dcb98a" },
    { token: "number.float", foreground: "dcb98a" },
    { token: "type.identifier", foreground: "dccfa6" },
    { token: "tag", foreground: "ff96d6" },
    { token: "identifier", foreground: "c9cfd2" },
    { token: "delimiter", foreground: "8a959c" },
    { token: "operator", foreground: "6ee8ff" },
  ],
  colors: {
    "editor.background": "#0a0c0f",
    "editor.foreground": "#c9cfd2",
    "editor.lineHighlightBackground": "#00000000",
    "editor.lineHighlightBorder": "#00000000",
    "editor.selectionBackground": "#6ee8ff30",
    "editor.inactiveSelectionBackground": "#6ee8ff18",
    "editor.selectionHighlightBackground": "#6ee8ff18",
    "editor.wordHighlightBackground": "#6ee8ff18",
    "editor.findMatchBackground": "#ff96d644",
    "editor.findMatchHighlightBackground": "#ff96d622",
    "editorCursor.foreground": "#e6e3da",
    "editorLineNumber.foreground": "#444d53",
    "editorLineNumber.activeForeground": "#9aa3a8",
    "editorIndentGuide.background1": "#171b20",
    "editorIndentGuide.activeBackground1": "#39434a",
    "editorBracketMatch.background": "#6ee8ff1c",
    "editorBracketMatch.border": "#6ee8ff55",
    "editorBracketHighlight.foreground1": "#c9cfd2",
    "editorBracketHighlight.foreground2": "#b9a8dc",
    "editorBracketHighlight.foreground3": "#6ee8ff",
    "editorBracketHighlight.foreground4": "#dcb98a",
    "editorBracketHighlight.foreground5": "#9fcfae",
    "editorBracketHighlight.foreground6": "#ff96d6",
    "editorGutter.background": "#0a0c0f",
    "editorStickyScroll.background": "#0e1216",
    "editorStickyScrollHover.background": "#141a1f",
    "editorWidget.background": "#12161a",
    "editorWidget.border": "#2a3238",
    "input.background": "#0a0c0f",
    "input.border": "#2a3238",
    "focusBorder": "#6ee8ff66",
    "scrollbar.shadow": "#00000000",
    "scrollbarSlider.background": "#7c889126",
    "scrollbarSlider.hoverBackground": "#7c889145",
    "scrollbarSlider.activeBackground": "#7c889166",
    "editorOverviewRuler.border": "#00000000",
  },
});

export { monaco };
