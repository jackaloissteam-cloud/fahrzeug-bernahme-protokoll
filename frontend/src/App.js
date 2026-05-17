import { useEffect, useState } from "react";
import { Toaster } from "sonner";
import { ProtocolForm } from "./components/ProtocolForm";
import { ProtocolList } from "./components/ProtocolList";
import { UserPrompt } from "./components/UserPrompt";

const USER_KEY = "ersteller-name";

function App() {
    const [ersteller, setErsteller] = useState(() => {
        try { return localStorage.getItem(USER_KEY) || ""; } catch { return ""; }
    });
    // view = "list" | "form"
    const [view, setView] = useState("list");
    const [editingId, setEditingId] = useState(null);

    useEffect(() => {
        document.title = "Rücknahme-Protokoll · Fahrzeug-Übernahme";
    }, []);

    const handleUserSubmit = (name) => {
        try { localStorage.setItem(USER_KEY, name); } catch (e) { /* ignore */ }
        setErsteller(name);
    };

    const handleChangeUser = () => {
        try { localStorage.removeItem(USER_KEY); } catch (e) { /* ignore */ }
        setErsteller("");
    };

    if (!ersteller) {
        return (
            <>
                <UserPrompt onSubmit={handleUserSubmit} />
                <Toaster position="bottom-center" richColors offset={90} />
            </>
        );
    }
    return (
        <div className="min-h-screen bg-zinc-50">
            {view === "list" && (
                <ProtocolList
                    ersteller={ersteller}
                    onChangeUser={handleChangeUser}
                    onNewProtocol={() => {
                        setEditingId(null);
                        setView("form");
                    }}
                    onOpenProtocol={(id) => {
                        setEditingId(id);
                        setView("form");
                    }}
                />
            )}
            {view === "form" && (
                <ProtocolForm
                    key={editingId || "new"}
                    protocolId={editingId}
                    ersteller={ersteller}
                    onBack={() => {
                        setEditingId(null);
                        setView("list");
                    }}
                    onSaved={() => {
                        // stay on form so user can continue editing
                    }}
                />
            )}
            <Toaster position="bottom-center" richColors offset={90} />
        </div>
    );
}

export default App;
