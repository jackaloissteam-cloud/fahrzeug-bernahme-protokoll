import { useEffect, useState } from "react";
import { Car, ChevronRight, FileText, Image as ImageIcon, Plus, Search, Trash2, User } from "lucide-react";
import { toast } from "sonner";
import { deleteProtocol, listProtocols } from "../api";

export function ProtocolList({ ersteller, onNewProtocol, onOpenProtocol, onChangeUser }) {
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [q, setQ] = useState("");

    const refresh = () => {
        setLoading(true);
        listProtocols()
            .then(setItems)
            .catch(() => toast.error("Liste konnte nicht geladen werden"))
            .finally(() => setLoading(false));
    };

    useEffect(() => { refresh(); }, []);

    const handleDelete = async (e, id) => {
        e.stopPropagation();
        if (!window.confirm("Protokoll wirklich löschen?")) return;
        try {
            await deleteProtocol(id);
            toast.success("Protokoll gelöscht");
            refresh();
        } catch {
            toast.error("Fehler beim Löschen");
        }
    };

    const formatDate = (s) => {
        if (!s) return "—";
        try {
            const d = new Date(s);
            return d.toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit", year: "numeric" });
        } catch { return s; }
    };

    const search = q.trim().toLowerCase();
    const filtered = search
        ? items.filter((p) =>
              [p.kennzeichen, p.leasingnehmer, p.hersteller_typ, p.ersteller]
                  .filter(Boolean)
                  .some((v) => v.toLowerCase().includes(search))
          )
        : items;

    return (
        <div className="pb-24" data-testid="protocol-list">
            {/* Top bar */}
            <div className="sticky top-0 z-30 bg-white/90 backdrop-blur-xl border-b border-zinc-200 px-4 h-14 flex items-center gap-3">
                <div className="w-9 h-9 rounded-md bg-blue-600 text-white flex items-center justify-center font-bold">
                    DL
                </div>
                <div className="flex-1">
                    <div className="text-[10px] uppercase tracking-widest text-zinc-500 font-semibold">
                        Rücknahme-Protokoll
                    </div>
                    <div className="text-sm font-semibold text-zinc-900">Übersicht</div>
                </div>
                <button
                    type="button"
                    onClick={onChangeUser}
                    className="h-10 px-3 rounded-md hover:bg-zinc-100 flex items-center gap-1.5 text-sm text-zinc-700"
                    data-testid="btn-change-user"
                >
                    <User className="w-4 h-4" />
                    <span className="max-w-[80px] truncate">{ersteller || "User"}</span>
                </button>
            </div>

            <div className="max-w-2xl mx-auto px-4 pt-4">
                {/* Hero / Header */}
                <div className="mb-5">
                    <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900">
                        Protokoll-Historie
                    </h1>
                    <p className="text-sm text-zinc-500 mt-1">
                        {items.length} {items.length === 1 ? "Protokoll" : "Protokolle"} gespeichert
                    </p>
                </div>

                {/* Search */}
                <div className="relative mb-4">
                    <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                        type="search"
                        value={q}
                        onChange={(e) => setQ(e.target.value)}
                        placeholder="Suche: Kennzeichen, Leasingnehmer, Modell…"
                        className="h-12 w-full pl-10 pr-3 border border-zinc-300 rounded-md text-base bg-white focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20"
                        data-testid="input-search"
                    />
                </div>

                {/* New button */}
                <button
                    type="button"
                    onClick={onNewProtocol}
                    className="w-full h-14 mb-4 rounded-md bg-blue-600 hover:bg-blue-700 active:scale-[0.99] text-white font-semibold flex items-center justify-center gap-2 transition-transform shadow-sm"
                    data-testid="btn-new-protocol"
                >
                    <Plus className="w-5 h-5" />
                    Neues Protokoll
                </button>

                {/* List */}
                {loading && (
                    <div className="space-y-3">
                        {[1, 2, 3].map((i) => (
                            <div key={i} className="h-20 rounded-lg bg-zinc-100 animate-pulse" />
                        ))}
                    </div>
                )}

                {!loading && filtered.length === 0 && (
                    <div className="flex flex-col items-center justify-center py-16 rounded-xl border-2 border-dashed border-zinc-200" data-testid="empty-state">
                        <div className="w-16 h-16 rounded-full bg-zinc-100 flex items-center justify-center mb-4">
                            <Car className="w-8 h-8 text-zinc-400" />
                        </div>
                        <h3 className="text-lg font-semibold text-zinc-900 mb-1">
                            {q ? "Keine Treffer" : "Noch keine Protokolle"}
                        </h3>
                        <p className="text-sm text-zinc-500 mb-4 text-center px-6">
                            {q ? "Versuchen Sie eine andere Suche" : "Erstellen Sie Ihr erstes Fahrzeug-Übernahmeprotokoll."}
                        </p>
                    </div>
                )}

                {!loading && filtered.length > 0 && (
                    <div className="space-y-2">
                        {filtered.map((p, idx) => (
                            <div
                                key={p.id}
                                role="button"
                                tabIndex={0}
                                onClick={() => onOpenProtocol(p.id)}
                                onKeyDown={(e) => {
                                    if (e.key === "Enter" || e.key === " ") {
                                        e.preventDefault();
                                        onOpenProtocol(p.id);
                                    }
                                }}
                                className="group w-full flex items-center gap-3 p-4 bg-white border border-zinc-200 rounded-lg hover:border-blue-600 hover:shadow-sm active:scale-[0.997] text-left transition-all cursor-pointer"
                                data-testid={`protocol-item-${idx}`}
                            >
                                <div className="w-10 h-10 rounded-md bg-blue-50 flex items-center justify-center flex-shrink-0">
                                    <FileText className="w-5 h-5 text-blue-600" />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2 flex-wrap">
                                        <span className="font-semibold text-zinc-900 truncate">
                                            {p.leasingnehmer || "—"}
                                        </span>
                                        {p.kennzeichen && (
                                            <span className="text-xs font-mono px-1.5 py-0.5 rounded bg-zinc-100 text-zinc-700">
                                                {p.kennzeichen}
                                            </span>
                                        )}
                                    </div>
                                    <div className="text-xs text-zinc-500 mt-0.5 flex items-center gap-2 flex-wrap">
                                        <span>{p.hersteller_typ || "—"}</span>
                                        <span>•</span>
                                        <span>{formatDate(p.datum || p.created_at)}</span>
                                        {p.photo_count > 0 && (
                                            <>
                                                <span>•</span>
                                                <span className="inline-flex items-center gap-1">
                                                    <ImageIcon className="w-3 h-3" />
                                                    {p.photo_count}
                                                </span>
                                            </>
                                        )}
                                        {p.ersteller && (
                                            <>
                                                <span>•</span>
                                                <span>{p.ersteller}</span>
                                            </>
                                        )}
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={(e) => handleDelete(e, p.id)}
                                    className="h-9 w-9 rounded-md text-zinc-400 hover:text-red-600 hover:bg-red-50 flex items-center justify-center flex-shrink-0"
                                    data-testid={`btn-delete-${idx}`}
                                    title="Löschen"
                                    aria-label="Protokoll löschen"
                                >
                                    <Trash2 className="w-4 h-4" />
                                </button>
                                <ChevronRight className="w-4 h-4 text-zinc-400 flex-shrink-0" />
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
