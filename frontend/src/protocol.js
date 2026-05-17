// Default protocol structure — mirrors backend Protocol model
export const defaultProtocol = {
    vertragsnummer: "",
    leasingnehmer: "",
    plz_ort: "",
    nutzer: "",
    tacho_uebernahme: "",
    kennzeichen: "",
    hersteller_typ: "",
    fahrzeug_ident_nr: "",

    verschmutzung: false,
    regen_naesse: false,
    dunkelheit: false,
    parkhaus: false,
    schnee_eis: false,

    unfall_vorschaeden_bekannt: false,
    technische_maengel_bekannt: false,
    unfall_bemerkungen: "",

    austausch_motor: false,
    austausch_getriebe: false,
    tacho: false,
    austausch_bemerkungen: "",

    sommer_vorhanden: false,
    sommer_stahl: false,
    sommer_alu: false,
    winter_vorhanden: false,
    winter_stahl: false,
    winter_alu: false,
    bereifung_bemerkungen: "",

    sommer_vl: "", sommer_hl: "", sommer_hr: "", sommer_vr: "", sommer_res: "", sommer_felgen: "",
    winter_vl: "", winter_hl: "", winter_hr: "", winter_vr: "", winter_felgen: "",

    motoroel_ok: false,
    kuehlmittel_ok: false,
    tankfuellung: "",

    vordersitze_b: false, vordersitze_v: false, vordersitze_r: false,
    ruecksitze_b: false, ruecksitze_v: false, ruecksitze_r: false,
    dachhimmel_b: false, dachhimmel_v: false, dachhimmel_r: false,
    innenverkleidung_b: false, innenverkleidung_v: false, innenverkleidung_r: false,
    kofferraum_b: false, kofferraum_v: false, kofferraum_r: false,
    armaturentafel_b: false, armaturentafel_v: false, armaturentafel_r: false,
    anzahl_sitze_van: "",

    fahrzeugschein_zb1: false,
    serviceheft: false,
    coc: false,
    bedienungsanleitung: false,
    hu_au_bescheinigung: false,
    hu_au_gueltig_bis: "",
    navi_dvd_cd: false,
    radio: false,
    autotelefon_handy: false,
    code_card_nr: "",
    anzahl_schluessel: "",
    gepaeckraumabdeckung: false,
    reserverad_kompressor: false,
    bordwerkzeug: false,
    anhaengerkupplung_schluessel: false,
    tankkarten_anzahl: "",
    tankkarten_marken: "",

    warnanzeigen_aktiv: false,
    warnanzeigen_welche: "",
    kundendienst_km: "",
    kundendienst_datum: "",

    damage_markers: [],
    photos: [],

    uebernahmeort: "",
    name_abholer: "",
    name_bevollmaechtigter: "",
    datum: "",
    uhrzeit: "",
    unterschrift_abholer: "",
    unterschrift_bevollmaechtigter: "",

    ersteller: "",
};

export const INNEN_ROWS = [
    { label: "Vordersitze", base: "vordersitze" },
    { label: "Rücksitze", base: "ruecksitze" },
    { label: "Innenverkleidung", base: "innenverkleidung" },
    { label: "Dachhimmel", base: "dachhimmel" },
    { label: "Kofferraum / Ladefläche", base: "kofferraum" },
    { label: "Armaturentafel / Mittelkonsole", base: "armaturentafel" },
];

export const TANK_OPTIONS = ["leer", "1/4", "1/2", "3/4", "voll"];
