// Reusable form primitives
export function FieldLabel({ children, htmlFor, className = "" }) {
    return (
        <label htmlFor={htmlFor} className={`tiny-label block mb-1 ${className}`}>
            {children}
        </label>
    );
}

export function TextInput({ id, value, onChange, placeholder, type = "text", className = "", testId, ...rest }) {
    return (
        <input
            id={id}
            type={type}
            value={value || ""}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            className={`h-12 w-full px-3 border border-zinc-300 rounded-md text-base bg-white focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 transition-colors ${className}`}
            data-testid={testId || `input-${id}`}
            {...rest}
        />
    );
}

export function Textarea({ id, value, onChange, rows = 3, testId }) {
    return (
        <textarea
            id={id}
            value={value || ""}
            onChange={(e) => onChange(e.target.value)}
            rows={rows}
            className="w-full px-3 py-2 border border-zinc-300 rounded-md text-base bg-white focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 resize-none"
            data-testid={testId || `textarea-${id}`}
        />
    );
}

export function CheckboxRow({ id, label, checked, onChange, testId }) {
    return (
        <label
            htmlFor={id}
            className="flex items-center gap-3 cursor-pointer py-2.5 px-3 rounded-md hover:bg-zinc-50 active:bg-zinc-100 select-none"
        >
            <input
                id={id}
                type="checkbox"
                checked={!!checked}
                onChange={(e) => onChange(e.target.checked)}
                className="w-5 h-5 rounded accent-blue-600 flex-shrink-0"
                data-testid={testId || `cb-${id}`}
            />
            <span className="text-base text-zinc-900">{label}</span>
        </label>
    );
}

export function JaNein({ id, value, onChange, testId }) {
    return (
        <div className="inline-flex rounded-md overflow-hidden border border-zinc-300" data-testid={testId || `jn-${id}`}>
            <button
                type="button"
                onClick={() => onChange(true)}
                className={`px-4 h-10 text-sm font-medium transition-colors ${
                    value ? "bg-blue-600 text-white" : "bg-white text-zinc-600 hover:bg-zinc-50"
                }`}
                data-testid={`jn-${id}-ja`}
            >
                Ja
            </button>
            <button
                type="button"
                onClick={() => onChange(false)}
                className={`px-4 h-10 text-sm font-medium border-l border-zinc-300 transition-colors ${
                    !value ? "bg-zinc-800 text-white" : "bg-white text-zinc-600 hover:bg-zinc-50"
                }`}
                data-testid={`jn-${id}-nein`}
            >
                Nein
            </button>
        </div>
    );
}

export function SectionTitle({ children }) {
    return (
        <div className="mb-3">
            <h2 className="text-lg font-semibold text-zinc-900 tracking-tight">{children}</h2>
            <div className="mt-1 h-0.5 w-10 bg-blue-600 rounded-full" />
        </div>
    );
}

export function Section({ title, children, defaultOpen = false }) {
    return (
        <details
            className="group border border-zinc-200 rounded-lg bg-white overflow-hidden"
            open={defaultOpen}
        >
            <summary
                className="flex items-center justify-between px-4 py-4 cursor-pointer list-none select-none active:bg-zinc-50"
                data-testid={`section-toggle-${title.replace(/\s+/g, "-").toLowerCase()}`}
            >
                <span className="text-base font-semibold text-zinc-900">{title}</span>
                <span className="text-zinc-400 group-open:rotate-180 transition-transform text-xl leading-none">⌄</span>
            </summary>
            <div className="px-4 pb-4 pt-2 border-t border-zinc-100">{children}</div>
        </details>
    );
}

export function BVRRow({ label, base, data, set, idx }) {
    return (
        <div className="grid grid-cols-[1fr_auto_auto_auto] items-center gap-2 py-2 border-b border-zinc-100 last:border-0">
            <span className="text-sm text-zinc-800">{label}</span>
            {["b", "v", "r"].map((s) => (
                <label key={s} className="flex flex-col items-center gap-0.5 cursor-pointer min-w-[44px]">
                    <input
                        type="checkbox"
                        checked={!!data[`${base}_${s}`]}
                        onChange={(e) => set(`${base}_${s}`, e.target.checked)}
                        className="w-5 h-5 rounded accent-blue-600"
                        data-testid={`cb-${base}-${s}`}
                    />
                    <span className="text-[10px] uppercase tracking-wider text-zinc-500 font-semibold">{s}</span>
                </label>
            ))}
        </div>
    );
}
