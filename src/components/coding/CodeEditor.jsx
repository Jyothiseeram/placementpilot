import { useState } from "react";
import { Copy, Play, RotateCcw, Save, Send } from "lucide-react";
import Button from "../ui/Button.jsx";
import Select from "../ui/Select.jsx";
import { CODING_LANGUAGES } from "../../services/codingService.js";

/**
 * Zero-dependency accessible code editor with line numbers, Tab indentation,
 * language selection, copy/reset actions, draft saving, and Run/Submit triggers.
 */
function CodeEditor({
  language,
  code,
  onLanguageChange,
  onCodeChange,
  onReset,
  onSaveDraft,
  onExecuteAttempt,
  executionEnabled = false,
  isSavingDraft = false,
  isExecuting = false,
}) {
  const [copied, setCopied] = useState(false);

  const lineCount = Math.max(12, String(code || "").split("\n").length);
  const lineNumbers = Array.from({ length: lineCount }, (_, idx) => idx + 1);

  const languageOptions = CODING_LANGUAGES.map((lang) => ({
    value: lang.id,
    label: lang.label,
  }));

  async function handleCopy() {
    try {
      await navigator.clipboard?.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  function handleKeyDown(event) {
    if (event.key === "Tab" && !event.shiftKey && !event.ctrlKey && !event.metaKey) {
      event.preventDefault();
      const target = event.currentTarget;
      const start = target.selectionStart ?? 0;
      const end = target.selectionEnd ?? 0;
      const nextValue = `${code.slice(0, start)}  ${code.slice(end)}`;
      onCodeChange(nextValue);

      requestAnimationFrame(() => {
        target.selectionStart = start + 2;
        target.selectionEnd = start + 2;
      });
    }
  }

  return (
    <div className="pp-editor-shell">
      <div className="pp-editor-toolbar">
        <div className="pp-editor-toolbar__lang">
          <Select
            id="coding-language-select"
            label="Language (Editor)"
            options={languageOptions}
            value={language}
            onChange={(e) => onLanguageChange(e.target.value)}
            disabled={isSavingDraft || isExecuting}
          />
        </div>

        <div className="pp-editor-toolbar__actions">
          <Button
            variant="outline"
            size="sm"
            onClick={handleCopy}
            disabled={!code}
          >
            <Copy size={14} aria-hidden="true" />
            <span>{copied ? "Copied" : "Copy"}</span>
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={onReset}
            disabled={isSavingDraft || isExecuting}
          >
            <RotateCcw size={14} aria-hidden="true" />
            <span>Reset</span>
          </Button>
        </div>
      </div>

      <div className="pp-editor-surface">
        <div className="pp-editor-gutter" aria-hidden="true">
          {lineNumbers.map((num) => (
            <span key={num} className="pp-editor-gutter__line">
              {num}
            </span>
          ))}
        </div>

        <textarea
          id="coding-source-editor"
          aria-label="Source code editor"
          aria-describedby="coding-editor-hint"
          className="pp-editor-textarea"
          value={code}
          onChange={(e) => onCodeChange(e.target.value)}
          onKeyDown={handleKeyDown}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          rows={Math.max(14, lineCount)}
          disabled={isSavingDraft}
        />
      </div>

      <span id="coding-editor-hint" className="pp-editor-hint">
        {executionEnabled
          ? "Press Tab to indent by 2 spaces."
          : "Draft editor mode (live code execution coming soon). Press Tab to indent by 2 spaces."}
      </span>

      <div className="pp-editor-footer">
        <Button
          variant="outline"
          size="sm"
          onClick={onSaveDraft}
          loading={isSavingDraft}
          disabled={isSavingDraft || isExecuting}
        >
          <Save size={14} aria-hidden="true" />
          <span>Save Draft Attempt</span>
        </Button>

        <div className="pp-editor-footer__exec">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => onExecuteAttempt("run")}
            loading={isExecuting}
            disabled={!executionEnabled || isSavingDraft || isExecuting}
            title={
              executionEnabled
                ? "Run code against sample cases"
                : "Live code execution is coming soon"
            }
          >
            <Play size={14} aria-hidden="true" />
            <span>{executionEnabled ? "Run Code" : "Run Code (Coming Soon)"}</span>
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => onExecuteAttempt("submit")}
            loading={isExecuting}
            disabled={!executionEnabled || isSavingDraft || isExecuting}
            title={
              executionEnabled
                ? "Submit solution for grading"
                : "Automated grading is coming soon"
            }
          >
            <Send size={14} aria-hidden="true" />
            <span>
              {executionEnabled ? "Submit Solution" : "Submit (Coming Soon)"}
            </span>
          </Button>
        </div>
      </div>
    </div>
  );
}

export default CodeEditor;
