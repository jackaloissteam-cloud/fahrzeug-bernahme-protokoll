import { Button } from "@/components/ui/button";
import { ChevronLeft, Loader2, Printer, Save, X } from "lucide-react";
import { useCallback, useRef, useState } from "react";
import { toast } from "sonner";
import type { Protocol } from "../backend.d";
import {
  useCreateProtocol,
  useGetProtocol,
  useUpdateProtocol,
} from "../hooks/useQueries";
import { defaultProtocol } from "../types/protocol";
import { SignaturePad } from "./SignaturePad";

// ─── Types ────────────────────────────────────────────────────────────────────

type MarkerType = "B" | "D" | "K" | "R" | "S";

interface DamageMarker {
  id: number;
  x: number;
  y: number;
  type: MarkerType;
}

interface ProtocolFormProps {
  protocolId?: bigint | null;
  onBack: () => void;
  onSaved: () => void;
}

// ─── Car diagram ──────────────────────────────────────────────────────────────

const MARKER_COLORS: Record<MarkerType, string> = {
  B: "#dc2626",
  D: "#d97706",
  K: "#2563eb",
  R: "#7c3aed",
  S: "#059669",
};

const MARKER_LABELS: Record<MarkerType, string> = {
  B: "Beschädigung",
  D: "Delle",
  K: "Kratzer",
  R: "Rost",
  S: "Steinschlag",
};

function CarDiagram({
  markers,
  onChange,
}: {
  markers: DamageMarker[];
  onChange: (m: DamageMarker[]) => void;
}) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [pendingPos, setPendingPos] = useState<{ x: number; y: number } | null>(
    null,
  );
  const counterRef = useRef(0);

  const handleSvgClick = (e: React.MouseEvent<SVGSVGElement>) => {
    const svg = svgRef.current;
    if (!svg) return;
    if ((e.target as Element).closest("[data-marker]")) return;
    const rect = svg.getBoundingClientRect();
    const vb = svg.viewBox.baseVal;
    const x = ((e.clientX - rect.left) / rect.width) * vb.width;
    const y = ((e.clientY - rect.top) / rect.height) * vb.height;
    setPendingPos({ x, y });
  };

  const addMarker = (type: MarkerType) => {
    if (!pendingPos) return;
    counterRef.current += 1;
    onChange([
      ...markers,
      { id: counterRef.current, x: pendingPos.x, y: pendingPos.y, type },
    ]);
    setPendingPos(null);
  };

  const removeMarker = (id: number) => {
    onChange(markers.filter((m) => m.id !== id));
  };

  return (
    <div className="relative select-none">
      <svg
        ref={svgRef}
        viewBox="0 0 200 310"
        className="w-full max-w-[165px] cursor-crosshair border border-gray-200 rounded-sm bg-gray-50"
        onClick={handleSvgClick}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ")
            handleSvgClick(e as unknown as React.MouseEvent<SVGSVGElement>);
        }}
        role="img"
        aria-label="Fahrzeugdiagramm zum Markieren von Schäden"
        style={{ touchAction: "none" }}
      >
        <title>Fahrzeugdiagramm - Klicken um Schadensmarker zu setzen</title>
        {/* Labels */}
        <text
          x="100"
          y="12"
          textAnchor="middle"
          fontSize="8"
          fill="#9ca3af"
          fontFamily="Arial,sans-serif"
        >
          VORNE
        </text>
        <text
          x="100"
          y="304"
          textAnchor="middle"
          fontSize="8"
          fill="#9ca3af"
          fontFamily="Arial,sans-serif"
        >
          HINTEN
        </text>
        <text
          x="8"
          y="160"
          textAnchor="middle"
          fontSize="7"
          fill="#9ca3af"
          fontFamily="Arial,sans-serif"
          transform="rotate(-90 8 160)"
        >
          LINKS
        </text>
        <text
          x="192"
          y="160"
          textAnchor="middle"
          fontSize="7"
          fill="#9ca3af"
          fontFamily="Arial,sans-serif"
          transform="rotate(90 192 160)"
        >
          RECHTS
        </text>

        {/* Front bumper */}
        <rect
          x="56"
          y="17"
          width="88"
          height="12"
          rx="4"
          fill="#d1d5db"
          stroke="#6b7280"
          strokeWidth="1"
        />
        {/* Hood */}
        <rect
          x="61"
          y="29"
          width="78"
          height="55"
          fill="#f9fafb"
          stroke="#6b7280"
          strokeWidth="1"
        />
        {/* Front windshield */}
        <path
          d="M66,84 L134,84 L138,96 L62,96 Z"
          fill="#bfdbfe"
          stroke="#6b7280"
          strokeWidth="0.8"
        />
        {/* Cabin */}
        <rect
          x="61"
          y="96"
          width="78"
          height="78"
          fill="#e5e7eb"
          stroke="#6b7280"
          strokeWidth="1"
        />
        {/* A-pillar lines */}
        <line
          x1="67"
          y1="96"
          x2="62"
          y2="109"
          stroke="#9ca3af"
          strokeWidth="0.6"
        />
        <line
          x1="133"
          y1="96"
          x2="138"
          y2="109"
          stroke="#9ca3af"
          strokeWidth="0.6"
        />
        {/* Rear windshield */}
        <path
          d="M62,174 L138,174 L134,186 L66,186 Z"
          fill="#bfdbfe"
          stroke="#6b7280"
          strokeWidth="0.8"
        />
        {/* Trunk */}
        <rect
          x="61"
          y="186"
          width="78"
          height="52"
          fill="#f9fafb"
          stroke="#6b7280"
          strokeWidth="1"
        />
        {/* Rear bumper */}
        <rect
          x="56"
          y="238"
          width="88"
          height="12"
          rx="4"
          fill="#d1d5db"
          stroke="#6b7280"
          strokeWidth="1"
        />

        {/* Front-left wheel */}
        <rect x="38" y="37" width="18" height="32" rx="3" fill="#374151" />
        {/* Front-right wheel */}
        <rect x="144" y="37" width="18" height="32" rx="3" fill="#374151" />
        {/* Rear-left wheel */}
        <rect x="38" y="198" width="18" height="32" rx="3" fill="#374151" />
        {/* Rear-right wheel */}
        <rect x="144" y="198" width="18" height="32" rx="3" fill="#374151" />

        {/* Damage markers */}
        {markers.map((m) => (
          <g
            key={m.id}
            data-marker="true"
            onClick={(e) => {
              e.stopPropagation();
              removeMarker(m.id);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.stopPropagation();
                removeMarker(m.id);
              }
            }}
            tabIndex={0}
            aria-label={`Marker ${m.type} entfernen`}
            className="cursor-pointer"
          >
            <circle
              cx={m.x}
              cy={m.y}
              r="8"
              fill={MARKER_COLORS[m.type]}
              stroke="white"
              strokeWidth="1"
              opacity="0.95"
            />
            <text
              x={m.x}
              y={m.y + 3.5}
              textAnchor="middle"
              fontSize="7"
              fill="white"
              fontWeight="bold"
              fontFamily="Arial,sans-serif"
            >
              {m.type}
            </text>
          </g>
        ))}
      </svg>

      {/* Marker type selector */}
      {pendingPos && (
        <div
          className="absolute z-20 bg-white border border-gray-200 rounded shadow-md p-1.5 w-[130px]"
          style={{ top: 0, left: "170px" }}
        >
          <div className="text-[9px] text-gray-400 font-semibold mb-1 uppercase tracking-wide">
            Schadensart:
          </div>
          {(["B", "D", "K", "R", "S"] as MarkerType[]).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => addMarker(t)}
              className="flex items-center gap-1.5 w-full text-[10px] hover:bg-gray-50 px-1 py-0.5 rounded"
              data-ocid="aussen.button"
            >
              <span
                className="w-4 h-4 rounded-full flex-shrink-0 flex items-center justify-center text-white font-bold"
                style={{ fontSize: "8px", backgroundColor: MARKER_COLORS[t] }}
              >
                {t}
              </span>
              <span className="text-gray-700">{MARKER_LABELS[t]}</span>
            </button>
          ))}
          <button
            type="button"
            onClick={() => setPendingPos(null)}
            className="w-full text-center text-[9px] text-gray-400 hover:text-gray-600 mt-1 pt-1 border-t border-gray-100 flex items-center justify-center gap-0.5"
          >
            <X className="h-2.5 w-2.5" /> Abbrechen
          </button>
        </div>
      )}
      <p className="text-[8px] text-gray-400 mt-0.5">
        Klick = Marker setzen · Marker klicken = löschen
      </p>
    </div>
  );
}

// ─── Reusable form primitives ─────────────────────────────────────────────────

function FL({
  children,
  className = "",
}: { children: React.ReactNode; className?: string }) {
  return <span className={`doc-label ${className}`}>{children}</span>;
}

function FInput({
  value,
  onChange,
  type = "text",
  placeholder,
  ocid,
  className = "",
  step,
}: {
  value: string;
  onChange: (v: string) => void;
  type?: string;
  placeholder?: string;
  ocid?: string;
  className?: string;
  step?: string;
}) {
  return (
    <input
      type={type}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className={`doc-input ${className}`}
      data-ocid={ocid}
      step={step}
    />
  );
}

function FTextarea({
  value,
  onChange,
  rows = 2,
  ocid,
}: {
  value: string;
  onChange: (v: string) => void;
  rows?: number;
  ocid?: string;
}) {
  return (
    <textarea
      value={value}
      onChange={(e) => onChange(e.target.value)}
      rows={rows}
      className="doc-textarea"
      data-ocid={ocid}
    />
  );
}

function JN({
  id,
  value,
  onChange,
  ocid,
}: {
  id: string;
  value: boolean;
  onChange: (v: boolean) => void;
  ocid: string;
}) {
  return (
    <span className="inline-flex items-center gap-2 text-[11px]">
      <label className="inline-flex items-center gap-0.5 cursor-pointer">
        <input
          type="radio"
          name={id}
          value="ja"
          checked={value}
          onChange={() => onChange(true)}
          className="w-3 h-3 accent-blue-700"
          data-ocid={ocid}
        />
        ja
      </label>
      <label className="inline-flex items-center gap-0.5 cursor-pointer">
        <input
          type="radio"
          name={id}
          value="nein"
          checked={!value}
          onChange={() => onChange(false)}
          className="w-3 h-3 accent-blue-700"
          data-ocid={ocid}
        />
        nein
      </label>
    </span>
  );
}

function CB({
  id,
  label,
  checked,
  onChange,
  ocid,
}: {
  id: string;
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  ocid: string;
}) {
  return (
    <label
      htmlFor={id}
      className="flex items-center gap-1.5 cursor-pointer text-[11px] py-0.5 hover:text-gray-900"
    >
      <input
        type="checkbox"
        id={id}
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="w-3 h-3 rounded-sm accent-blue-700"
        data-ocid={ocid}
      />
      {label}
    </label>
  );
}

function SH({ title }: { title: string }) {
  return <div className="doc-section-header">{title}</div>;
}

// ja/nein checkbox pair for documents section
function DocItem({
  label,
  value,
  onChange,
  id,
  ocid,
}: {
  label: string;
  value: boolean;
  onChange: (v: boolean) => void;
  id: string;
  ocid: string;
}) {
  return (
    <div className="flex items-center gap-1 text-[10px] py-0.5 border-b border-gray-100">
      <span className="flex-1 leading-tight text-gray-700">{label}</span>
      <label className="inline-flex items-center gap-0.5 cursor-pointer whitespace-nowrap">
        <input
          type="radio"
          name={id}
          value="ja"
          checked={value}
          onChange={() => onChange(true)}
          className="w-2.5 h-2.5 accent-blue-700"
          data-ocid={ocid}
        />
        <span className="text-gray-600">ja</span>
      </label>
      <label className="ml-1 inline-flex items-center gap-0.5 cursor-pointer whitespace-nowrap">
        <input
          type="radio"
          name={id}
          value="nein"
          checked={!value}
          onChange={() => onChange(false)}
          className="w-2.5 h-2.5 accent-blue-700"
          data-ocid={ocid}
        />
        <span className="text-gray-600">nein</span>
      </label>
    </div>
  );
}

// ─── Main form ────────────────────────────────────────────────────────────────

export function ProtocolForm({
  protocolId,
  onBack,
  onSaved,
}: ProtocolFormProps) {
  const [data, setData] = useState<Protocol>(defaultProtocol);
  const [loaded, setLoaded] = useState(false);
  const [damageMarkers, setDamageMarkers] = useState<DamageMarker[]>([]);
  const [photoUrls, setPhotoUrls] = useState<string[]>([]);

  // Local-only state (no backend fields for these)
  const [unfallBemerkungen, setUnfallBemerkungen] = useState("");
  const [austauschBemerkungen, setAustauschBemerkungen] = useState("");
  const [bereifungBemerkungen, setBereifungBemerkungen] = useState("");
  const [sommerVorhanden, setSommerVorhanden] = useState(false);
  const [sommerStahl, setSommerStahl] = useState(false);
  const [sommerAlu, setSommerAlu] = useState(false);
  const [winterVorhanden, setWinterVorhanden] = useState(false);
  const [winterStahl, setWinterStahl] = useState(false);
  const [winterAlu, setWinterAlu] = useState(false);

  const createProtocol = useCreateProtocol();
  const updateProtocol = useUpdateProtocol();
  const { data: existing, isLoading } = useGetProtocol(protocolId ?? null);

  if (existing && !loaded) {
    setData(existing.protocol);
    setLoaded(true);
  }

  const set = useCallback(
    <K extends keyof Protocol>(key: K, value: Protocol[K]) => {
      setData((prev) => ({ ...prev, [key]: value }));
    },
    [],
  );

  const handleSave = async () => {
    try {
      if (protocolId != null) {
        await updateProtocol.mutateAsync({ id: protocolId, protocol: data });
        toast.success("Protokoll aktualisiert");
      } else {
        await createProtocol.mutateAsync(data);
        toast.success("Protokoll gespeichert");
      }
      onSaved();
    } catch {
      toast.error("Fehler beim Speichern");
    }
  };

  const isPending = createProtocol.isPending || updateProtocol.isPending;

  if (isLoading && protocolId) {
    return (
      <div
        className="flex items-center justify-center py-20"
        data-ocid="form.loading_state"
      >
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  // Interior inspection rows (all have backend fields)
  const innenRows = [
    { label: "Vordersitze", base: "vordersitze" },
    { label: "Rücksitze", base: "ruecksitze" },
    { label: "Innenverkleidung", base: "innenverkleidung" },
    { label: "Dachhimmel", base: "dachhimmel" },
    { label: "Kofferraum / Ladefläche", base: "kofferraum" },
    { label: "Armaturentafel / Mittelkonsole", base: "armaturentafel" },
  ];

  return (
    <div className="max-w-4xl mx-auto px-2 sm:px-4 pb-12">
      {/* ── Toolbar (no-print) ── */}
      <div className="flex items-center gap-2 mb-4 no-print">
        <Button
          variant="ghost"
          size="sm"
          onClick={onBack}
          className="gap-1.5 text-muted-foreground hover:text-foreground"
          data-ocid="form.cancel_button"
        >
          <ChevronLeft className="h-4 w-4" />
          Zurück zur Übersicht
        </Button>
      </div>

      {/* ══════════════════ DOCUMENT PAPER ══════════════════ */}
      <div className="doc-paper print-container">
        {/* ─ Document title bar ─ */}
        <div className="flex items-start justify-between px-4 py-3 border-b-2 border-gray-700">
          <div>
            <div className="text-[9px] text-gray-500 uppercase tracking-widest font-semibold">
              Deutsche Leasing AG
            </div>
            <div className="text-[22px] font-bold text-gray-800 leading-tight tracking-tight">
              Rücknahme-Protokoll
            </div>
            <div className="text-[9px] text-gray-400 mt-0.5">
              Fahrzeugrückgabe · Zustandsdokumentation
            </div>
          </div>
          <div className="text-right">
            <div className="inline-block bg-form-header text-white text-[10px] font-bold px-3 py-1.5 rounded-sm tracking-wide">
              DL
            </div>
            <div className="text-[8px] text-gray-400 mt-1">Version 2024</div>
          </div>
        </div>

        {/* ─────────────────────────────────────────────── */}
        {/* BLOCK 1: Vertrags- / Fahrzeugdaten            */}
        {/* ─────────────────────────────────────────────── */}
        <div className="border-b border-gray-300">
          <div className="doc-row-2col">
            <div className="doc-field">
              <FL>Vertrags-Nr.</FL>
              <FInput
                value={data.vertragsnummer}
                onChange={(v) => set("vertragsnummer", v)}
                ocid="header.input"
                placeholder="z.B. L-2024-00123"
              />
            </div>
            <div className="doc-field">
              <FL>Tachostand bei Übernahme</FL>
              <div className="flex items-baseline gap-1">
                <FInput
                  value={data.tacho_uebernahme}
                  onChange={(v) => set("tacho_uebernahme", v)}
                  ocid="header.input"
                  placeholder="__________"
                  className="flex-1"
                />
                <span className="text-[10px] text-gray-500 flex-shrink-0">
                  km
                </span>
              </div>
            </div>
          </div>
          <div className="doc-row-2col">
            <div className="doc-field">
              <FL>Leasing-Nehmer</FL>
              <FInput
                value={data.leasingnehmer}
                onChange={(v) => set("leasingnehmer", v)}
                ocid="header.input"
              />
            </div>
            <div className="doc-field">
              <FL>Kennzeichen</FL>
              <FInput
                value={data.kennzeichen}
                onChange={(v) => set("kennzeichen", v)}
                ocid="header.input"
              />
            </div>
          </div>
          <div className="doc-row-2col">
            <div className="doc-field">
              <FL>PLZ, Ort</FL>
              <FInput
                value={data.plz_ort}
                onChange={(v) => set("plz_ort", v)}
                ocid="header.input"
              />
            </div>
            <div className="doc-field">
              <FL>Herst., Typ</FL>
              <FInput
                value={data.hersteller_typ}
                onChange={(v) => set("hersteller_typ", v)}
                ocid="header.input"
              />
            </div>
          </div>
          <div className="doc-row-2col">
            <div className="doc-field">
              <FL>Nutzer</FL>
              <FInput
                value={data.nutzer}
                onChange={(v) => set("nutzer", v)}
                ocid="header.input"
              />
            </div>
            <div className="doc-field">
              <FL>Fzg.-Ident-Nr.</FL>
              <FInput
                value={data.fahrzeug_ident_nr}
                onChange={(v) => set("fahrzeug_ident_nr", v)}
                ocid="header.input"
              />
            </div>
          </div>
        </div>

        {/* ─────────────────────────────────────────────── */}
        {/* BLOCK 2: Zustandsprüfung außen                */}
        {/* ─────────────────────────────────────────────── */}
        <SH title="Zustandsprüfung außen:" />
        <div
          className="border-b border-gray-300"
          style={{ display: "grid", gridTemplateColumns: "1fr 190px" }}
        >
          {/* Car diagram */}
          <div className="p-3 border-r border-gray-200">
            <CarDiagram markers={damageMarkers} onChange={setDamageMarkers} />
          </div>
          {/* Conditions + legend */}
          <div className="p-2">
            <div className="text-[10px] font-semibold text-gray-700 mb-1.5">
              Erschwerte Übernahmebedingungen durch:
            </div>
            <CB
              id="verschmutzung"
              label="Verschmutzung"
              checked={data.verschmutzung}
              onChange={(v) => set("verschmutzung", v)}
              ocid="aussen.checkbox"
            />
            <CB
              id="regen_naesse"
              label="Regen / Nässe"
              checked={data.regen_naesse}
              onChange={(v) => set("regen_naesse", v)}
              ocid="aussen.checkbox"
            />
            <CB
              id="dunkelheit"
              label="Dunkelheit"
              checked={data.dunkelheit}
              onChange={(v) => set("dunkelheit", v)}
              ocid="aussen.checkbox"
            />
            <CB
              id="parkhaus"
              label="Parkhaus"
              checked={data.parkhaus}
              onChange={(v) => set("parkhaus", v)}
              ocid="aussen.checkbox"
            />
            <CB
              id="schnee_eis"
              label="Schnee / Eis"
              checked={data.schnee_eis}
              onChange={(v) => set("schnee_eis", v)}
              ocid="aussen.checkbox"
            />
            <div className="mt-3 pt-2 border-t border-gray-200 text-[9px] text-gray-500 leading-[1.55]">
              <span className="font-bold">B</span> = Beschädigung&emsp;
              <span className="font-bold">D</span> = Delle
              <br />
              <span className="font-bold">K</span> = Kratzer&emsp;
              <span className="font-bold">R</span> = Rost
              <br />
              <span className="font-bold">S</span> = Steinschlag / Rissbildung
            </div>
          </div>
        </div>

        {/* ─────────────────────────────────────────────── */}
        {/* Fotodokumentation                              */}
        {/* ─────────────────────────────────────────────── */}
        <SH title="Fotodokumentation:" />
        <div className="border-b border-gray-300 p-3">
          <div className="flex flex-wrap gap-3 mb-3">
            {photoUrls.map((url, idx) => (
              <div
                key={url}
                className="relative w-24 h-24 rounded border border-gray-300 overflow-hidden bg-gray-100 group"
                data-ocid={`damage.photo.item.${idx + 1}`}
              >
                <img
                  src={url}
                  alt={`Foto ${idx + 1}`}
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => {
                    URL.revokeObjectURL(url);
                    setPhotoUrls((prev) => prev.filter((_, i) => i !== idx));
                  }}
                  className="absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity leading-none"
                  data-ocid={`damage.photo.delete_button.${idx + 1}`}
                  title="Foto entfernen"
                >
                  ×
                </button>
              </div>
            ))}
            <label
              className="w-24 h-24 rounded border-2 border-dashed border-gray-300 bg-gray-50 hover:bg-gray-100 cursor-pointer flex flex-col items-center justify-center text-gray-500 hover:text-gray-700 transition-colors"
              data-ocid="damage.upload_button"
              title="Foto hinzufügen"
            >
              <span className="text-2xl leading-none mb-1">+</span>
              <span className="text-[10px] text-center leading-tight">
                Foto hinzufügen
              </span>
              <input
                type="file"
                accept="image/*"
                multiple
                className="sr-only"
                onChange={(e) => {
                  const files = Array.from(e.target.files ?? []);
                  const urls = files.map((f) => URL.createObjectURL(f));
                  setPhotoUrls((prev) => [...prev, ...urls]);
                  e.target.value = "";
                }}
              />
            </label>
          </div>
          {photoUrls.length === 0 && (
            <p className="text-[10px] text-gray-400 italic">
              Noch keine Fotos hinzugefügt. Klicken Sie auf "+ Foto hinzufügen",
              um Schadensfotos zu dokumentieren.
            </p>
          )}
          {photoUrls.length > 0 && (
            <p className="text-[10px] text-gray-500">
              {photoUrls.length} {photoUrls.length === 1 ? "Foto" : "Fotos"}{" "}
              hinzugefügt
            </p>
          )}
        </div>

        {/* ─────────────────────────────────────────────── */}
        {/* BLOCK 3: Unfall + Technik                     */}
        {/* ─────────────────────────────────────────────── */}
        <SH title="Unfall + Technik:" />
        <div
          className="border-b border-gray-300"
          style={{ display: "grid", gridTemplateColumns: "1fr 160px" }}
        >
          <div className="p-2 border-r border-gray-200">
            <div className="text-[10px] text-gray-600 mb-1 leading-tight">
              Sind dem Übergebenden Unfall-Vorschäden oder technische Mängel
              bekannt?
            </div>
            <FTextarea
              value={unfallBemerkungen}
              onChange={setUnfallBemerkungen}
              rows={3}
              ocid="technik.textarea"
            />
          </div>
          <div className="p-2 space-y-3">
            <div>
              <FL>Unfall:</FL>
              <JN
                id="unfall_yn"
                value={data.unfall_vorschaeden_bekannt}
                onChange={(v) => set("unfall_vorschaeden_bekannt", v)}
                ocid="technik.radio"
              />
            </div>
            <div>
              <FL>Technik:</FL>
              <JN
                id="technik_yn"
                value={data.technische_maengel_bekannt}
                onChange={(v) => set("technische_maengel_bekannt", v)}
                ocid="technik.radio"
              />
            </div>
          </div>
        </div>

        {/* ─────────────────────────────────────────────── */}
        {/* BLOCK 4: Austausch?                           */}
        {/* ─────────────────────────────────────────────── */}
        <SH title="Austausch?" />
        <div className="border-b border-gray-300 p-2 space-y-2">
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            <div className="flex items-center gap-2 min-w-[120px]">
              <FL>Motor:</FL>
              <JN
                id="motor_yn"
                value={data.austausch_motor}
                onChange={(v) => set("austausch_motor", v)}
                ocid="austausch.radio"
              />
            </div>
            <div className="flex items-center gap-2 min-w-[120px]">
              <FL>Getriebe:</FL>
              <JN
                id="getriebe_yn"
                value={data.austausch_getriebe}
                onChange={(v) => set("austausch_getriebe", v)}
                ocid="austausch.radio"
              />
            </div>
            <div className="flex items-center gap-2 min-w-[120px]">
              <FL>Tacho:</FL>
              <JN
                id="tacho_austausch_yn"
                value={data.tacho}
                onChange={(v) => set("tacho", v)}
                ocid="austausch.radio"
              />
            </div>
          </div>
          <FTextarea
            value={austauschBemerkungen}
            onChange={setAustauschBemerkungen}
            rows={2}
            ocid="austausch.textarea"
          />
        </div>

        {/* ─────────────────────────────────────────────── */}
        {/* BLOCK 5: Bereifung + Technikcheck (2-col)     */}
        {/* ─────────────────────────────────────────────── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 border-b border-gray-300">
          {/* ── Bereifung ── */}
          <div className="border-r border-gray-200">
            <SH title="Bereifung:" />
            <div className="p-2 space-y-2">
              <div>
                <CB
                  id="sommer_vorhanden"
                  label="Sommerreifen"
                  checked={sommerVorhanden}
                  onChange={setSommerVorhanden}
                  ocid="bereifung.checkbox"
                />
                <div className="pl-4">
                  <CB
                    id="sommer_stahl"
                    label="auf Stahlfelgen"
                    checked={sommerStahl}
                    onChange={setSommerStahl}
                    ocid="bereifung.checkbox"
                  />
                  <CB
                    id="sommer_alu"
                    label="auf Alufelgen"
                    checked={sommerAlu}
                    onChange={setSommerAlu}
                    ocid="bereifung.checkbox"
                  />
                </div>
              </div>
              <div>
                <CB
                  id="winter_vorhanden"
                  label="Winterreifen"
                  checked={winterVorhanden}
                  onChange={setWinterVorhanden}
                  ocid="bereifung.checkbox"
                />
                <div className="pl-4">
                  <CB
                    id="winter_stahl"
                    label="auf Stahlfelgen"
                    checked={winterStahl}
                    onChange={setWinterStahl}
                    ocid="bereifung.checkbox"
                  />
                  <CB
                    id="winter_alu"
                    label="auf Alufelgen"
                    checked={winterAlu}
                    onChange={setWinterAlu}
                    ocid="bereifung.checkbox"
                  />
                </div>
              </div>
              <div>
                <FL>Anmerkungen:</FL>
                <FTextarea
                  value={bereifungBemerkungen}
                  onChange={setBereifungBemerkungen}
                  rows={2}
                  ocid="bereifung.textarea"
                />
              </div>
            </div>
          </div>

          {/* ── Technikcheck ── */}
          <div>
            <SH title="Technikcheck:" />
            <div className="p-2 space-y-2.5">
              {/* Profiltiefe Sommer */}
              <div className="flex items-center gap-2">
                <FL className="flex-1">Profiltiefe Sommerreifen (mm):</FL>
                <FInput
                  type="number"
                  step="0.1"
                  value={data.sommer_vl}
                  onChange={(v) => set("sommer_vl", v)}
                  placeholder="2.5"
                  ocid="technik.input"
                  className="w-24 text-center"
                />
              </div>

              {/* Profiltiefe Winter */}
              <div className="flex items-center gap-2">
                <FL className="flex-1">Profiltiefe Winterreifen (mm):</FL>
                <FInput
                  type="number"
                  step="0.1"
                  value={data.winter_vl}
                  onChange={(v) => set("winter_vl", v)}
                  placeholder="2.5"
                  ocid="technik.input"
                  className="w-24 text-center"
                />
              </div>

              {/* Motoröl + Kühlmittel */}
              <div className="flex items-center justify-between">
                <FL>Motorölstand i.O.?</FL>
                <JN
                  id="motoroel"
                  value={data.motoroel_ok}
                  onChange={(v) => set("motoroel_ok", v)}
                  ocid="technik.radio"
                />
              </div>
              <div className="flex items-center justify-between">
                <FL>Kühlmittelstand i.O.?</FL>
                <JN
                  id="kuehlmittel"
                  value={data.kuehlmittel_ok}
                  onChange={(v) => set("kuehlmittel_ok", v)}
                  ocid="technik.radio"
                />
              </div>

              {/* Tankfüllung */}
              <div>
                <FL>Tankfüllung:</FL>
                <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                  {["leer", "1/4", "1/2", "3/4", "voll"].map((opt) => (
                    <label
                      key={opt}
                      className="inline-flex items-center gap-0.5 text-[10px] cursor-pointer"
                    >
                      <input
                        type="radio"
                        name="tankfuellung"
                        value={opt}
                        checked={data.tankfuellung === opt}
                        onChange={() => set("tankfuellung", opt)}
                        className="w-3 h-3 accent-blue-700"
                        data-ocid="technik.radio"
                      />
                      {opt}
                    </label>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ─────────────────────────────────────────────── */}
        {/* BLOCK 6: Zustandsprüfung innen                */}
        {/* ─────────────────────────────────────────────── */}
        <SH title="Zustandsprüfung innen:" />
        <div className="border-b border-gray-300">
          <table className="w-full">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="text-left px-3 py-1 text-[10px] font-semibold text-gray-600">
                  Bereich
                </th>
                <th
                  className="text-center px-2 py-1 text-[10px] font-semibold text-gray-600 w-12"
                  title="Beschädigung"
                >
                  B
                </th>
                <th
                  className="text-center px-2 py-1 text-[10px] font-semibold text-gray-600 w-12"
                  title="Verschmutzung"
                >
                  V
                </th>
                <th
                  className="text-center px-2 py-1 text-[10px] font-semibold text-gray-600 w-12"
                  title="Riss"
                >
                  R
                </th>
              </tr>
            </thead>
            <tbody>
              {innenRows.map(({ label, base }, idx) => (
                <tr
                  key={base}
                  className="border-b border-gray-100 hover:bg-gray-50"
                  data-ocid={`innen.row.${idx + 1}`}
                >
                  <td className="px-3 py-1 text-[11px] text-gray-700">
                    {label}
                  </td>
                  {(["b", "v", "r"] as const).map((suffix) => {
                    const k = `${base}_${suffix}` as keyof Protocol;
                    return (
                      <td key={suffix} className="text-center px-2 py-1">
                        <input
                          type="checkbox"
                          checked={data[k] as boolean}
                          onChange={(e) => set(k, e.target.checked)}
                          className="w-3.5 h-3.5 accent-blue-700"
                          data-ocid={`innen.checkbox.${idx + 1}`}
                        />
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
          <div className="text-[9px] text-gray-400 px-3 py-1">
            B = Beschädigung &nbsp; V = Verschmutzung &nbsp; R = Riss
          </div>
          <div className="flex items-center gap-2 px-3 py-1.5 border-t border-gray-100">
            <FL>Anzahl Sitze (bei Vans):</FL>
            <FInput
              value={data.anzahl_sitze_van}
              onChange={(v) => set("anzahl_sitze_van", v)}
              ocid="innen.input"
              className="w-16"
              placeholder="7"
            />
          </div>
        </div>

        {/* ─────────────────────────────────────────────── */}
        {/* BLOCK 7: Dokumente, Ausstattung, Anzeigen     */}
        {/* ─────────────────────────────────────────────── */}
        <SH title="Dokumente, Ausstattung, Anzeigen:" />
        <div className="border-b border-gray-300">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-gray-200">
            {/* Column 1 */}
            <div className="p-2 space-y-0">
              <DocItem
                id="fahrzeugschein_zb1"
                label="Fahrzeugschein od. ZB1"
                value={data.fahrzeugschein_zb1}
                onChange={(v) => set("fahrzeugschein_zb1", v)}
                ocid="dok.radio"
              />
              <DocItem
                id="coc"
                label="EWG Übereinstimmungserklärung / CoC"
                value={data.coc}
                onChange={(v) => set("coc", v)}
                ocid="dok.radio"
              />
              <DocItem
                id="hu_au"
                label="Letzte HU/AU-Bescheinigung"
                value={data.hu_au_bescheinigung}
                onChange={(v) => set("hu_au_bescheinigung", v)}
                ocid="dok.radio"
              />
              <div className="flex items-center gap-1 pl-2 py-0.5 text-[9px] text-gray-500">
                gültig bis:
                <FInput
                  type="date"
                  value={data.hu_au_gueltig_bis}
                  onChange={(v) => set("hu_au_gueltig_bis", v)}
                  ocid="dok.input"
                  className="flex-1"
                />
              </div>
              <DocItem
                id="radio_dok"
                label="Radio"
                value={data.radio}
                onChange={(v) => set("radio", v)}
                ocid="dok.radio"
              />
              <div className="flex items-center gap-1 pl-2 py-0.5 text-[9px] text-gray-500">
                Code-Card Nr.:
                <FInput
                  value={data.code_card_nr}
                  onChange={(v) => set("code_card_nr", v)}
                  ocid="dok.input"
                  className="flex-1"
                />
              </div>
            </div>

            {/* Column 2 */}
            <div className="p-2 space-y-0">
              <DocItem
                id="serviceheft"
                label="Kundendienst- / Serviceheft"
                value={data.serviceheft}
                onChange={(v) => set("serviceheft", v)}
                ocid="dok.radio"
              />
              <DocItem
                id="bedienungsanleitung"
                label="Bedienungsanleitung"
                value={data.bedienungsanleitung}
                onChange={(v) => set("bedienungsanleitung", v)}
                ocid="dok.radio"
              />
              <DocItem
                id="navi"
                label="Original- / Navigationsgerät"
                value={data.navi_dvd_cd}
                onChange={(v) => set("navi_dvd_cd", v)}
                ocid="dok.radio"
              />
              <DocItem
                id="autotelefon"
                label="Autotelefon / Handy"
                value={data.autotelefon_handy}
                onChange={(v) => set("autotelefon_handy", v)}
                ocid="dok.radio"
              />
              <div className="flex items-center gap-1.5 mt-2 text-[10px] text-gray-600">
                <FL>Anzahl Schlüssel:</FL>
                <FInput
                  value={data.anzahl_schluessel}
                  onChange={(v) => set("anzahl_schluessel", v)}
                  ocid="dok.input"
                  className="w-12"
                  placeholder="2"
                />
              </div>
            </div>

            {/* Column 3 */}
            <div className="p-2 space-y-0">
              <DocItem
                id="gepaeckraum"
                label="Gepäckraumabdeckung"
                value={data.gepaeckraumabdeckung}
                onChange={(v) => set("gepaeckraumabdeckung", v)}
                ocid="dok.radio"
              />
              <DocItem
                id="reserverad"
                label="Reserverad / Kompressor"
                value={data.reserverad_kompressor}
                onChange={(v) => set("reserverad_kompressor", v)}
                ocid="dok.radio"
              />
              <DocItem
                id="bordwerkzeug"
                label="Bordwerkzeug"
                value={data.bordwerkzeug}
                onChange={(v) => set("bordwerkzeug", v)}
                ocid="dok.radio"
              />
              <DocItem
                id="anhaengerkupplung"
                label="Anhängerkupplung / Schlüssel"
                value={data.anhaengerkupplung_schluessel}
                onChange={(v) => set("anhaengerkupplung_schluessel", v)}
                ocid="dok.radio"
              />
              <div className="flex items-center gap-1 mt-1.5 text-[9px] text-gray-600">
                Tankkarten: Anzahl
                <FInput
                  value={data.tankkarten_anzahl}
                  onChange={(v) => set("tankkarten_anzahl", v)}
                  ocid="dok.input"
                  className="w-8"
                />
              </div>
              <div className="flex items-center gap-1 mt-0.5 text-[9px] text-gray-600">
                Marken:
                <FInput
                  value={data.tankkarten_marken}
                  onChange={(v) => set("tankkarten_marken", v)}
                  ocid="dok.input"
                  className="flex-1"
                />
              </div>
            </div>
          </div>

          {/* Warnanzeigen + Kundendienst */}
          <div className="border-t border-gray-200 p-2 space-y-1.5">
            <div className="flex items-center gap-2 flex-wrap">
              <CB
                id="warnanzeigen_aktiv"
                label="Warnanzeigen aktiv"
                checked={data.warnanzeigen_aktiv}
                onChange={(v) => set("warnanzeigen_aktiv", v)}
                ocid="dok.checkbox"
              />
              <span className="text-[10px] text-gray-500">ja</span>
              {data.warnanzeigen_aktiv && (
                <div className="flex items-center gap-1 flex-1 min-w-[160px]">
                  <span className="text-[10px] text-gray-600">welche?</span>
                  <FInput
                    value={data.warnanzeigen_welche}
                    onChange={(v) => set("warnanzeigen_welche", v)}
                    ocid="dok.input"
                    className="flex-1"
                  />
                </div>
              )}
            </div>
            <div className="flex items-center gap-3 flex-wrap">
              <span className="text-[10px] text-gray-600">
                Letzter Kundendienst bei km
              </span>
              <FInput
                value={data.kundendienst_km}
                onChange={(v) => set("kundendienst_km", v)}
                ocid="dok.input"
                className="w-24"
                placeholder="50.000"
              />
              <span className="text-[10px] text-gray-600">Datum</span>
              <FInput
                type="date"
                value={data.kundendienst_datum}
                onChange={(v) => set("kundendienst_datum", v)}
                ocid="dok.input"
              />
            </div>
          </div>
        </div>

        {/* ─────────────────────────────────────────────── */}
        {/* BLOCK 8: Übergabe & Unterschriften            */}
        {/* ─────────────────────────────────────────────── */}
        <SH title="Übergabe & Unterschriften:" />
        <div className="p-3 space-y-4">
          {/* Legal disclaimer */}
          <p className="text-[9px] text-gray-500 leading-relaxed border border-gray-200 rounded-sm p-2 bg-gray-50">
            Der Zustand des Fahrzeuges wurde bei der Übergabe gemeinsam
            festgestellt und entspricht den vorstehenden Angaben. Nachträgliche
            Reklamationen werden nicht anerkannt. Mit der Unterschrift
            bestätigen beide Parteien die Richtigkeit der vorstehenden Angaben.
          </p>

          {/* Übernahmeort, Datum, Uhrzeit */}
          <div className="grid grid-cols-3 gap-3">
            <div>
              <FL>Übernahmeort</FL>
              <FInput
                value={data.uebernahmeort}
                onChange={(v) => set("uebernahmeort", v)}
                ocid="sig.input"
                placeholder="z.B. München"
              />
            </div>
            <div>
              <FL>Datum</FL>
              <FInput
                type="date"
                value={data.datum}
                onChange={(v) => set("datum", v)}
                ocid="sig.input"
              />
            </div>
            <div>
              <FL>Uhrzeit</FL>
              <FInput
                type="time"
                value={data.uhrzeit}
                onChange={(v) => set("uhrzeit", v)}
                ocid="sig.input"
              />
            </div>
          </div>

          {/* Name fields */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <FL>Abholer / Bevollmächtigter des Leasing-Gebers</FL>
              <FInput
                value={data.name_abholer}
                onChange={(v) => set("name_abholer", v)}
                ocid="sig.input"
                placeholder="Name in Druckschrift"
              />
            </div>
            <div>
              <FL>Bevollmächtigter des Leasing-Nehmers</FL>
              <FInput
                value={data.name_bevollmaechtigter}
                onChange={(v) => set("name_bevollmaechtigter", v)}
                ocid="sig.input"
                placeholder="Name in Druckschrift"
              />
            </div>
          </div>

          {/* Signature pads */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <SignaturePad
              id="sig_abholer"
              label="Unterschrift des Abholers"
              value={data.unterschrift_abholer}
              onChange={(v) => set("unterschrift_abholer", v)}
            />
            <SignaturePad
              id="sig_bevollmaechtigter"
              label="Unterschrift des Bevollmächtigten"
              value={data.unterschrift_bevollmaechtigter}
              onChange={(v) => set("unterschrift_bevollmaechtigter", v)}
            />
          </div>
        </div>

        {/* ── Bottom action bar (no-print) ── */}
        <div className="flex items-center justify-end gap-2 px-4 py-3 border-t border-gray-200 bg-gray-50 no-print">
          <Button
            variant="outline"
            size="sm"
            onClick={() => window.print()}
            className="gap-1.5"
            data-ocid="form.secondary_button"
          >
            <Printer className="h-4 w-4" />
            Als PDF speichern
          </Button>
          <Button
            size="sm"
            onClick={handleSave}
            disabled={isPending}
            className="gap-1.5 bg-form-header hover:bg-form-header/90 text-white"
            data-ocid="form.submit_button"
          >
            {isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            Speichern
          </Button>
        </div>

        {/* ── Branding footer ── */}
        <div className="border-t border-gray-200 px-4 py-2 bg-gray-50 flex items-center justify-between">
          <span className="text-[9px] text-gray-400">
            Deutsche Leasing AG · Rücknahme-Protokoll · Fahrzeugrückgabe
          </span>
          <span className="text-[9px] text-gray-400">
            © {new Date().getFullYear()}. Built with ♥ using{" "}
            <a
              href={`https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(window.location.hostname)}`}
              className="underline hover:text-gray-600"
              target="_blank"
              rel="noreferrer"
            >
              caffeine.ai
            </a>
          </span>
        </div>
      </div>
    </div>
  );
}
