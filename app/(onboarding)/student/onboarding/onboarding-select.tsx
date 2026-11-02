"use client";

import { useId, useMemo, useRef, useState } from "react";
import { Dialog } from "radix-ui";
import { Check, ChevronDown, Search, X } from "lucide-react";

type Option = { id: string; label: string; sublabel?: string; searchText?: string };
const pageSize = 30;

export function OnboardingSelect({ label, placeholder, selectedId, options, onSelect }: {
  label: string;
  placeholder: string;
  selectedId?: string;
  options: Option[];
  onSelect: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [visibleCount, setVisibleCount] = useState(pageSize);
  const [activeIndex, setActiveIndex] = useState(-1);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = useId();
  const selected = options.find(option => option.id === selectedId);
  const filtered = useMemo(() => {
    const words = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
    return options.filter(option => {
      const text = `${option.label} ${option.sublabel ?? ""} ${option.searchText ?? ""}`.toLowerCase();
      return words.every(word => text.includes(word));
    });
  }, [options, query]);
  const visible = filtered.slice(0, visibleCount);

  function changeQuery(value: string) {
    setQuery(value);
    setVisibleCount(pageSize);
    setActiveIndex(-1);
    if (listRef.current) listRef.current.scrollTop = 0;
  }

  function pick(id: string) {
    onSelect(id);
    setOpen(false);
  }

  return <Dialog.Root open={open} onOpenChange={value => {
    setOpen(value);
    if (value) changeQuery("");
  }}>
    <div>
      <p id={`${listId}-label`} className="mb-1.5 text-[13px] font-semibold text-slate-700 sm:mb-2 sm:text-sm">{label}</p>
      <Dialog.Trigger asChild>
        <button type="button" aria-labelledby={`${listId}-label ${listId}-value`} className="flex h-12 w-full items-center gap-3 rounded-full sm:rounded-lg border border-slate-200 bg-slate-50 px-5 text-left outline-none transition hover:border-slate-400 focus-visible:border-[#1d9bf0] focus-visible:ring-2 focus-visible:ring-sky-100 sm:h-14 sm:px-4">
          <span id={`${listId}-value`} className={`min-w-0 flex-1 truncate text-sm sm:text-[15px] ${selected ? "font-medium text-slate-950" : "text-slate-500"}`}>{selected?.label ?? placeholder}</span>
          <ChevronDown size={16} className="shrink-0 text-slate-400" />
        </button>
      </Dialog.Trigger>
    </div>
    <Dialog.Portal>
      <Dialog.Overlay className="fixed inset-0 z-[100] bg-slate-950/35" />
      <Dialog.Content aria-describedby={undefined} onOpenAutoFocus={event => { event.preventDefault(); inputRef.current?.focus(); }} className="fixed inset-x-3 bottom-[max(16px,env(safe-area-inset-bottom))] z-[101] flex h-[min(560px,85dvh)] max-h-[85dvh] flex-col overflow-hidden rounded-[32px] bg-white text-slate-950 shadow-2xl outline-none sm:inset-auto sm:left-1/2 sm:top-1/2 sm:h-[560px] sm:max-h-[85dvh] sm:w-[520px] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-[32px]">
        <div className="shrink-0 border-b border-slate-200 px-4 pb-3 pt-3 sm:px-5 sm:pt-4">
          <div className="mb-3 flex items-center justify-between gap-3">
            <Dialog.Title className="text-base font-bold">Choose {label.toLowerCase()}</Dialog.Title>
            <Dialog.Close aria-label="Close selection" className="flex h-9 w-9 items-center justify-center rounded-full sm:rounded-lg text-slate-500 hover:bg-slate-100"><X size={19} /></Dialog.Close>
          </div>
          <div className="flex h-11 items-center gap-2 rounded-full border border-slate-200 bg-slate-50 pl-4 focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-sky-100 sm:h-12">
            <Search size={18} className="shrink-0 text-slate-400" />
            <input ref={inputRef} aria-label={`Search ${label.toLowerCase()}`} role="combobox" aria-expanded="true" aria-autocomplete="list" aria-controls={listId} aria-activedescendant={activeIndex >= 0 ? `${listId}-${activeIndex}` : undefined} placeholder={`Search ${label.toLowerCase()}`} value={query} maxLength={100} onChange={event => changeQuery(event.target.value)} onKeyDown={event => {
              if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                event.preventDefault();
                const next = Math.min(filtered.length - 1, Math.max(0, activeIndex + (event.key === "ArrowDown" ? 1 : -1)));
                setActiveIndex(next);
                if (next >= visibleCount) setVisibleCount(count => count + pageSize);
                requestAnimationFrame(() => document.getElementById(`${listId}-${next}`)?.scrollIntoView({ block: "nearest" }));
              } else if (event.key === "Enter") {
                event.preventDefault();
                if (filtered[activeIndex]) pick(filtered[activeIndex].id);
              }
            }} className="h-full min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-slate-400 sm:text-[15px]" />
            {query ? <button type="button" aria-label="Clear search" onClick={() => { changeQuery(""); inputRef.current?.focus(); }} className="flex h-11 w-11 shrink-0 items-center justify-center text-slate-500"><X size={16} /></button> : <span className="w-3" />}
          </div>
          <p role="status" className="mt-2 text-xs text-slate-500">{filtered.length} {filtered.length === 1 ? "result" : "results"}</p>
        </div>
        <div ref={listRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 py-1" onScroll={event => {
          const list = event.currentTarget;
          if (list.scrollHeight - list.scrollTop - list.clientHeight < 120 && visibleCount < filtered.length) setVisibleCount(count => Math.min(count + pageSize, filtered.length));
        }}>
          <div id={listId} role="listbox" aria-label={label}>
            {visible.map((option, index) => <button key={option.id} id={`${listId}-${index}`} type="button" role="option" aria-selected={selectedId === option.id} onClick={() => pick(option.id)} className={`flex min-h-12 w-full items-center gap-3 rounded-2xl sm:rounded-md px-3 py-2.5 text-left outline-none hover:bg-slate-50 focus-visible:bg-sky-50 sm:min-h-14 ${index === activeIndex ? "bg-slate-100" : ""}`}>
              <span className="min-w-0 flex-1"><span className="block text-[13px] font-medium leading-5 sm:text-sm">{option.label}</span>{option.sublabel ? <span className="block text-xs leading-5 text-slate-500">{option.sublabel}</span> : null}</span>
              <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${selectedId === option.id ? "border-[#1d9bf0] bg-[#1d9bf0] text-white" : "border-slate-300"}`}>{selectedId === option.id ? <Check size={12} strokeWidth={3} /> : null}</span>
            </button>)}
          </div>
          {!filtered.length ? <div className="px-4 py-12 text-center"><p className="text-sm font-semibold">No matches found</p><p className="mt-1 text-xs leading-5 text-slate-500">Try a shorter name or a different spelling.</p></div> : null}
          {visibleCount < filtered.length ? <button type="button" onClick={() => setVisibleCount(count => count + pageSize)} className="min-h-12 w-full rounded-2xl sm:rounded-md text-sm font-semibold text-[#1d9bf0] hover:bg-sky-50">Show more results</button> : null}
        </div>
        <div className="shrink-0 border-t border-slate-100 px-5 py-3 pb-[max(12px,env(safe-area-inset-bottom))] text-xs text-slate-500">{selected ? `Selected: ${selected.label}` : "Select an option to continue"}</div>
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>;
}
