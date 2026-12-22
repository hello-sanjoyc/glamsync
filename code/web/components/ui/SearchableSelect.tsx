"use client";
import { useEffect, useRef, useState, useCallback } from "react";
import { Check, ChevronDown, Search, X } from "lucide-react";

export interface SelectOption {
    value: string;
    label: string;
}

interface Props {
    options: SelectOption[];
    value?: string;
    onChange: (value: string) => void;
    placeholder?: string;
    search?: boolean;
    className?: string;
    disabled?: boolean;
    id?: string;
    label?: string;
}

export function SearchableSelect({
    options,
    value,
    onChange,
    placeholder = "Select an option",
    search = false,
    className = "",
    disabled = false,
    id,
}: Props) {
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState("");
    const [focused, setFocused] = useState(-1);
    const containerRef = useRef<HTMLDivElement>(null);
    const searchRef = useRef<HTMLInputElement>(null);
    const listRef = useRef<HTMLUListElement>(null);

    const selected = options.find((o) => o.value === value);

    const filtered = search && query
        ? options.filter((o) => o.label.toLowerCase().includes(query.toLowerCase()))
        : options;

    // Close on outside click
    useEffect(() => {
        function handleDown(e: MouseEvent) {
            if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
                setOpen(false);
                setQuery("");
                setFocused(-1);
            }
        }
        document.addEventListener("mousedown", handleDown);
        return () => document.removeEventListener("mousedown", handleDown);
    }, []);

    // Focus search when opening
    useEffect(() => {
        if (open) {
            if (search && searchRef.current) {
                searchRef.current.focus();
            }
            // Pre-focus the selected item
            const idx = filtered.findIndex((o) => o.value === value);
            setFocused(idx >= 0 ? idx : 0);
        } else {
            setQuery("");
            setFocused(-1);
        }
    }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

    // Scroll focused item into view
    useEffect(() => {
        if (focused >= 0 && listRef.current) {
            const item = listRef.current.children[focused] as HTMLElement | undefined;
            item?.scrollIntoView({ block: "nearest" });
        }
    }, [focused]);

    const close = useCallback(() => {
        setOpen(false);
        setQuery("");
        setFocused(-1);
    }, []);

    function select(opt: SelectOption) {
        onChange(opt.value);
        close();
    }

    function clear(e: React.MouseEvent) {
        e.stopPropagation();
        onChange("");
    }

    function handleKeyDown(e: React.KeyboardEvent) {
        if (disabled) return;
        switch (e.key) {
            case "Enter":
            case " ":
                if (!open) { setOpen(true); e.preventDefault(); break; }
                if (focused >= 0 && filtered[focused]) { select(filtered[focused]!); e.preventDefault(); }
                break;
            case "ArrowDown":
                e.preventDefault();
                if (!open) { setOpen(true); break; }
                setFocused((f) => Math.min(f + 1, filtered.length - 1));
                break;
            case "ArrowUp":
                e.preventDefault();
                setFocused((f) => Math.max(f - 1, 0));
                break;
            case "Escape":
                close();
                break;
            case "Tab":
                close();
                break;
        }
    }

    return (
        <div ref={containerRef} className={`relative ${className}`}>
            {/* ── Trigger ── */}
            <button
                type="button"
                id={id}
                onClick={() => !disabled && setOpen((v) => !v)}
                onKeyDown={handleKeyDown}
                disabled={disabled}
                aria-haspopup="listbox"
                aria-expanded={open}
                className={[
                    "group flex w-full items-center justify-between gap-2 rounded-xl border bg-white px-4 py-3 text-sm text-left outline-none transition-all duration-150",
                    open
                        ? "border-rosePrimary shadow-[0_0_0_3px_rgba(194,13,88,0.08)]"
                        : "border-[#e8dce0] hover:border-[#c4a0b2]",
                    disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer",
                ].join(" ")}
            >
                <span className={`truncate ${selected ? "text-charcoal font-normal" : "text-[#c4a8b8] font-normal"}`}>
                    {selected ? selected.label : placeholder}
                </span>

                <span className="flex shrink-0 items-center gap-1.5">
                    {selected && !disabled && (
                        <span
                            role="button"
                            tabIndex={-1}
                            onClick={clear}
                            onKeyDown={(e) => { if (e.key === "Enter") clear(e as unknown as React.MouseEvent); }}
                            aria-label="Clear selection"
                            className="flex h-4 w-4 items-center justify-center rounded-full text-[#c4a0b2] transition-colors hover:bg-[#f5eaf0] hover:text-rosePrimary"
                        >
                            <X size={11} strokeWidth={2.5} />
                        </span>
                    )}
                    <ChevronDown
                        size={16}
                        strokeWidth={2}
                        className={`text-[#c4a0b2] transition-transform duration-200 ${open ? "rotate-180" : ""}`}
                    />
                </span>
            </button>

            {/* ── Panel ── */}
            {open && (
                <div
                    className="absolute left-0 right-0 z-50 mt-1.5 overflow-hidden rounded-2xl border border-[#ecdde4] bg-white"
                    style={{
                        boxShadow: "0 4px 6px -1px rgba(101,45,65,.06), 0 16px 40px -4px rgba(101,45,65,.14)",
                    }}
                >
                    {/* Search */}
                    {search && (
                        <div className="flex items-center gap-2.5 border-b border-[#f4eaed] px-4 py-3">
                            <Search size={14} strokeWidth={2} className="shrink-0 text-[#c4a0b2]" />
                            <input
                                ref={searchRef}
                                type="text"
                                value={query}
                                onChange={(e) => { setQuery(e.target.value); setFocused(0); }}
                                onKeyDown={handleKeyDown}
                                placeholder="Search…"
                                className="min-w-0 flex-1 bg-transparent text-sm text-charcoal placeholder:font-normal placeholder:text-[#c4a8b8] outline-none"
                            />
                            {query && (
                                <button
                                    type="button"
                                    onClick={() => { setQuery(""); searchRef.current?.focus(); }}
                                    className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[#c4a0b2] transition-colors hover:bg-[#f5eaf0] hover:text-rosePrimary"
                                >
                                    <X size={11} strokeWidth={2.5} />
                                </button>
                            )}
                        </div>
                    )}

                    {/* Options */}
                    <ul
                        ref={listRef}
                        role="listbox"
                        className="max-h-60 overflow-y-auto py-1.5"
                        style={{ scrollbarWidth: "thin", scrollbarColor: "#e8dce0 transparent" }}
                    >
                        {filtered.length === 0 ? (
                            <li className="px-4 py-3 text-sm text-[#c4a8b8] italic">
                                No results found
                            </li>
                        ) : (
                            filtered.map((opt, i) => {
                                const isSelected = opt.value === value;
                                const isFocused = i === focused;
                                return (
                                    <li
                                        key={opt.value}
                                        role="option"
                                        aria-selected={isSelected}
                                        onClick={() => select(opt)}
                                        onMouseEnter={() => setFocused(i)}
                                        className={[
                                            "flex cursor-pointer items-center justify-between gap-3 px-4 py-2.5 text-sm transition-colors duration-100",
                                            isSelected
                                                ? "bg-[#fdf0f4] text-rosePrimary"
                                                : isFocused
                                                  ? "bg-[#faf4f7] text-charcoal"
                                                  : "text-charcoal",
                                        ].join(" ")}
                                    >
                                        <span className={`truncate ${isSelected ? "font-medium" : "font-normal"}`}>
                                            {opt.label}
                                        </span>
                                        {isSelected && (
                                            <Check
                                                size={14}
                                                strokeWidth={2.5}
                                                className="shrink-0 text-rosePrimary"
                                            />
                                        )}
                                    </li>
                                );
                            })
                        )}
                    </ul>
                </div>
            )}
        </div>
    );
}
