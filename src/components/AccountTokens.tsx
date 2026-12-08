"use client";

import { useEffect, useState, type Dispatch, type SetStateAction } from "react";
import { Key, Lock, Plus, Trash2, Loader2, CheckCircle2, XCircle, ChevronDown, ChevronUp, Coins } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { parseSpend, type SpendSlice } from "@/services/story";

export interface TokenEntry {
  id: string;
  token: string;
  status: "idle" | "validating" | "valid" | "invalid";
  login?: string;
}

export const newEntry = (): TokenEntry => ({ id: crypto.randomUUID(), token: "", status: "idle" });

// Debounced check against GitHub's /user. Tokens go from this browser to GitHub only.
function TokenRow({ entry, onChange, onRemove }: {
  entry: TokenEntry;
  onChange: (e: TokenEntry) => void;
  onRemove: () => void;
}) {
  const { id, token } = entry;
  useEffect(() => {
    if (token.length < 10) {
      onChange({ id, token, status: "idle" });
      return;
    }
    let stale = false;
    const t = setTimeout(async () => {
      onChange({ id, token, status: "validating" });
      try {
        const res = await fetch("https://api.github.com/user", { headers: { Authorization: `Bearer ${token}` } });
        const user = res.ok ? await res.json() : null;
        if (!stale) onChange({ id, token, status: user ? "valid" : "invalid", login: user?.login });
      } catch {
        if (!stale) onChange({ id, token, status: "invalid" });
      }
    }, 500);
    return () => { stale = true; clearTimeout(t); };
    // onChange is a fresh closure each render; only the token text should retrigger validation
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, id]);

  return (
    <div className="flex items-center gap-2">
      <Input
        type="password"
        value={token}
        onChange={(e) => onChange({ id, token: e.target.value, status: "idle" })}
        placeholder="ghp_xxxxxxxxxxxx"
        aria-label="GitHub token"
        className="px-4 py-5 font-mono text-center placeholder:text-muted-foreground/70"
      />
      <div className="w-24 text-xs shrink-0">
        {entry.status === "validating" && <Loader2 className="size-4 animate-spin" />}
        {entry.status === "valid" && (
          <span className="flex items-center gap-1 text-emerald-500"><CheckCircle2 className="size-4" />@{entry.login}</span>
        )}
        {entry.status === "invalid" && (
          <span className="flex items-center gap-1 text-red-400"><XCircle className="size-4" />invalid</span>
        )}
      </div>
      <Button type="button" variant="ghost" size="icon" onClick={onRemove} aria-label="Remove account">
        <Trash2 />
      </Button>
    </div>
  );
}

export default function AccountTokens({ entries, onEntries, spend, onSpend }: {
  entries: TokenEntry[];
  onEntries: Dispatch<SetStateAction<TokenEntry[]>>; // updater form: async validation must not clobber other rows
  spend: SpendSlice[];
  onSpend: (s: SpendSlice[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const [spendError, setSpendError] = useState<string | null>(null);

  const addSpendFiles = async (files: FileList | null) => {
    setSpendError(null);
    const added: SpendSlice[] = [];
    for (const f of Array.from(files ?? [])) {
      try {
        added.push(parseSpend(f.name.replace(/\.json$/i, ""), await f.text()));
      } catch (e) {
        setSpendError(e instanceof Error ? e.message : "Could not read file");
      }
    }
    if (added.length) onSpend([...spend.filter(s => !added.some(a => a.source === s.source)), ...added]);
  };

  const connected = entries.filter(e => e.status === "valid").length;

  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-center gap-2 text-muted-foreground hover:text-foreground text-xs font-mono py-2 transition-colors"
      >
        <Key size={12} />
        {connected || spend.length
          ? `${connected} account${connected === 1 ? "" : "s"} · ${spend.length} spend source${spend.length === 1 ? "" : "s"}`
          : "Add GitHub tokens & token spend (optional)"}
        {open ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
      </button>

      {open && (
        <div className="pt-2 space-y-3">
          {entries.map((e) => (
            <TokenRow
              key={e.id}
              entry={e}
              onChange={(next) => onEntries(es => es.map(x => (x.id === next.id ? next : x)))}
              onRemove={() => onEntries(es => (es.length > 1 ? es.filter(x => x.id !== e.id) : [newEntry()]))}
            />
          ))}
          <Button type="button" variant="ghost" size="sm" onClick={() => onEntries(es => [...es, newEntry()])} className="w-full text-xs">
            <Plus className="size-3" /> Add another GitHub account (work + personal)
          </Button>

          <div className="rounded-lg border border-dashed p-3 text-xs text-muted-foreground space-y-2">
            <div className="flex items-center gap-1.5"><Coins className="size-3" /> Token spend: upload one JSON per tool</div>
            <code className="block">npx ccusage daily --json &gt; claude.json</code>
            <input
              type="file"
              accept="application/json,.json"
              multiple
              aria-label="Token spend JSON files"
              onChange={(e) => { addSpendFiles(e.target.files); e.target.value = ""; }}
            />
            {spend.map(s => (
              <div key={s.source} className="flex items-center justify-between font-mono">
                <span>{s.source} · {s.days.length} days</span>
                <button type="button" onClick={() => onSpend(spend.filter(x => x !== s))} aria-label={`Remove ${s.source}`}>
                  <Trash2 className="size-3" />
                </button>
              </div>
            ))}
            {spendError && <p className="text-red-400">{spendError}</p>}
          </div>

          <div className="flex items-center justify-center gap-1.5 text-muted-foreground/50 text-xs">
            <Lock size={12} className="shrink-0" />
            <span>Kept in this tab only and sent to GitHub directly. Never in the share link.</span>
          </div>
        </div>
      )}
    </div>
  );
}
