import React, { useState, useEffect, useRef, useCallback } from "react";
import { getSettings, saveSettings } from "../utils/storage";
import { normalizeDomain } from "../utils/domain";
import { DEFAULT_DOMAINS, DEFAULT_TRIGGER_KEYWORD } from "../types/settings";
import type { Settings } from "../types/settings";

type Toast = "saved" | "error" | null;

export function Options() {
  const [domains, setDomains] = useState<string[]>([]);
  const [newDomain, setNewDomain] = useState("");
  const [inputError, setInputError] = useState("");
  const [triggerKeyword, setTriggerKeyword] = useState(DEFAULT_TRIGGER_KEYWORD);
  const [triggerError, setTriggerError] = useState("");
  const [toast, setToast] = useState<Toast>(null);
  const [loading, setLoading] = useState(true);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const currentDomainsRef = useRef<string[]>([]);
  const currentTriggerRef = useRef(DEFAULT_TRIGGER_KEYWORD);

  useEffect(() => {
    getSettings().then((s) => {
      setDomains(s.enabledDomains);
      currentDomainsRef.current = s.enabledDomains;
      const kw = s.triggerKeyword ?? DEFAULT_TRIGGER_KEYWORD;
      setTriggerKeyword(kw);
      currentTriggerRef.current = kw;
      setLoading(false);
    });
  }, []);

  const persist = useCallback((patch: Partial<Settings>) => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      const settings: Settings = {
        enabledDomains: currentDomainsRef.current,
        triggerKeyword: currentTriggerRef.current,
        ...patch,
      };
      saveSettings(settings)
        .then(() => {
          setToast("saved");
          setTimeout(() => setToast(null), 1800);
        })
        .catch(() => {
          setToast("error");
          setTimeout(() => setToast(null), 3000);
        });
    }, 400);
  }, []);

  const removeDomain = useCallback(
    (domain: string) => {
      setDomains((prev) => {
        const updated = prev.filter((d) => d !== domain);
        currentDomainsRef.current = updated;
        persist({ enabledDomains: updated });
        return updated;
      });
    },
    [persist]
  );

  const addDomain = useCallback(() => {
    const normalized = normalizeDomain(newDomain);
    if (!normalized) {
      setInputError("Please enter a valid domain.");
      return;
    }
    if (!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(normalized)) {
      setInputError("Invalid domain format (e.g. example.com).");
      return;
    }
    if (domains.includes(normalized)) {
      setInputError("This domain is already in the list.");
      return;
    }
    setInputError("");
    setNewDomain("");
    setDomains((prev) => {
      const updated = [...prev, normalized];
      currentDomainsRef.current = updated;
      persist({ enabledDomains: updated });
      return updated;
    });
  }, [newDomain, domains, persist]);

  const restoreDefaults = useCallback(() => {
    setDomains((prev) => {
      const merged = [...new Set([...prev, ...DEFAULT_DOMAINS])];
      currentDomainsRef.current = merged;
      persist({ enabledDomains: merged });
      return merged;
    });
  }, [persist]);

  const saveTriggerKeyword = useCallback((kw: string) => {
    const trimmed = kw.trim();
    if (!trimmed) {
      setTriggerError("Trigger keyword cannot be empty.");
      return;
    }
    if (!/^[a-zA-Z0-9_-]+$/.test(trimmed)) {
      setTriggerError("Use only letters, numbers, hyphens, or underscores.");
      return;
    }
    setTriggerError("");
    currentTriggerRef.current = trimmed;
    persist({ triggerKeyword: trimmed });
  }, [persist]);

  if (loading) {
    return (
      <div className="options-root">
        <div className="options-loading">Loading…</div>
      </div>
    );
  }

  return (
    <div className="options-root">
      <header className="options-header">
        <div className="options-logo">
          <svg width="28" height="28" viewBox="0 0 28 28" fill="none" aria-hidden="true">
            <rect x="2" y="8" width="24" height="16" rx="3" fill="#6366f1" opacity="0.15" />
            <rect x="2" y="8" width="24" height="16" rx="3" stroke="#6366f1" strokeWidth="1.5" />
            <rect x="2" y="4" width="10" height="7" rx="2" fill="#6366f1" />
            <line x1="14" y1="14" x2="14" y2="20" stroke="#6366f1" strokeWidth="2" strokeLinecap="round" />
            <polyline points="11,18 14,21 17,18" stroke="#6366f1" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          </svg>
          <h1 className="options-title">TabDrop</h1>
        </div>
        <p className="options-subtitle">
          Type <code>\{triggerKeyword}</code> in a prompt to open the tab picker on these sites.
        </p>
      </header>

      <main className="options-main">
        <section className="options-section">
          <h2 className="options-section-title">Trigger Keyword</h2>
          <p className="options-input-hint">
            The word you type after <code>\</code> to open the picker. Default: <code>tab</code>.
          </p>
          <div className="options-trigger-row">
            <span className="options-trigger-prefix">\</span>
            <input
              className={`options-input options-trigger-input${triggerError ? " options-input-error" : ""}`}
              type="text"
              value={triggerKeyword}
              placeholder="tab"
              onChange={(e) => {
                setTriggerKeyword(e.target.value);
                setTriggerError("");
              }}
              onBlur={(e) => saveTriggerKeyword(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") saveTriggerKeyword((e.target as HTMLInputElement).value);
              }}
              aria-label="Trigger keyword"
            />
          </div>
          {triggerError && (
            <p className="options-input-hint options-input-hint-error">{triggerError}</p>
          )}
        </section>

        <section className="options-section">
          <div className="options-section-header">
            <h2 className="options-section-title">Enabled Sites</h2>
            <button
              className="options-link-btn"
              onClick={restoreDefaults}
              title="Add all default LLM sites back to the list"
            >
              Restore defaults
            </button>
          </div>

          {domains.length === 0 ? (
            <p className="options-empty">
              No sites configured. Add a domain below or restore defaults.
            </p>
          ) : (
            <ul className="options-domain-list">
              {domains.map((domain) => (
                <li key={domain} className="options-domain-item">
                  <span className="options-domain-name">{domain}</span>
                  <button
                    className="options-remove-btn"
                    onClick={() => removeDomain(domain)}
                    aria-label={`Remove ${domain}`}
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="options-section">
          <h2 className="options-section-title">Add a Site</h2>
          <div className="options-add-row">
            <input
              className={`options-input${inputError ? " options-input-error" : ""}`}
              type="text"
              value={newDomain}
              placeholder="example.com"
              onChange={(e) => {
                setNewDomain(e.target.value);
                setInputError("");
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") addDomain();
              }}
              aria-label="New domain"
            />
            <button className="options-add-btn" onClick={addDomain}>
              Add
            </button>
          </div>
          {inputError && <p className="options-input-hint options-input-hint-error">{inputError}</p>}
          <p className="options-input-hint">
            Enter the hostname only — no <code>https://</code> or trailing path.
          </p>
        </section>
      </main>

      {toast && (
        <div className={`options-toast${toast === "error" ? " options-toast-error" : ""}`}>
          {toast === "saved" ? "Settings saved" : "Failed to save settings"}
        </div>
      )}
    </div>
  );
}
