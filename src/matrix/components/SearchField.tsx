import { Search, X } from 'lucide-react';

interface SearchFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
}

export default function SearchField({ label, value, onChange }: SearchFieldProps) {
  return (
    <div className="flex h-11 items-center gap-3 rounded-2xl border border-white/20 px-4 focus-within:border-white/60">
      <Search className="size-4 shrink-0 text-label" />
      <input
        type="text"
        inputMode="search"
        aria-label={label}
        placeholder={label}
        value={value}
        onChange={({ target }) => onChange(target.value)}
        className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-label"
      />
      {value && (
        <button type="button" aria-label="Clear search" onClick={() => onChange('')}>
          <X className="size-4 text-label hover:text-white" />
        </button>
      )}
    </div>
  );
}
