import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Car, ChevronRight, FileText, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import type { ProtocolSummary } from "../backend.d";
import { useDeleteProtocol, useListProtocols } from "../hooks/useQueries";

interface ProtocolListProps {
  onNewProtocol: () => void;
  onOpenProtocol: (id: bigint) => void;
}

export function ProtocolList({
  onNewProtocol,
  onOpenProtocol,
}: ProtocolListProps) {
  const { data: protocols, isLoading } = useListProtocols();
  const deleteProtocol = useDeleteProtocol();
  const [deletingId, setDeletingId] = useState<bigint | null>(null);

  const handleDelete = async (id: bigint) => {
    setDeletingId(id);
    try {
      await deleteProtocol.mutateAsync(id);
      toast.success("Protokoll gelöscht");
    } catch {
      toast.error("Fehler beim Löschen");
    } finally {
      setDeletingId(null);
    }
  };

  const formatDate = (dateStr: string) => {
    if (!dateStr) return "—";
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString("de-DE", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      });
    } catch {
      return dateStr;
    }
  };

  const sortedProtocols = protocols
    ? [...protocols].sort(
        (a: ProtocolSummary, b: ProtocolSummary) =>
          Number(b.created_at) - Number(a.created_at),
      )
    : [];

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-heading text-foreground">
            Protokoll-Historie
          </h1>
          <p className="text-muted-foreground mt-1">
            {sortedProtocols.length}{" "}
            {sortedProtocols.length === 1
              ? "Protokoll gespeichert"
              : "Protokolle gespeichert"}{" "}
            – Klicken zum Laden und Bearbeiten
          </p>
        </div>
        <Button
          onClick={onNewProtocol}
          className="gap-2 shadow-card"
          data-ocid="protocol.primary_button"
        >
          <Plus className="h-4 w-4" />
          Neues Protokoll
        </Button>
      </div>

      {/* Loading state */}
      {isLoading && (
        <div className="space-y-3" data-ocid="protocol.loading_state">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-20 w-full rounded-lg" />
          ))}
        </div>
      )}

      {/* Empty state */}
      {!isLoading && sortedProtocols.length === 0 && (
        <div
          className="flex flex-col items-center justify-center py-20 rounded-xl border-2 border-dashed border-border"
          data-ocid="protocol.empty_state"
        >
          <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
            <Car className="h-8 w-8 text-muted-foreground" />
          </div>
          <h3 className="font-heading text-lg text-foreground mb-2">
            Noch keine Protokolle vorhanden.
          </h3>
          <p className="text-muted-foreground text-sm mb-6">
            Erstellen Sie Ihr erstes Fahrzeugübernahme-Protokoll.
          </p>
          <Button
            onClick={onNewProtocol}
            variant="outline"
            className="gap-2"
            data-ocid="protocol.secondary_button"
          >
            <Plus className="h-4 w-4" />
            Protokoll erstellen
          </Button>
        </div>
      )}

      {/* Protocol list */}
      {!isLoading && sortedProtocols.length > 0 && (
        <div className="space-y-3" data-ocid="protocol.list">
          {sortedProtocols.map((p: ProtocolSummary, idx: number) => (
            <button
              key={p.id.toString()}
              type="button"
              className="group w-full flex items-center gap-4 p-4 bg-card border border-border rounded-lg shadow-xs hover:shadow-card transition-all duration-200 cursor-pointer text-left"
              onClick={() => onOpenProtocol(p.id)}
              data-ocid={`protocol.item.${idx + 1}`}
            >
              <div className="flex-shrink-0 w-10 h-10 rounded-md bg-primary/10 flex items-center justify-center">
                <FileText className="h-5 w-5 text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-semibold text-foreground truncate">
                    {p.leasingnehmer || "Unbekannter Leasingnehmer"}
                  </span>
                  {p.kennzeichen && (
                    <Badge variant="secondary" className="text-xs font-mono">
                      {p.kennzeichen}
                    </Badge>
                  )}
                </div>
                <p className="text-sm text-muted-foreground mt-0.5">
                  Datum: {formatDate(p.datum)}
                </p>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive transition-all"
                      onClick={(e) => e.stopPropagation()}
                      data-ocid={`protocol.delete_button.${idx + 1}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent data-ocid="protocol.dialog">
                    <AlertDialogHeader>
                      <AlertDialogTitle>Protokoll löschen?</AlertDialogTitle>
                      <AlertDialogDescription>
                        Das Protokoll für{" "}
                        <strong>{p.leasingnehmer || "dieses Fahrzeug"}</strong>{" "}
                        ({p.kennzeichen}) wird unwiderruflich gelöscht.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel data-ocid="protocol.cancel_button">
                        Abbrechen
                      </AlertDialogCancel>
                      <AlertDialogAction
                        onClick={() => handleDelete(p.id)}
                        className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        disabled={deletingId === p.id}
                        data-ocid="protocol.confirm_button"
                      >
                        Löschen
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
                <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
