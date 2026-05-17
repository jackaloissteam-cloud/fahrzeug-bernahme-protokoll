import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, Camera, Download, Loader2, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
    createProtocol,
    deletePhoto,
    deleteProtocol,
    getProtocol,
    photoUrl,
    pdfUrl,
    updateProtocol,
    uploadPhoto,
} from "../api";
import { INNEN_ROWS, TANK_OPTIONS, defaultProtocol } from "../protocol";
import {
    BVRRow,
    CheckboxRow,
    FieldLabel,
    JaNein,
    Section,
    Textarea,
    TextInput,
} from "./FormPrimitives";
import { SignaturePad } from "./SignaturePad";

const MAX_PHOTOS = 20;
const STORAGE_KEY = "protocol-draft";

export function ProtocolForm({ protocolId, ersteller, onBack, onSaved }) {
    const [data, setData] = useState(defaultProtocol);
    const [serverId, setServerId] = useState(protocolId || null);
    const [loading, setLoading] = useState(!!protocolId);
    const [saving, setSaving] = useState(false);
    const [uploading, setUploading] = useState(false);

    const set = useCallback((key, value) => {
        setData((prev) => ({ ...prev, [key]: value }));
    }, []);

    // Load protocol if editing
    useEffect(() => {
        if (!protocolId) {
            // Restore draft from localStorage
            try {
                const raw = localStorage.getItem(STORAGE_KEY);
                if (raw) {
                    const draft = JSON.parse(raw);
                    setData({ ...defaultProtocol, ...draft });
                }
            } catch (e) { /* ignore */ }
            return;
        }
        setLoading(true);
        getProtocol(protocolId)
            .then((p) => setData({ ...defaultProtocol, ...p }))
            .catch(() => toast.error("Protokoll konnte nicht geladen werden"))
            .finally(() => setLoading(false));
    }, [protocolId]);

    // Auto-save draft (only for new protocols)
    useEffect(() => {
        if (serverId) return;
        const t = setTimeout(() => {
            try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); } catch (e) { /* ignore */ }
        }, 400);
        return () => clearTimeout(t);
    }, [data, serverId]);

    const handleSave = async () => {
        setSaving(true);
        try {
            const payload = { ...data, ersteller: ersteller || data.ersteller || "" };
            let result;
            if (serverId) {
                result = await updateProtocol(serverId, payload);
                toast.success("Protokoll aktualisiert");
            } else {
                result = await createProtocol(payload);
                setServerId(result.id);
                setData({ ...defaultProtocol, ...result });
                localStorage.removeItem(STORAGE_KEY);
                toast.success("Protokoll gespeichert");
            }
            if (onSaved) onSaved(result.id);
        } catch (e) {
            toast.error("Fehler beim Speichern");
        } finally {
            setSaving(false);
        }
    };

    const handlePhotoUpload = async (e) => {
        const files = Array.from(e.target.files || []);
        e.target.value = "";
        if (!files.length) return;

        // Ensure protocol exists first
        let id = serverId;
        if (!id) {
            try {
                const payload = { ...data, ersteller: ersteller || data.ersteller || "" };
                const created = await createProtocol(payload);
                id = created.id;
                setServerId(id);
                setData((prev) => ({ ...prev, ...created }));
                localStorage.removeItem(STORAGE_KEY);
                toast.success("Protokoll automatisch gespeichert");
            } catch (err) {
                toast.error("Konnte Protokoll nicht erstellen");
                return;
            }
        }

        setUploading(true);
        const currentCount = (data.photos || []).length;
        let added = 0;
        for (const file of files) {
            if (currentCount + added >= MAX_PHOTOS) {
                toast.error(`Maximum ${MAX_PHOTOS} Fotos erreicht`);
                break;
            }
            try {
                const res = await uploadPhoto(id, file);
                setData((prev) => ({ ...prev, photos: [...(prev.photos || []), res.filename] }));
                added++;
            } catch (err) {
                toast.error(`Foto konnte nicht hochgeladen werden: ${file.name}`);
            }
        }
        setUploading(false);
        if (added > 0) toast.success(`${added} Foto${added > 1 ? "s" : ""} hinzugefügt`);
    };

    const handlePhotoDelete = async (fname) => {
        if (!serverId) return;
        try {
            await deletePhoto(serverId, fname);
            setData((prev) => ({ ...prev, photos: (prev.photos || []).filter((f) => f !== fname) }));
            toast.success("Foto entfernt");
        } catch (e) {
            toast.error("Foto konnte nicht entfernt werden");
        }
    };

    const handleDelete = async () => {
        if (!serverId) return;
        if (!window.confirm("Protokoll wirklich löschen?")) return;
        try {
            await deleteProtocol(serverId);
            toast.success("Protokoll gelöscht");
            if (onBack) onBack();
        } catch (e) {
            toast.error("Fehler beim Löschen");
        }
    };

    const handlePdf = () => {
        if (!serverId) {
            toast.error("Bitte zuerst speichern");
            return;
        }
        window.open(pdfUrl(serverId), "_blank");
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center py-32">
                <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
            </div>
        );
    }

    const photos = data.photos || [];

    return (
        <div className="pb-32" data-testid="protocol-form">
            {/* Sticky header */}
            <div className="sticky top-0 z-30 bg-white/90 backdrop-blur-xl border-b border-zinc-200 px-4 h-14 flex items-center gap-2">
                <button
                    type="button"
                    onClick={onBack}
                    className="h-10 w-10 rounded-md hover:bg-zinc-100 flex items-center justify-center"
                    data-testid="btn-back"
                >
                    <ArrowLeft className="w-5 h-5" />
                </button>
                <div className="flex-1">
                    <div className="text-[10px] uppercase tracking-widest text-zinc-500 font-semibold">
                        Rücknahme-Protokoll
                    </div>
                    <div className="text-sm font-semibold text-zinc-900 truncate">
                        {serverId ? data.kennzeichen || "Bearbeiten" : "Neues Protokoll"}
                    </div>
                </div>
                {serverId && (
                    <button
                        type="button"
                        onClick={handlePdf}
                        className="h-10 px-3 rounded-md text-zinc-600 hover:bg-zinc-100 flex items-center gap-1.5 text-sm"
                        data-testid="btn-pdf"
                    >
                        <Download className="w-4 h-4" />
                        <span className="hidden sm:inline">PDF</span>
                    </button>
                )}
            </div>

            <div className="max-w-2xl mx-auto px-4 pt-4 space-y-3">
                {/* Vertragsdaten */}
                <Section title="1 · Vertrags- und Fahrzeugdaten" defaultOpen={true}>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <FieldLabel htmlFor="vertragsnummer">Vertrags-Nr.</FieldLabel>
                            <TextInput id="vertragsnummer" value={data.vertragsnummer} onChange={(v) => set("vertragsnummer", v)} placeholder="z.B. L-2024-00123" />
                        </div>
                        <div>
                            <FieldLabel htmlFor="tacho_uebernahme">Tachostand (km)</FieldLabel>
                            <TextInput id="tacho_uebernahme" value={data.tacho_uebernahme} onChange={(v) => set("tacho_uebernahme", v)} type="number" inputMode="numeric" placeholder="58000" />
                        </div>
                        <div>
                            <FieldLabel htmlFor="leasingnehmer">Leasing-Nehmer</FieldLabel>
                            <TextInput id="leasingnehmer" value={data.leasingnehmer} onChange={(v) => set("leasingnehmer", v)} placeholder="Firma Mustermann GmbH" />
                        </div>
                        <div>
                            <FieldLabel htmlFor="kennzeichen">Kennzeichen</FieldLabel>
                            <TextInput id="kennzeichen" value={data.kennzeichen} onChange={(v) => set("kennzeichen", (v || "").toUpperCase())} placeholder="M-AB 1234" />
                        </div>
                        <div>
                            <FieldLabel htmlFor="plz_ort">PLZ, Ort</FieldLabel>
                            <TextInput id="plz_ort" value={data.plz_ort} onChange={(v) => set("plz_ort", v)} placeholder="80331 München" />
                        </div>
                        <div>
                            <FieldLabel htmlFor="hersteller_typ">Hersteller, Typ</FieldLabel>
                            <TextInput id="hersteller_typ" value={data.hersteller_typ} onChange={(v) => set("hersteller_typ", v)} placeholder="BMW 320d" />
                        </div>
                        <div>
                            <FieldLabel htmlFor="nutzer">Nutzer</FieldLabel>
                            <TextInput id="nutzer" value={data.nutzer} onChange={(v) => set("nutzer", v)} placeholder="Max Mustermann" />
                        </div>
                        <div>
                            <FieldLabel htmlFor="fahrzeug_ident_nr">Fzg.-Ident-Nr. (VIN)</FieldLabel>
                            <TextInput id="fahrzeug_ident_nr" value={data.fahrzeug_ident_nr} onChange={(v) => set("fahrzeug_ident_nr", (v || "").toUpperCase())} placeholder="WBA..." />
                        </div>
                    </div>
                </Section>

                {/* Zustand außen */}
                <Section title="2 · Zustandsprüfung außen">
                    <div className="tiny-label mb-2">Erschwerte Übernahmebedingungen</div>
                    <div className="grid grid-cols-1 sm:grid-cols-2">
                        <CheckboxRow id="verschmutzung" label="Verschmutzung" checked={data.verschmutzung} onChange={(v) => set("verschmutzung", v)} />
                        <CheckboxRow id="regen_naesse" label="Regen / Nässe" checked={data.regen_naesse} onChange={(v) => set("regen_naesse", v)} />
                        <CheckboxRow id="dunkelheit" label="Dunkelheit" checked={data.dunkelheit} onChange={(v) => set("dunkelheit", v)} />
                        <CheckboxRow id="parkhaus" label="Parkhaus" checked={data.parkhaus} onChange={(v) => set("parkhaus", v)} />
                        <CheckboxRow id="schnee_eis" label="Schnee / Eis" checked={data.schnee_eis} onChange={(v) => set("schnee_eis", v)} />
                    </div>
                </Section>

                {/* Unfall + Technik */}
                <Section title="3 · Unfall & Technik">
                    <div className="space-y-4">
                        <div className="flex items-center justify-between">
                            <FieldLabel>Unfall-Vorschäden bekannt?</FieldLabel>
                            <JaNein id="unfall_vorschaeden" value={data.unfall_vorschaeden_bekannt} onChange={(v) => set("unfall_vorschaeden_bekannt", v)} />
                        </div>
                        <div className="flex items-center justify-between">
                            <FieldLabel>Technische Mängel bekannt?</FieldLabel>
                            <JaNein id="technische_maengel" value={data.technische_maengel_bekannt} onChange={(v) => set("technische_maengel_bekannt", v)} />
                        </div>
                        <div>
                            <FieldLabel htmlFor="unfall_bemerkungen">Bemerkungen</FieldLabel>
                            <Textarea id="unfall_bemerkungen" value={data.unfall_bemerkungen} onChange={(v) => set("unfall_bemerkungen", v)} rows={3} />
                        </div>
                    </div>
                </Section>

                {/* Austausch */}
                <Section title="4 · Austausch?">
                    <div className="space-y-4">
                        <div className="flex items-center justify-between">
                            <FieldLabel>Motor</FieldLabel>
                            <JaNein id="austausch_motor" value={data.austausch_motor} onChange={(v) => set("austausch_motor", v)} />
                        </div>
                        <div className="flex items-center justify-between">
                            <FieldLabel>Getriebe</FieldLabel>
                            <JaNein id="austausch_getriebe" value={data.austausch_getriebe} onChange={(v) => set("austausch_getriebe", v)} />
                        </div>
                        <div className="flex items-center justify-between">
                            <FieldLabel>Tacho</FieldLabel>
                            <JaNein id="tacho" value={data.tacho} onChange={(v) => set("tacho", v)} />
                        </div>
                        <div>
                            <FieldLabel htmlFor="austausch_bemerkungen">Bemerkungen</FieldLabel>
                            <Textarea id="austausch_bemerkungen" value={data.austausch_bemerkungen} onChange={(v) => set("austausch_bemerkungen", v)} rows={2} />
                        </div>
                    </div>
                </Section>

                {/* Bereifung & Technikcheck */}
                <Section title="5 · Bereifung & Technikcheck">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                        <div>
                            <div className="tiny-label mb-2">Bereifung</div>
                            <CheckboxRow id="sommer_vorhanden" label="Sommerreifen" checked={data.sommer_vorhanden} onChange={(v) => set("sommer_vorhanden", v)} />
                            <div className="pl-4">
                                <CheckboxRow id="sommer_stahl" label="auf Stahlfelgen" checked={data.sommer_stahl} onChange={(v) => set("sommer_stahl", v)} />
                                <CheckboxRow id="sommer_alu" label="auf Alufelgen" checked={data.sommer_alu} onChange={(v) => set("sommer_alu", v)} />
                            </div>
                            <CheckboxRow id="winter_vorhanden" label="Winterreifen" checked={data.winter_vorhanden} onChange={(v) => set("winter_vorhanden", v)} />
                            <div className="pl-4">
                                <CheckboxRow id="winter_stahl" label="auf Stahlfelgen" checked={data.winter_stahl} onChange={(v) => set("winter_stahl", v)} />
                                <CheckboxRow id="winter_alu" label="auf Alufelgen" checked={data.winter_alu} onChange={(v) => set("winter_alu", v)} />
                            </div>
                            <div className="mt-3">
                                <FieldLabel htmlFor="bereifung_bemerkungen">Anmerkungen</FieldLabel>
                                <Textarea id="bereifung_bemerkungen" value={data.bereifung_bemerkungen} onChange={(v) => set("bereifung_bemerkungen", v)} rows={2} />
                            </div>
                        </div>

                        <div>
                            <div className="tiny-label mb-2">Technikcheck</div>
                            <div className="space-y-4">
                                <div>
                                    <FieldLabel htmlFor="sommer_vl">Profiltiefe Sommerreifen (mm)</FieldLabel>
                                    <TextInput id="sommer_vl" type="number" inputMode="decimal" step="0.1" value={data.sommer_vl} onChange={(v) => set("sommer_vl", v)} placeholder="3.5" />
                                </div>
                                <div>
                                    <FieldLabel htmlFor="winter_vl">Profiltiefe Winterreifen (mm)</FieldLabel>
                                    <TextInput id="winter_vl" type="number" inputMode="decimal" step="0.1" value={data.winter_vl} onChange={(v) => set("winter_vl", v)} placeholder="5.0" />
                                </div>
                                <div className="flex items-center justify-between">
                                    <FieldLabel>Motorölstand i.O.?</FieldLabel>
                                    <JaNein id="motoroel_ok" value={data.motoroel_ok} onChange={(v) => set("motoroel_ok", v)} />
                                </div>
                                <div className="flex items-center justify-between">
                                    <FieldLabel>Kühlmittelstand i.O.?</FieldLabel>
                                    <JaNein id="kuehlmittel_ok" value={data.kuehlmittel_ok} onChange={(v) => set("kuehlmittel_ok", v)} />
                                </div>
                                <div>
                                    <FieldLabel>Tankfüllung</FieldLabel>
                                    <div className="flex flex-wrap gap-2">
                                        {TANK_OPTIONS.map((opt) => (
                                            <button
                                                key={opt}
                                                type="button"
                                                onClick={() => set("tankfuellung", opt)}
                                                className={`h-10 px-4 rounded-md text-sm font-medium border transition-colors ${
                                                    data.tankfuellung === opt
                                                        ? "bg-blue-600 text-white border-blue-600"
                                                        : "bg-white text-zinc-700 border-zinc-300 hover:bg-zinc-50"
                                                }`}
                                                data-testid={`tank-${opt}`}
                                            >
                                                {opt}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </Section>

                {/* Zustand innen */}
                <Section title="6 · Zustandsprüfung innen">
                    <div className="text-xs text-zinc-500 mb-2">
                        <strong>B</strong> = Beschädigung · <strong>V</strong> = Verschmutzung · <strong>R</strong> = Riss
                    </div>
                    <div className="border border-zinc-200 rounded-md p-3 bg-zinc-50/40">
                        {INNEN_ROWS.map((row, idx) => (
                            <BVRRow key={row.base} {...row} data={data} set={set} idx={idx} />
                        ))}
                    </div>
                    <div className="mt-4">
                        <FieldLabel htmlFor="anzahl_sitze_van">Anzahl Sitze (bei Vans)</FieldLabel>
                        <TextInput id="anzahl_sitze_van" type="number" inputMode="numeric" value={data.anzahl_sitze_van} onChange={(v) => set("anzahl_sitze_van", v)} placeholder="7" className="max-w-[120px]" />
                    </div>
                </Section>

                {/* Dokumente */}
                <Section title="7 · Dokumente, Ausstattung & Anzeigen">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
                        <CheckboxRow id="fahrzeugschein_zb1" label="Fahrzeugschein / ZB1" checked={data.fahrzeugschein_zb1} onChange={(v) => set("fahrzeugschein_zb1", v)} />
                        <CheckboxRow id="serviceheft" label="Kundendienst- / Serviceheft" checked={data.serviceheft} onChange={(v) => set("serviceheft", v)} />
                        <CheckboxRow id="coc" label="CoC / EWG-Bescheinigung" checked={data.coc} onChange={(v) => set("coc", v)} />
                        <CheckboxRow id="bedienungsanleitung" label="Bedienungsanleitung" checked={data.bedienungsanleitung} onChange={(v) => set("bedienungsanleitung", v)} />
                        <CheckboxRow id="hu_au_bescheinigung" label="HU/AU-Bescheinigung" checked={data.hu_au_bescheinigung} onChange={(v) => set("hu_au_bescheinigung", v)} />
                        <CheckboxRow id="navi_dvd_cd" label="Navi / DVD / CD" checked={data.navi_dvd_cd} onChange={(v) => set("navi_dvd_cd", v)} />
                        <CheckboxRow id="radio" label="Radio" checked={data.radio} onChange={(v) => set("radio", v)} />
                        <CheckboxRow id="autotelefon_handy" label="Autotelefon / Handy" checked={data.autotelefon_handy} onChange={(v) => set("autotelefon_handy", v)} />
                        <CheckboxRow id="gepaeckraumabdeckung" label="Gepäckraumabdeckung" checked={data.gepaeckraumabdeckung} onChange={(v) => set("gepaeckraumabdeckung", v)} />
                        <CheckboxRow id="reserverad_kompressor" label="Reserverad / Kompressor" checked={data.reserverad_kompressor} onChange={(v) => set("reserverad_kompressor", v)} />
                        <CheckboxRow id="bordwerkzeug" label="Bordwerkzeug" checked={data.bordwerkzeug} onChange={(v) => set("bordwerkzeug", v)} />
                        <CheckboxRow id="anhaengerkupplung_schluessel" label="Anhängerkupplung / Schlüssel" checked={data.anhaengerkupplung_schluessel} onChange={(v) => set("anhaengerkupplung_schluessel", v)} />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-6">
                        <div>
                            <FieldLabel htmlFor="hu_au_gueltig_bis">HU/AU gültig bis</FieldLabel>
                            <TextInput id="hu_au_gueltig_bis" type="date" value={data.hu_au_gueltig_bis} onChange={(v) => set("hu_au_gueltig_bis", v)} />
                        </div>
                        <div>
                            <FieldLabel htmlFor="code_card_nr">Code-Card Nr.</FieldLabel>
                            <TextInput id="code_card_nr" value={data.code_card_nr} onChange={(v) => set("code_card_nr", v)} />
                        </div>
                        <div>
                            <FieldLabel htmlFor="anzahl_schluessel">Anzahl Schlüssel</FieldLabel>
                            <TextInput id="anzahl_schluessel" type="number" inputMode="numeric" value={data.anzahl_schluessel} onChange={(v) => set("anzahl_schluessel", v)} placeholder="2" />
                        </div>
                        <div>
                            <FieldLabel htmlFor="tankkarten_anzahl">Tankkarten – Anzahl</FieldLabel>
                            <TextInput id="tankkarten_anzahl" type="number" inputMode="numeric" value={data.tankkarten_anzahl} onChange={(v) => set("tankkarten_anzahl", v)} />
                        </div>
                        <div className="sm:col-span-2">
                            <FieldLabel htmlFor="tankkarten_marken">Tankkarten – Marken</FieldLabel>
                            <TextInput id="tankkarten_marken" value={data.tankkarten_marken} onChange={(v) => set("tankkarten_marken", v)} placeholder="Aral, Shell" />
                        </div>
                        <div>
                            <FieldLabel htmlFor="kundendienst_km">Letzter Kundendienst (km)</FieldLabel>
                            <TextInput id="kundendienst_km" type="number" inputMode="numeric" value={data.kundendienst_km} onChange={(v) => set("kundendienst_km", v)} placeholder="50000" />
                        </div>
                        <div>
                            <FieldLabel htmlFor="kundendienst_datum">Kundendienst Datum</FieldLabel>
                            <TextInput id="kundendienst_datum" type="date" value={data.kundendienst_datum} onChange={(v) => set("kundendienst_datum", v)} />
                        </div>
                    </div>

                    <div className="mt-4">
                        <CheckboxRow id="warnanzeigen_aktiv" label="Warnanzeigen aktiv" checked={data.warnanzeigen_aktiv} onChange={(v) => set("warnanzeigen_aktiv", v)} />
                        {data.warnanzeigen_aktiv && (
                            <div className="mt-2 pl-3">
                                <FieldLabel htmlFor="warnanzeigen_welche">Welche?</FieldLabel>
                                <TextInput id="warnanzeigen_welche" value={data.warnanzeigen_welche} onChange={(v) => set("warnanzeigen_welche", v)} placeholder="z.B. Motorkontrolle" />
                            </div>
                        )}
                    </div>
                </Section>

                {/* Photos */}
                <Section title={`8 · Fotodokumentation (${photos.length}/${MAX_PHOTOS})`}>
                    <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                        {photos.map((fname, idx) => (
                            <div key={fname} className="relative aspect-square rounded-md overflow-hidden bg-zinc-100 border border-zinc-200 group" data-testid={`photo-${idx}`}>
                                <img
                                    src={serverId ? photoUrl(serverId, fname) : ""}
                                    alt={`Foto ${idx + 1}`}
                                    className="w-full h-full object-cover"
                                />
                                <button
                                    type="button"
                                    onClick={(e) => {
                                        e.preventDefault();
                                        e.stopPropagation();
                                        handlePhotoDelete(fname);
                                    }}
                                    className="absolute top-1 right-1 z-10 w-8 h-8 rounded-full bg-red-600 text-white flex items-center justify-center shadow-md"
                                    data-testid={`btn-delete-photo-${idx}`}
                                    aria-label="Foto löschen"
                                >
                                    <Trash2 className="w-4 h-4" />
                                </button>
                            </div>
                        ))}
                        {photos.length < MAX_PHOTOS && (
                            <label className="aspect-square rounded-md border-2 border-dashed border-zinc-300 bg-zinc-50 hover:bg-zinc-100 active:bg-zinc-200 flex flex-col items-center justify-center gap-1 cursor-pointer text-zinc-500 transition-colors" data-testid="btn-add-photo">
                                {uploading ? (
                                    <Loader2 className="w-5 h-5 animate-spin" />
                                ) : (
                                    <>
                                        <Camera className="w-6 h-6" />
                                        <span className="text-[10px] uppercase tracking-wider font-semibold">Foto</span>
                                    </>
                                )}
                                <input
                                    type="file"
                                    accept="image/*"
                                    capture="environment"
                                    multiple
                                    onChange={handlePhotoUpload}
                                    className="sr-only"
                                    disabled={uploading}
                                />
                            </label>
                        )}
                    </div>
                    {photos.length === 0 && (
                        <p className="text-xs text-zinc-500 mt-3 italic">
                            Noch keine Fotos. Tippen Sie auf "Foto" um die Kamera zu öffnen oder Bilder auszuwählen.
                        </p>
                    )}
                </Section>

                {/* Übergabe & Unterschriften */}
                <Section title="9 · Übergabe & Unterschriften">
                    <p className="text-xs text-zinc-500 leading-relaxed bg-zinc-50 border border-zinc-200 rounded-md p-3 mb-4">
                        Der Zustand des Fahrzeuges wurde bei der Übergabe gemeinsam festgestellt und entspricht den vorstehenden Angaben.
                        Nachträgliche Reklamationen werden nicht anerkannt.
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div>
                            <FieldLabel htmlFor="uebernahmeort">Übernahmeort</FieldLabel>
                            <TextInput id="uebernahmeort" value={data.uebernahmeort} onChange={(v) => set("uebernahmeort", v)} placeholder="München" />
                        </div>
                        <div>
                            <FieldLabel htmlFor="datum">Datum</FieldLabel>
                            <TextInput id="datum" type="date" value={data.datum} onChange={(v) => set("datum", v)} />
                        </div>
                        <div>
                            <FieldLabel htmlFor="uhrzeit">Uhrzeit</FieldLabel>
                            <TextInput id="uhrzeit" type="time" value={data.uhrzeit} onChange={(v) => set("uhrzeit", v)} />
                        </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
                        <div>
                            <FieldLabel htmlFor="name_abholer">Abholer / Leasing-Geber</FieldLabel>
                            <TextInput id="name_abholer" value={data.name_abholer} onChange={(v) => set("name_abholer", v)} placeholder="Name in Druckschrift" />
                        </div>
                        <div>
                            <FieldLabel htmlFor="name_bevollmaechtigter">Bevollmächtigter / Leasing-Nehmer</FieldLabel>
                            <TextInput id="name_bevollmaechtigter" value={data.name_bevollmaechtigter} onChange={(v) => set("name_bevollmaechtigter", v)} placeholder="Name in Druckschrift" />
                        </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mt-6">
                        <SignaturePad
                            id="sig-abholer"
                            label="Unterschrift Abholer"
                            value={data.unterschrift_abholer}
                            onChange={(v) => set("unterschrift_abholer", v)}
                        />
                        <SignaturePad
                            id="sig-bevollmaechtigter"
                            label="Unterschrift Bevollmächtigter"
                            value={data.unterschrift_bevollmaechtigter}
                            onChange={(v) => set("unterschrift_bevollmaechtigter", v)}
                        />
                    </div>
                </Section>

                {/* Delete button (only for existing) */}
                {serverId && (
                    <div className="pt-4">
                        <button
                            type="button"
                            onClick={handleDelete}
                            className="w-full h-12 rounded-md border border-red-200 text-red-600 hover:bg-red-50 font-medium flex items-center justify-center gap-2"
                            data-testid="btn-delete-protocol"
                        >
                            <Trash2 className="w-4 h-4" />
                            Protokoll löschen
                        </button>
                    </div>
                )}
            </div>

            {/* Sticky save bar */}
            <div className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-xl border-t border-zinc-200 px-4 py-3" style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 0.75rem)' }}>
                <div className="max-w-2xl mx-auto flex gap-2">
                    {serverId && (
                        <button
                            type="button"
                            onClick={handlePdf}
                            className="h-12 px-4 rounded-md border border-zinc-300 text-zinc-700 hover:bg-zinc-50 font-medium flex items-center gap-2"
                            data-testid="btn-pdf-bottom"
                        >
                            <Download className="w-4 h-4" />
                            PDF
                        </button>
                    )}
                    <button
                        type="button"
                        onClick={handleSave}
                        disabled={saving}
                        className="flex-1 h-12 rounded-md bg-blue-600 hover:bg-blue-700 active:scale-[0.98] disabled:opacity-60 text-white font-semibold flex items-center justify-center gap-2 transition-transform"
                        data-testid="btn-save-protocol"
                    >
                        {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
                        {serverId ? "Aktualisieren" : "Speichern"}
                    </button>
                </div>
            </div>
        </div>
    );
}
