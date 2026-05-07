import { Button } from "@/components/ui/button";
import { Toaster } from "@/components/ui/sonner";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Car, LogIn, LogOut, Shield } from "lucide-react";
import { useState } from "react";
import { ProtocolForm } from "./components/ProtocolForm";
import { ProtocolList } from "./components/ProtocolList";
import { useInternetIdentity } from "./hooks/useInternetIdentity";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 30_000, retry: 1 },
  },
});

type View = { type: "list" } | { type: "new" } | { type: "edit"; id: bigint };

function AppInner() {
  const { login, clear, isLoginError, identity, isInitializing, isLoggingIn } =
    useInternetIdentity();
  const [view, setView] = useState<View>({ type: "list" });

  const isLoggedIn = !!identity;

  const handleBack = () => setView({ type: "list" });
  const handleSaved = () => setView({ type: "list" });
  const handleNewProtocol = () => setView({ type: "new" });
  const handleOpenProtocol = (id: bigint) => setView({ type: "edit", id });

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-border bg-card/80 backdrop-blur-sm no-print">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-md bg-primary flex items-center justify-center">
              <Car className="h-4 w-4 text-primary-foreground" />
            </div>
            <span className="font-heading text-foreground text-base leading-tight">
              Fahrzeugübernahme
            </span>
          </div>
          {isLoggedIn && (
            <Button
              variant="ghost"
              size="sm"
              onClick={clear}
              className="gap-1.5 text-muted-foreground hover:text-foreground"
              data-ocid="nav.button"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Abmelden</span>
            </Button>
          )}
        </div>
      </header>

      {/* Main content */}
      <main className="flex-1 max-w-4xl mx-auto w-full px-4 sm:px-6 py-8">
        {isInitializing ? (
          <div
            className="flex items-center justify-center py-20"
            data-ocid="app.loading_state"
          >
            <div className="text-center">
              <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
              <p className="text-muted-foreground">Wird geladen…</p>
            </div>
          </div>
        ) : !isLoggedIn ? (
          /* Login screen */
          <div className="flex flex-col items-center justify-center py-16 animate-fade-in">
            <div className="w-20 h-20 rounded-2xl bg-primary/10 flex items-center justify-center mb-6">
              <Shield className="h-10 w-10 text-primary" />
            </div>
            <h1 className="text-3xl font-heading text-foreground mb-3">
              Fahrzeugübernahme-Protokoll
            </h1>
            <p className="text-muted-foreground text-center max-w-md mb-8 leading-relaxed">
              Digitale Erfassung und Verwaltung von
              Fahrzeugübernahme-Protokollen für Leasingfahrzeuge. Bitte melden
              Sie sich an, um fortzufahren.
            </p>
            <Button
              onClick={login}
              disabled={isLoggingIn}
              size="lg"
              className="gap-2 h-12 px-8 text-base"
              data-ocid="auth.primary_button"
            >
              {isLoggingIn ? (
                <>
                  <div className="h-4 w-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
                  Anmelden…
                </>
              ) : (
                <>
                  <LogIn className="h-5 w-5" />
                  Anmelden
                </>
              )}
            </Button>
            {isLoginError && (
              <p
                className="text-destructive text-sm mt-4"
                data-ocid="auth.error_state"
              >
                Anmeldung fehlgeschlagen. Bitte erneut versuchen.
              </p>
            )}
          </div>
        ) : (
          /* App views */
          <>
            {view.type === "list" && (
              <ProtocolList
                onNewProtocol={handleNewProtocol}
                onOpenProtocol={handleOpenProtocol}
              />
            )}
            {view.type === "new" && (
              <ProtocolForm onBack={handleBack} onSaved={handleSaved} />
            )}
            {view.type === "edit" && (
              <ProtocolForm
                protocolId={view.id}
                onBack={handleBack}
                onSaved={handleSaved}
              />
            )}
          </>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-border py-4 no-print">
        <div className="max-w-4xl mx-auto px-4 sm:px-6">
          <p className="text-xs text-muted-foreground text-center">
            © {new Date().getFullYear()}. Built with ❤️ using{" "}
            <a
              href={`https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(window.location.hostname)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-2 hover:text-foreground transition-colors"
            >
              caffeine.ai
            </a>
          </p>
        </div>
      </footer>

      <Toaster richColors position="top-right" />
    </div>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AppInner />
    </QueryClientProvider>
  );
}
