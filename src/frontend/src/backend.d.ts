import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export interface Protocol {
    coc: boolean;
    bedienungsanleitung: boolean;
    hu_au_gueltig_bis: string;
    tacho: boolean;
    tankfuellung: string;
    austausch_motor: boolean;
    hersteller_typ: string;
    warnanzeigen_aktiv: boolean;
    anhaengerkupplung_schluessel: boolean;
    serviceheft: boolean;
    kundendienst_km: string;
    sommer_res: string;
    autotelefon_handy: boolean;
    winter_hl: string;
    winter_hr: string;
    winter_vl: string;
    winter_vr: string;
    tacho_uebernahme: string;
    winter_felgen: string;
    parkhaus: boolean;
    verschmutzung: boolean;
    ruecksitze_b: boolean;
    ruecksitze_r: boolean;
    ruecksitze_v: boolean;
    sommer_hl: string;
    sommer_hr: string;
    sommer_vl: string;
    sommer_vr: string;
    fahrzeug_ident_nr: string;
    technische_maengel_bekannt: boolean;
    dunkelheit: boolean;
    anzahl_sitze_van: string;
    unfall: boolean;
    unfall_vorschaeden_bekannt: boolean;
    tankkarten_anzahl: string;
    dachhimmel_b: boolean;
    dachhimmel_r: boolean;
    dachhimmel_v: boolean;
    kundendienst_datum: string;
    technik: boolean;
    name_abholer: string;
    navi_dvd_cd: boolean;
    uhrzeit: string;
    fahrzeugschein_zb1: boolean;
    bordwerkzeug: boolean;
    kuehlmittel_ok: boolean;
    name_bevollmaechtigter: string;
    vordersitze_b: boolean;
    vordersitze_r: boolean;
    vordersitze_v: boolean;
    code_card_nr: string;
    nutzer: string;
    tankkarten_marken: string;
    hu_au_bescheinigung: boolean;
    unterschrift_bevollmaechtigter: string;
    vertragsnummer: string;
    leasingnehmer: string;
    regen_naesse: boolean;
    datum: string;
    anzahl_schluessel: string;
    kofferraum_b: boolean;
    kofferraum_r: boolean;
    kofferraum_v: boolean;
    schnee_eis: boolean;
    kennzeichen: string;
    plz_ort: string;
    armaturentafel_b: boolean;
    armaturentafel_r: boolean;
    armaturentafel_v: boolean;
    unterschrift_abholer: string;
    uebernahmeort: string;
    radio: boolean;
    gepaeckraumabdeckung: boolean;
    innenverkleidung_b: boolean;
    innenverkleidung_r: boolean;
    innenverkleidung_v: boolean;
    austausch_getriebe: boolean;
    sommer_felgen: string;
    motoroel_ok: boolean;
    warnanzeigen_welche: string;
    reserverad_kompressor: boolean;
}
export interface ProtocolSummary {
    id: bigint;
    created_at: bigint;
    leasingnehmer: string;
    datum: string;
    kennzeichen: string;
}
export interface UserProfile {
    name: string;
}
export interface ProtocolWithId {
    id: bigint;
    protocol: Protocol;
    created_at: bigint;
}
export enum UserRole {
    admin = "admin",
    user = "user",
    guest = "guest"
}
export interface backendInterface {
    assignCallerUserRole(user: Principal, role: UserRole): Promise<void>;
    createProtocol(protocol: Protocol): Promise<bigint>;
    deleteProtocol(id: bigint): Promise<boolean>;
    getCallerUserProfile(): Promise<UserProfile | null>;
    getCallerUserRole(): Promise<UserRole>;
    getProtocol(id: bigint): Promise<ProtocolWithId | null>;
    getUserProfile(user: Principal): Promise<UserProfile | null>;
    isCallerAdmin(): Promise<boolean>;
    listProtocols(): Promise<Array<ProtocolSummary>>;
    saveCallerUserProfile(profile: UserProfile): Promise<void>;
    updateProtocol(id: bigint, protocol: Protocol): Promise<boolean>;
}
