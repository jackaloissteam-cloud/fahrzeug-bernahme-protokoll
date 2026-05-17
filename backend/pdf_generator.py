"""
PDF generator for the vehicle handover protocol.
Uses reportlab for layout. Embeds photos + signatures.
"""
import io
import base64
from pathlib import Path
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import mm
from reportlab.lib import colors
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, Image as RLImage,
    PageBreak, KeepTogether,
)
from reportlab.lib.enums import TA_LEFT, TA_RIGHT, TA_CENTER


def _ja_nein(v: bool) -> str:
    return "ja" if v else "nein"


def _yesno_box(v: bool) -> str:
    return "☑" if v else "☐"


def _decode_signature(data_url: str):
    """Decode a base64 PNG data URL into a BytesIO."""
    if not data_url or not data_url.startswith("data:image"):
        return None
    try:
        b64 = data_url.split(",", 1)[1]
        raw = base64.b64decode(b64)
        return io.BytesIO(raw)
    except Exception:
        return None


def build_protocol_pdf(p: dict, photo_dir: Path) -> bytes:
    buf = io.BytesIO()
    doc = SimpleDocTemplate(
        buf, pagesize=A4,
        leftMargin=14 * mm, rightMargin=14 * mm,
        topMargin=12 * mm, bottomMargin=14 * mm,
        title=f"Rücknahme-Protokoll {p.get('kennzeichen','')}",
    )

    styles = getSampleStyleSheet()
    section = ParagraphStyle("section", parent=styles["Heading2"], fontSize=10,
                             textColor=colors.white, backColor=colors.HexColor("#0F172A"),
                             leading=14, leftIndent=4, spaceBefore=8, spaceAfter=4,
                             borderPadding=(3, 4, 3, 4))
    normal = ParagraphStyle("body", parent=styles["Normal"], fontSize=9, leading=12)
    label = ParagraphStyle("label", parent=styles["Normal"], fontSize=7,
                           textColor=colors.HexColor("#64748B"))
    val = ParagraphStyle("val", parent=styles["Normal"], fontSize=10,
                         textColor=colors.HexColor("#0F172A"))

    elements = []

    # ── Header ──
    header_tbl = Table(
        [[
            Paragraph("<b>DEUTSCHE LEASING AG</b><br/><font size=14 color='#0F172A'><b>Rücknahme-Protokoll</b></font><br/><font size=7 color='#64748B'>Fahrzeugrückgabe · Zustandsdokumentation</font>", normal),
            Paragraph(f"<para align='right'><font color='white' backColor='#0055FF'>&nbsp;<b>DL</b>&nbsp;</font><br/><font size=7 color='#94A3B8'>Erstellt: {p.get('created_at','')[:10]}</font></para>", normal),
        ]],
        colWidths=[120 * mm, 60 * mm],
    )
    header_tbl.setStyle(TableStyle([
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LINEBELOW", (0, 0), (-1, -1), 1.5, colors.HexColor("#0F172A")),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
    ]))
    elements.append(header_tbl)
    elements.append(Spacer(1, 4))

    # ── Vertrags- / Fahrzeugdaten ──
    def kv(lbl, value):
        return [Paragraph(lbl, label), Paragraph(value or "—", val)]

    data_tbl = Table([
        [Paragraph("Vertrags-Nr.", label), Paragraph(p.get("vertragsnummer") or "—", val),
         Paragraph("Tachostand Übernahme", label), Paragraph((p.get("tacho_uebernahme") or "—") + (" km" if p.get("tacho_uebernahme") else ""), val)],
        [Paragraph("Leasing-Nehmer", label), Paragraph(p.get("leasingnehmer") or "—", val),
         Paragraph("Kennzeichen", label), Paragraph(p.get("kennzeichen") or "—", val)],
        [Paragraph("PLZ, Ort", label), Paragraph(p.get("plz_ort") or "—", val),
         Paragraph("Hersteller, Typ", label), Paragraph(p.get("hersteller_typ") or "—", val)],
        [Paragraph("Nutzer", label), Paragraph(p.get("nutzer") or "—", val),
         Paragraph("Fzg.-Ident-Nr.", label), Paragraph(p.get("fahrzeug_ident_nr") or "—", val)],
    ], colWidths=[35 * mm, 55 * mm, 35 * mm, 55 * mm])
    data_tbl.setStyle(TableStyle([
        ("BOX", (0, 0), (-1, -1), 0.5, colors.HexColor("#E2E8F0")),
        ("INNERGRID", (0, 0), (-1, -1), 0.3, colors.HexColor("#F1F5F9")),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (-1, -1), 4),
        ("RIGHTPADDING", (0, 0), (-1, -1), 4),
        ("TOPPADDING", (0, 0), (-1, -1), 3),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 3),
    ]))
    elements.append(data_tbl)

    # ── Zustandsprüfung außen ──
    elements.append(Paragraph("Zustandsprüfung außen — Erschwerte Übernahmebedingungen", section))
    aussen_items = [
        ("Verschmutzung", p.get("verschmutzung", False)),
        ("Regen/Nässe", p.get("regen_naesse", False)),
        ("Dunkelheit", p.get("dunkelheit", False)),
        ("Parkhaus", p.get("parkhaus", False)),
        ("Schnee/Eis", p.get("schnee_eis", False)),
    ]
    elements.append(Paragraph(
        " &nbsp;&nbsp; ".join([f"{_yesno_box(v)} {n}" for n, v in aussen_items]),
        normal,
    ))

    # ── Unfall + Technik ──
    elements.append(Paragraph("Unfall &amp; Technik", section))
    elements.append(Paragraph(
        f"<b>Unfall-Vorschäden bekannt:</b> {_ja_nein(p.get('unfall_vorschaeden_bekannt', False))} &nbsp;&nbsp; "
        f"<b>Technische Mängel bekannt:</b> {_ja_nein(p.get('technische_maengel_bekannt', False))}",
        normal,
    ))
    if p.get("unfall_bemerkungen"):
        elements.append(Paragraph(f"<i>Bemerkungen:</i> {p['unfall_bemerkungen']}", normal))

    # ── Austausch ──
    elements.append(Paragraph("Austausch", section))
    elements.append(Paragraph(
        f"<b>Motor:</b> {_ja_nein(p.get('austausch_motor', False))} &nbsp;&nbsp; "
        f"<b>Getriebe:</b> {_ja_nein(p.get('austausch_getriebe', False))} &nbsp;&nbsp; "
        f"<b>Tacho:</b> {_ja_nein(p.get('tacho', False))}",
        normal,
    ))
    if p.get("austausch_bemerkungen"):
        elements.append(Paragraph(f"<i>Bemerkungen:</i> {p['austausch_bemerkungen']}", normal))

    # ── Bereifung & Technikcheck ──
    elements.append(Paragraph("Bereifung &amp; Technikcheck", section))
    bereifung_str = (
        f"{_yesno_box(p.get('sommer_vorhanden', False))} Sommerreifen "
        f"({_yesno_box(p.get('sommer_stahl', False))} Stahl, {_yesno_box(p.get('sommer_alu', False))} Alu) &nbsp;&nbsp; "
        f"{_yesno_box(p.get('winter_vorhanden', False))} Winterreifen "
        f"({_yesno_box(p.get('winter_stahl', False))} Stahl, {_yesno_box(p.get('winter_alu', False))} Alu)"
    )
    elements.append(Paragraph(bereifung_str, normal))
    tech_tbl = Table([
        [Paragraph("Profiltiefe Sommer (mm)", label), Paragraph(p.get("sommer_vl") or "—", val),
         Paragraph("Profiltiefe Winter (mm)", label), Paragraph(p.get("winter_vl") or "—", val)],
        [Paragraph("Motoröl i.O.", label), Paragraph(_ja_nein(p.get("motoroel_ok", False)), val),
         Paragraph("Kühlmittel i.O.", label), Paragraph(_ja_nein(p.get("kuehlmittel_ok", False)), val)],
        [Paragraph("Tankfüllung", label), Paragraph(p.get("tankfuellung") or "—", val),
         Paragraph("Anz. Sitze (Vans)", label), Paragraph(p.get("anzahl_sitze_van") or "—", val)],
    ], colWidths=[40 * mm, 50 * mm, 40 * mm, 50 * mm])
    tech_tbl.setStyle(TableStyle([
        ("BOX", (0, 0), (-1, -1), 0.5, colors.HexColor("#E2E8F0")),
        ("INNERGRID", (0, 0), (-1, -1), 0.3, colors.HexColor("#F1F5F9")),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (-1, -1), 4),
        ("TOPPADDING", (0, 0), (-1, -1), 3),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 3),
    ]))
    elements.append(tech_tbl)
    if p.get("bereifung_bemerkungen"):
        elements.append(Paragraph(f"<i>Bemerkungen:</i> {p['bereifung_bemerkungen']}", normal))

    # ── Zustandsprüfung innen ──
    elements.append(Paragraph("Zustandsprüfung innen (B=Beschädigung, V=Verschmutzung, R=Riss)", section))
    innen_rows = [
        ("Vordersitze", "vordersitze"),
        ("Rücksitze", "ruecksitze"),
        ("Innenverkleidung", "innenverkleidung"),
        ("Dachhimmel", "dachhimmel"),
        ("Kofferraum / Ladefläche", "kofferraum"),
        ("Armaturentafel / Mittelkonsole", "armaturentafel"),
    ]
    innen_data = [["Bereich", "B", "V", "R"]]
    for lbl, base in innen_rows:
        innen_data.append([
            lbl,
            _yesno_box(p.get(f"{base}_b", False)),
            _yesno_box(p.get(f"{base}_v", False)),
            _yesno_box(p.get(f"{base}_r", False)),
        ])
    innen_tbl = Table(innen_data, colWidths=[100 * mm, 26 * mm, 26 * mm, 26 * mm])
    innen_tbl.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#F1F5F9")),
        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
        ("FONTSIZE", (0, 0), (-1, -1), 9),
        ("ALIGN", (1, 0), (-1, -1), "CENTER"),
        ("BOX", (0, 0), (-1, -1), 0.5, colors.HexColor("#E2E8F0")),
        ("INNERGRID", (0, 0), (-1, -1), 0.3, colors.HexColor("#F1F5F9")),
        ("TOPPADDING", (0, 0), (-1, -1), 4),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
    ]))
    elements.append(innen_tbl)

    # ── Dokumente & Ausstattung ──
    elements.append(Paragraph("Dokumente, Ausstattung &amp; Anzeigen", section))
    docs_items = [
        ("Fahrzeugschein / ZB1", p.get("fahrzeugschein_zb1", False)),
        ("Kundendienst- / Serviceheft", p.get("serviceheft", False)),
        ("CoC / EWG-Bescheinigung", p.get("coc", False)),
        ("Bedienungsanleitung", p.get("bedienungsanleitung", False)),
        ("HU/AU-Bescheinigung", p.get("hu_au_bescheinigung", False)),
        ("Navi / DVD / CD", p.get("navi_dvd_cd", False)),
        ("Radio", p.get("radio", False)),
        ("Autotelefon / Handy", p.get("autotelefon_handy", False)),
        ("Gepäckraumabdeckung", p.get("gepaeckraumabdeckung", False)),
        ("Reserverad / Kompressor", p.get("reserverad_kompressor", False)),
        ("Bordwerkzeug", p.get("bordwerkzeug", False)),
        ("Anhängerkupplung / Schlüssel", p.get("anhaengerkupplung_schluessel", False)),
    ]
    rows = []
    for i in range(0, len(docs_items), 2):
        left = docs_items[i]
        right = docs_items[i + 1] if i + 1 < len(docs_items) else ("", False)
        rows.append([
            Paragraph(f"{_yesno_box(left[1])} {left[0]}", normal),
            Paragraph(f"{_yesno_box(right[1])} {right[0]}" if right[0] else "", normal),
        ])
    docs_tbl = Table(rows, colWidths=[90 * mm, 90 * mm])
    docs_tbl.setStyle(TableStyle([
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (-1, -1), 2),
        ("RIGHTPADDING", (0, 0), (-1, -1), 2),
        ("TOPPADDING", (0, 0), (-1, -1), 1),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 1),
    ]))
    elements.append(docs_tbl)

    # Detail line
    detail_tbl = Table([
        [Paragraph("HU/AU gültig bis", label), Paragraph(p.get("hu_au_gueltig_bis") or "—", val),
         Paragraph("Code-Card Nr.", label), Paragraph(p.get("code_card_nr") or "—", val)],
        [Paragraph("Anzahl Schlüssel", label), Paragraph(p.get("anzahl_schluessel") or "—", val),
         Paragraph("Tankkarten (Anz./Marken)", label),
         Paragraph(f"{p.get('tankkarten_anzahl','—')} / {p.get('tankkarten_marken','—')}", val)],
        [Paragraph("Letzter Kundendienst (km)", label), Paragraph(p.get("kundendienst_km") or "—", val),
         Paragraph("Kundendienst Datum", label), Paragraph(p.get("kundendienst_datum") or "—", val)],
        [Paragraph("Warnanzeigen aktiv", label),
         Paragraph(_ja_nein(p.get("warnanzeigen_aktiv", False)), val),
         Paragraph("Welche", label),
         Paragraph(p.get("warnanzeigen_welche") or "—", val)],
    ], colWidths=[40 * mm, 50 * mm, 40 * mm, 50 * mm])
    detail_tbl.setStyle(TableStyle([
        ("BOX", (0, 0), (-1, -1), 0.5, colors.HexColor("#E2E8F0")),
        ("INNERGRID", (0, 0), (-1, -1), 0.3, colors.HexColor("#F1F5F9")),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("TOPPADDING", (0, 0), (-1, -1), 3),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 3),
        ("LEFTPADDING", (0, 0), (-1, -1), 4),
    ]))
    elements.append(detail_tbl)

    # ── Übergabe & Unterschriften ──
    elements.append(Paragraph("Übergabe &amp; Unterschriften", section))
    elements.append(Paragraph(
        "Der Zustand des Fahrzeuges wurde bei der Übergabe gemeinsam festgestellt und entspricht "
        "den vorstehenden Angaben. Nachträgliche Reklamationen werden nicht anerkannt. "
        "Mit der Unterschrift bestätigen beide Parteien die Richtigkeit der Angaben.",
        ParagraphStyle("legal", parent=normal, fontSize=7,
                       textColor=colors.HexColor("#64748B"),
                       backColor=colors.HexColor("#F8FAFC"),
                       borderPadding=4, leading=10),
    ))
    elements.append(Spacer(1, 3))
    place_tbl = Table([[
        Paragraph(f"<b>Ort:</b> {p.get('uebernahmeort') or '—'}", val),
        Paragraph(f"<b>Datum:</b> {p.get('datum') or '—'}", val),
        Paragraph(f"<b>Uhrzeit:</b> {p.get('uhrzeit') or '—'}", val),
    ]], colWidths=[60 * mm, 60 * mm, 60 * mm])
    place_tbl.setStyle(TableStyle([("VALIGN", (0, 0), (-1, -1), "TOP")]))
    elements.append(place_tbl)

    # Signature blocks
    sig_a = _decode_signature(p.get("unterschrift_abholer", ""))
    sig_b = _decode_signature(p.get("unterschrift_bevollmaechtigter", ""))

    def sig_cell(name_label: str, name: str, sig_io):
        if sig_io:
            try:
                img = RLImage(sig_io, width=80 * mm, height=22 * mm, kind="proportional")
            except Exception:
                img = Paragraph("<i>Unterschrift vorhanden</i>", normal)
        else:
            img = Paragraph("<font color='#94A3B8'>— keine Unterschrift —</font>", normal)
        return [
            Paragraph(f"<b>{name_label}</b>", label),
            Paragraph(name or "—", val),
            img,
        ]

    sig_tbl = Table([
        [
            sig_cell("Abholer / Leasing-Geber", p.get("name_abholer", ""), sig_a),
            sig_cell("Bevollmächtigter / Leasing-Nehmer", p.get("name_bevollmaechtigter", ""), sig_b),
        ]
    ], colWidths=[90 * mm, 90 * mm])
    # Build sub-tables for each signature column for vertical layout
    def sig_subtable(cell):
        t = Table([[cell[0]], [cell[1]], [cell[2]]], colWidths=[88 * mm])
        t.setStyle(TableStyle([
            ("BOX", (0, 2), (-1, 2), 0.5, colors.HexColor("#CBD5E1")),
            ("VALIGN", (0, 0), (-1, -1), "TOP"),
            ("BOTTOMPADDING", (0, 0), (-1, 1), 2),
            ("TOPPADDING", (0, 2), (-1, 2), 4),
            ("BOTTOMPADDING", (0, 2), (-1, 2), 4),
        ]))
        return t

    sig_tbl = Table([[
        sig_subtable(sig_cell("Abholer / Leasing-Geber", p.get("name_abholer", ""), sig_a)),
        sig_subtable(sig_cell("Bevollmächtigter / Leasing-Nehmer", p.get("name_bevollmaechtigter", ""), sig_b)),
    ]], colWidths=[90 * mm, 90 * mm])
    sig_tbl.setStyle(TableStyle([("VALIGN", (0, 0), (-1, -1), "TOP")]))
    elements.append(Spacer(1, 4))
    elements.append(sig_tbl)

    if p.get("ersteller"):
        elements.append(Spacer(1, 4))
        elements.append(Paragraph(
            f"<font size=7 color='#94A3B8'>Erstellt von: <b>{p.get('ersteller')}</b></font>", normal))

    # ── Photos ──
    photos = p.get("photos", []) or []
    if photos:
        elements.append(PageBreak())
        elements.append(Paragraph(f"Fotodokumentation ({len(photos)})", section))
        row = []
        rows_imgs = []
        for fname in photos:
            fpath = photo_dir / fname
            if not fpath.exists():
                continue
            try:
                img = RLImage(str(fpath), width=85 * mm, height=64 * mm, kind="proportional")
                row.append(img)
            except Exception:
                continue
            if len(row) == 2:
                rows_imgs.append(row)
                row = []
        if row:
            row.append(Paragraph("", normal))
            rows_imgs.append(row)
        if rows_imgs:
            ptbl = Table(rows_imgs, colWidths=[90 * mm, 90 * mm])
            ptbl.setStyle(TableStyle([
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("LEFTPADDING", (0, 0), (-1, -1), 2),
                ("RIGHTPADDING", (0, 0), (-1, -1), 2),
                ("TOPPADDING", (0, 0), (-1, -1), 4),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
            ]))
            elements.append(ptbl)

    doc.build(elements)
    return buf.getvalue()
