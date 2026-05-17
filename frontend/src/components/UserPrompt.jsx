import { useState } from "react";
import { Car } from "lucide-react";

export function UserPrompt({ onSubmit }) {
    const [name, setName] = useState("");

    const handleSubmit = (e) => {
        e.preventDefault();
        const trimmed = name.trim();
        if (!trimmed) return;
        onSubmit(trimmed);
    };

    return (
        <div className="min-h-screen flex items-center justify-center px-4 bg-gradient-to-b from-zinc-50 to-white" data-testid="user-prompt">
            <div className="max-w-md w-full">
                <div className="text-center mb-8">
                    <div className="w-16 h-16 rounded-2xl bg-blue-600 mx-auto flex items-center justify-center mb-4 shadow-lg shadow-blue-600/20">
                        <Car className="w-8 h-8 text-white" />
                    </div>
                    <h1 className="text-3xl font-bold tracking-tight text-zinc-900 mb-2">
                        Rücknahme-Protokoll
                    </h1>
                    <p className="text-sm text-zinc-500">
                        Fahrzeug-Übernahmeprotokoll für mehrere Kollegen
                    </p>
                </div>

                <form
                    onSubmit={handleSubmit}
                    className="bg-white border border-zinc-200 rounded-xl p-6 shadow-sm"
                >
                    <label htmlFor="ersteller" className="tiny-label block mb-2">
                        Ihr Name (für die Protokolle)
                    </label>
                    <input
                        id="ersteller"
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="z.B. Max Mustermann"
                        className="h-12 w-full px-3 border border-zinc-300 rounded-md text-base bg-white focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20"
                        autoFocus
                        data-testid="input-ersteller"
                    />
                    <p className="text-xs text-zinc-500 mt-2 leading-relaxed">
                        Wird in den Protokollen vermerkt, damit man sieht, wer welches Protokoll erstellt hat.
                        Kein Login erforderlich.
                    </p>
                    <button
                        type="submit"
                        disabled={!name.trim()}
                        className="mt-5 w-full h-12 rounded-md bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-semibold transition-colors"
                        data-testid="btn-start"
                    >
                        Loslegen →
                    </button>
                </form>

                <p className="text-center text-xs text-zinc-400 mt-6">
                    💡 Tipp: Über Safari → „Zum Home-Bildschirm hinzufügen" wird die App wie eine native iPhone-App installiert.
                </p>
            </div>
        </div>
    );
}
