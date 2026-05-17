"""
Fahrzeug-Übernahme-Protokoll API
FastAPI + MongoDB + PDF/Image support
"""
from fastapi import FastAPI, APIRouter, UploadFile, File, HTTPException
from fastapi.responses import StreamingResponse, FileResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import io
import uuid
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional
from datetime import datetime, timezone
from PIL import Image

from pdf_generator import build_protocol_pdf

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# Image storage
UPLOAD_DIR = ROOT_DIR / 'uploads'
UPLOAD_DIR.mkdir(exist_ok=True)

# MongoDB
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI(title="Fahrzeug-Übernahme-Protokoll API")
api_router = APIRouter(prefix="/api")


# ─── Models ──────────────────────────────────────────────────────────────────

class Protocol(BaseModel):
    """Full vehicle handover protocol with all fields."""
    model_config = ConfigDict(extra="ignore")

    # Header / Vertragsdaten
    vertragsnummer: str = ""
    leasingnehmer: str = ""
    plz_ort: str = ""
    nutzer: str = ""
    tacho_uebernahme: str = ""
    kennzeichen: str = ""
    hersteller_typ: str = ""
    fahrzeug_ident_nr: str = ""

    # Zustandsprüfung außen
    verschmutzung: bool = False
    regen_naesse: bool = False
    dunkelheit: bool = False
    parkhaus: bool = False
    schnee_eis: bool = False

    # Unfall + Technik
    unfall_vorschaeden_bekannt: bool = False
    technische_maengel_bekannt: bool = False
    unfall_bemerkungen: str = ""

    # Austausch
    austausch_motor: bool = False
    austausch_getriebe: bool = False
    tacho: bool = False
    austausch_bemerkungen: str = ""

    # Bereifung
    sommer_vorhanden: bool = False
    sommer_stahl: bool = False
    sommer_alu: bool = False
    winter_vorhanden: bool = False
    winter_stahl: bool = False
    winter_alu: bool = False
    bereifung_bemerkungen: str = ""

    # Profiltiefe / Tires
    sommer_vl: str = ""
    sommer_hl: str = ""
    sommer_hr: str = ""
    sommer_vr: str = ""
    sommer_res: str = ""
    sommer_felgen: str = ""
    winter_vl: str = ""
    winter_hl: str = ""
    winter_hr: str = ""
    winter_vr: str = ""
    winter_felgen: str = ""

    # Technikcheck
    motoroel_ok: bool = False
    kuehlmittel_ok: bool = False
    tankfuellung: str = ""

    # Innenraum (Bereich x B/V/R)
    vordersitze_b: bool = False
    vordersitze_v: bool = False
    vordersitze_r: bool = False
    ruecksitze_b: bool = False
    ruecksitze_v: bool = False
    ruecksitze_r: bool = False
    dachhimmel_b: bool = False
    dachhimmel_v: bool = False
    dachhimmel_r: bool = False
    innenverkleidung_b: bool = False
    innenverkleidung_v: bool = False
    innenverkleidung_r: bool = False
    kofferraum_b: bool = False
    kofferraum_v: bool = False
    kofferraum_r: bool = False
    armaturentafel_b: bool = False
    armaturentafel_v: bool = False
    armaturentafel_r: bool = False
    anzahl_sitze_van: str = ""

    # Dokumente & Ausstattung
    fahrzeugschein_zb1: bool = False
    serviceheft: bool = False
    coc: bool = False
    bedienungsanleitung: bool = False
    hu_au_bescheinigung: bool = False
    hu_au_gueltig_bis: str = ""
    navi_dvd_cd: bool = False
    radio: bool = False
    autotelefon_handy: bool = False
    code_card_nr: str = ""
    anzahl_schluessel: str = ""
    gepaeckraumabdeckung: bool = False
    reserverad_kompressor: bool = False
    bordwerkzeug: bool = False
    anhaengerkupplung_schluessel: bool = False
    tankkarten_anzahl: str = ""
    tankkarten_marken: str = ""

    # Warnanzeigen / Kundendienst
    warnanzeigen_aktiv: bool = False
    warnanzeigen_welche: str = ""
    kundendienst_km: str = ""
    kundendienst_datum: str = ""

    # Damage markers (SVG positions)
    damage_markers: List[dict] = []

    # Photos (list of filenames stored on disk)
    photos: List[str] = []

    # Übergabe
    uebernahmeort: str = ""
    name_abholer: str = ""
    name_bevollmaechtigter: str = ""
    datum: str = ""
    uhrzeit: str = ""
    unterschrift_abholer: str = ""  # base64 dataURL
    unterschrift_bevollmaechtigter: str = ""

    # Meta
    ersteller: str = ""  # Name of the colleague who created/edited


class ProtocolWithId(Protocol):
    id: str
    created_at: str
    updated_at: str


class ProtocolSummary(BaseModel):
    id: str
    kennzeichen: str
    leasingnehmer: str
    hersteller_typ: str
    datum: str
    ersteller: str
    photo_count: int
    created_at: str
    updated_at: str


# ─── Helpers ─────────────────────────────────────────────────────────────────

def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def doc_to_protocol(doc: dict) -> ProtocolWithId:
    doc.pop("_id", None)
    return ProtocolWithId(**doc)


# ─── Routes ──────────────────────────────────────────────────────────────────

@api_router.get("/")
async def root():
    return {"app": "Fahrzeug-Übernahme-Protokoll", "version": "1.0.0"}


@api_router.get("/protocols", response_model=List[ProtocolSummary])
async def list_protocols():
    cursor = db.protocols.find({}, {
        "_id": 0,
        "id": 1, "kennzeichen": 1, "leasingnehmer": 1, "hersteller_typ": 1,
        "datum": 1, "ersteller": 1, "photos": 1,
        "created_at": 1, "updated_at": 1,
    }).sort("created_at", -1)
    items = await cursor.to_list(1000)
    return [
        ProtocolSummary(
            id=it.get("id", ""),
            kennzeichen=it.get("kennzeichen", ""),
            leasingnehmer=it.get("leasingnehmer", ""),
            hersteller_typ=it.get("hersteller_typ", ""),
            datum=it.get("datum", ""),
            ersteller=it.get("ersteller", ""),
            photo_count=len(it.get("photos", []) or []),
            created_at=it.get("created_at", ""),
            updated_at=it.get("updated_at", ""),
        )
        for it in items
    ]


@api_router.post("/protocols", response_model=ProtocolWithId)
async def create_protocol(protocol: Protocol):
    pid = str(uuid.uuid4())
    ts = now_iso()
    doc = protocol.model_dump()
    doc["id"] = pid
    doc["created_at"] = ts
    doc["updated_at"] = ts
    await db.protocols.insert_one(doc)
    doc.pop("_id", None)
    return ProtocolWithId(**doc)


@api_router.get("/protocols/{pid}", response_model=ProtocolWithId)
async def get_protocol(pid: str):
    doc = await db.protocols.find_one({"id": pid}, {"_id": 0})
    if not doc:
        raise HTTPException(404, "Protokoll nicht gefunden")
    return ProtocolWithId(**doc)


@api_router.put("/protocols/{pid}", response_model=ProtocolWithId)
async def update_protocol(pid: str, protocol: Protocol):
    existing = await db.protocols.find_one({"id": pid}, {"_id": 0})
    if not existing:
        raise HTTPException(404, "Protokoll nicht gefunden")
    updates = protocol.model_dump()
    updates["updated_at"] = now_iso()
    await db.protocols.update_one({"id": pid}, {"$set": updates})
    doc = await db.protocols.find_one({"id": pid}, {"_id": 0})
    return ProtocolWithId(**doc)


@api_router.delete("/protocols/{pid}")
async def delete_protocol(pid: str):
    doc = await db.protocols.find_one({"id": pid}, {"_id": 0})
    if not doc:
        raise HTTPException(404, "Protokoll nicht gefunden")
    # Cleanup photos on disk
    proto_dir = UPLOAD_DIR / pid
    if proto_dir.exists():
        for f in proto_dir.iterdir():
            try:
                f.unlink()
            except Exception:
                pass
        try:
            proto_dir.rmdir()
        except Exception:
            pass
    await db.protocols.delete_one({"id": pid})
    return {"ok": True}


# ─── Images ──────────────────────────────────────────────────────────────────

MAX_PHOTOS = 20
MAX_IMG_WIDTH = 1600


@api_router.post("/protocols/{pid}/photos")
async def upload_photo(pid: str, file: UploadFile = File(...)):
    doc = await db.protocols.find_one({"id": pid}, {"_id": 0, "photos": 1})
    if not doc:
        raise HTTPException(404, "Protokoll nicht gefunden")

    existing = doc.get("photos", []) or []
    if len(existing) >= MAX_PHOTOS:
        raise HTTPException(400, f"Maximal {MAX_PHOTOS} Fotos erlaubt")

    proto_dir = UPLOAD_DIR / pid
    proto_dir.mkdir(exist_ok=True)

    fname = f"{uuid.uuid4().hex}.jpg"
    fpath = proto_dir / fname

    try:
        raw = await file.read()
        img = Image.open(io.BytesIO(raw))
        img = img.convert("RGB")
        # Resize while keeping aspect
        if img.width > MAX_IMG_WIDTH:
            ratio = MAX_IMG_WIDTH / img.width
            img = img.resize((MAX_IMG_WIDTH, int(img.height * ratio)), Image.LANCZOS)
        img.save(fpath, "JPEG", quality=82, optimize=True)
    except Exception as e:
        raise HTTPException(400, f"Bild ungültig: {e}")

    await db.protocols.update_one(
        {"id": pid},
        {"$push": {"photos": fname}, "$set": {"updated_at": now_iso()}},
    )
    return {"filename": fname, "url": f"/api/protocols/{pid}/photos/{fname}"}


@api_router.get("/protocols/{pid}/photos/{fname}")
async def get_photo(pid: str, fname: str):
    fpath = UPLOAD_DIR / pid / fname
    if not fpath.exists():
        raise HTTPException(404, "Bild nicht gefunden")
    return FileResponse(fpath, media_type="image/jpeg")


@api_router.delete("/protocols/{pid}/photos/{fname}")
async def delete_photo(pid: str, fname: str):
    fpath = UPLOAD_DIR / pid / fname
    if fpath.exists():
        try:
            fpath.unlink()
        except Exception:
            pass
    await db.protocols.update_one(
        {"id": pid},
        {"$pull": {"photos": fname}, "$set": {"updated_at": now_iso()}},
    )
    return {"ok": True}


# ─── PDF ─────────────────────────────────────────────────────────────────────

@api_router.get("/protocols/{pid}/pdf")
async def export_pdf(pid: str):
    doc = await db.protocols.find_one({"id": pid}, {"_id": 0})
    if not doc:
        raise HTTPException(404, "Protokoll nicht gefunden")
    photo_dir = UPLOAD_DIR / pid
    pdf_bytes = build_protocol_pdf(doc, photo_dir)
    fname = f"Protokoll_{doc.get('kennzeichen','').replace(' ', '_') or pid[:8]}.pdf"
    return StreamingResponse(
        io.BytesIO(pdf_bytes),
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{fname}"'},
    )


app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
