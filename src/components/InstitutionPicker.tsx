"use client";

import { useMemo, useState } from "react";
import { Check, Search } from "lucide-react";
import institutionsRaw from "@/data/institutions.json";

export interface InstitutionOption {
  slug: string;
  short: string;
  name: string;
  type: string;
  state: string;
}

const INSTITUTIONS = institutionsRaw as InstitutionOption[];

export function InstitutionPicker({
  value,
  onSelect,
}: {
  value: InstitutionOption | null;
  onSelect: (inst: InstitutionOption) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return INSTITUTIONS.slice(0, 40);
    return INSTITUTIONS.filter(
      (i) =>
        i.name.toLowerCase().includes(q) ||
        i.short.toLowerCase().includes(q) ||
        i.state.toLowerCase().includes(q)
    ).slice(0, 40);
  }, [query]);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full rounded-xl border border-black/10 bg-[#f7f7f7] px-3.5 py-2.5 text-left text-sm flex items-center justify-between gap-2 hover:border-[#5a31b2]/50 cursor-pointer"
      >
        <span className={value ? "text-[#0b0b0b] font-medium" : "text-neutral-400"}>
          {value
            ? `${value.name} (${value.short})`
            : `Search ${INSTITUTIONS.length.toLocaleString()} tertiary institutions...`}
        </span>
        <Search className="h-4 w-4 text-neutral-400 shrink-0" />
      </button>

      {open && (
        <div className="absolute z-30 mt-2 w-full rounded-2xl bg-white border border-black/10 shadow-[0_20px_50px_-20px_rgba(0,0,0,0.3)] overflow-hidden">
          <div className="flex items-center gap-2 border-b border-black/8 px-3 py-2.5">
            <Search className="h-4 w-4 text-neutral-400 shrink-0" />
            <input
              type="text"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Type university, polytechnic, college, or state..."
              className="flex-1 bg-transparent text-sm outline-none"
            />
          </div>

          <ul className="max-h-64 overflow-y-auto divide-y divide-black/5">
            {results.map((inst) => {
              const selected = value?.slug === inst.slug;
              return (
                <li key={inst.slug}>
                  <button
                    type="button"
                    onClick={() => {
                      onSelect(inst);
                      setOpen(false);
                      setQuery("");
                    }}
                    className="w-full px-3.5 py-2.5 text-left hover:bg-[#f4f1fb] flex items-center justify-between gap-3 cursor-pointer"
                  >
                    <div>
                      <p className="text-sm font-medium text-[#0b0b0b]">
                        {inst.name}
                      </p>
                      <p className="text-[11px] text-neutral-500">
                        {inst.short} · {inst.type} · {inst.state}
                      </p>
                    </div>
                    {selected && (
                      <Check className="h-4 w-4 text-[#5a31b2] shrink-0" />
                    )}
                  </button>
                </li>
              );
            })}
            {results.length === 0 && (
              <li className="px-4 py-6 text-center text-xs text-neutral-500">
                No matching institution found.
              </li>
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
