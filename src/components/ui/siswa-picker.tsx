"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface SiswaPickerOption {
  id: string;
  nis: string;
  nama: string;
  kelasNama: string;
}

const MAX_RENDERED_ITEMS = 100;

export function getUniqueKelasOptions(siswaList: SiswaPickerOption[]): string[] {
  const set = new Set<string>();
  for (const s of siswaList) {
    if (s.kelasNama && s.kelasNama !== "-") {
      set.add(s.kelasNama);
    }
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b, "id", { numeric: true }));
}

export function filterSiswaOptions(
  siswaList: SiswaPickerOption[],
  params: { kelasFilter?: string; searchQuery?: string }
): SiswaPickerOption[] {
  const kelas = params.kelasFilter?.trim() || "ALL";
  const q = params.searchQuery?.trim().toLowerCase() || "";

  return siswaList.filter((s) => {
    if (kelas !== "ALL" && s.kelasNama !== kelas) {
      return false;
    }
    if (q) {
      const hay = `${s.nama} ${s.nis} ${s.kelasNama}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export function SiswaPicker({
  siswaList,
  value,
  onChange,
  placeholder = "-- Pilih Siswa --",
  allowClear = false,
  disabled = false,
  className,
}: {
  siswaList: SiswaPickerOption[];
  value: string;
  onChange: (siswaId: string) => void;
  placeholder?: string;
  allowClear?: boolean;
  disabled?: boolean;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [kelasFilter, setKelasFilter] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const selected = useMemo(
    () => siswaList.find((s) => s.id === value) ?? null,
    [siswaList, value]
  );

  const kelasOptions = useMemo(() => getUniqueKelasOptions(siswaList), [siswaList]);

  const filtered = useMemo(
    () => filterSiswaOptions(siswaList, { kelasFilter, searchQuery }),
    [siswaList, kelasFilter, searchQuery]
  );

  const visibleItems = useMemo(
    () => filtered.slice(0, MAX_RENDERED_ITEMS),
    [filtered]
  );

  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => searchInputRef.current?.focus(), 10);

    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      clearTimeout(t);
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className={cn("relative w-full", className)}>
      <button
        type="button"
        role="combobox"
        aria-expanded={open}
        aria-controls="siswa-picker-listbox"
        disabled={disabled}
        onClick={() => setOpen((prev) => !prev)}
        className={cn(
          "flex h-10 w-full items-center justify-between gap-2 rounded-md border border-slate-300 bg-white px-3 py-2 text-left text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 disabled:cursor-not-allowed disabled:bg-slate-100"
        )}
      >
        <span className="truncate">
          {selected ? (
            <>
              <span className="font-medium text-slate-900">{selected.nama}</span>{" "}
              <span className="text-xs text-slate-500">
                (Kelas {selected.kelasNama} • {selected.nis})
              </span>
            </>
          ) : (
            <span className="text-slate-400">{placeholder}</span>
          )}
        </span>
        <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
      </button>

      {open && (
        <div
          id="siswa-picker-listbox"
          className="absolute left-0 right-0 z-50 mt-1 rounded-md border border-slate-200 bg-white shadow-lg"
        >
          <div className="space-y-2 border-b border-slate-100 p-2 bg-slate-50/70">
            {kelasOptions.length > 0 && (
              <select
                aria-label="Filter Kelas Siswa"
                value={kelasFilter}
                onChange={(e) => setKelasFilter(e.target.value)}
                className="h-8 w-full rounded border border-slate-300 bg-white px-2 text-xs text-slate-800 focus:border-emerald-600 focus:outline-none"
              >
                <option value="ALL">Semua Kelas ({siswaList.length} siswa)</option>
                {kelasOptions.map((k) => (
                  <option key={k} value={k}>
                    Kelas {k}
                  </option>
                ))}
              </select>
            )}

            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama / NIS siswa..."
                className="h-8 w-full rounded border border-slate-300 bg-white pl-8 pr-7 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  aria-label="Bersihkan pencarian"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2 top-2 text-slate-400 hover:text-slate-600"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="flex items-center justify-between text-[11px] text-slate-500 px-0.5">
              <span>
                Menampilkan {visibleItems.length} dari {filtered.length} siswa
              </span>
              {allowClear && value && (
                <button
                  type="button"
                  onClick={() => {
                    onChange("");
                    setOpen(false);
                  }}
                  className="text-red-600 hover:underline font-medium"
                >
                  Kosongkan pilihan
                </button>
              )}
            </div>
          </div>

          <ul className="max-h-60 overflow-y-auto py-1 text-sm">
            {visibleItems.length === 0 ? (
              <li className="px-3 py-4 text-center text-xs text-slate-500">
                Tidak ada siswa yang cocok dengan filter/pencarian.
              </li>
            ) : (
              visibleItems.map((s) => {
                const isSelected = s.id === value;
                return (
                  <li key={s.id}>
                    <button
                      type="button"
                      onClick={() => {
                        onChange(s.id);
                        setOpen(false);
                      }}
                      className={cn(
                        "flex w-full items-center justify-between gap-2 px-3 py-1.5 text-left text-xs hover:bg-emerald-50",
                        isSelected && "bg-emerald-50/80 font-semibold text-emerald-900"
                      )}
                    >
                      <div className="min-w-0">
                        <p className="truncate text-slate-900">{s.nama}</p>
                        <p className="text-[11px] text-slate-500">
                          NIS: {s.nis} • Kelas {s.kelasNama}
                        </p>
                      </div>
                      {isSelected && <Check className="h-3.5 w-3.5 shrink-0 text-emerald-700" />}
                    </button>
                  </li>
                );
              })
            )}
            {filtered.length > MAX_RENDERED_ITEMS && (
              <li className="border-t border-slate-100 px-3 py-1.5 text-center text-[11px] text-amber-700 bg-amber-50">
                Menampilkan {MAX_RENDERED_ITEMS} teratas — ketik nama/NIS atau filter kelas untuk hasil lebih spesifik.
              </li>
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
