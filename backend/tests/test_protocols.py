"""
Backend API tests for Fahrzeug-Übernahme-Protokoll
Tests cover: health, CRUD, photo upload/list/delete, max-photos enforcement,
PDF generation, 404 handling, _id leakage check.
"""
import io
import os
import time
import pytest
import requests
from PIL import Image

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://logging-pro.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"


def make_jpg(size=(800, 600), color=(200, 50, 50)) -> bytes:
    img = Image.new("RGB", size, color)
    buf = io.BytesIO()
    img.save(buf, "JPEG", quality=85)
    return buf.getvalue()


def make_large_jpg() -> bytes:
    # 2400px wide to verify resizing
    return make_jpg(size=(2400, 1800), color=(20, 180, 90))


@pytest.fixture(scope="module")
def session():
    s = requests.Session()
    return s


@pytest.fixture(scope="module")
def created_ids():
    ids = []
    yield ids
    # teardown – remove anything left
    s = requests.Session()
    for pid in ids:
        try:
            s.delete(f"{API}/protocols/{pid}", timeout=15)
        except Exception:
            pass


# ── Health ───────────────────────────────────────────────────────────────────

class TestHealth:
    def test_root(self, session):
        r = session.get(f"{API}/", timeout=15)
        assert r.status_code == 200
        data = r.json()
        assert data.get("app") == "Fahrzeug-Übernahme-Protokoll"
        assert "version" in data


# ── CRUD ─────────────────────────────────────────────────────────────────────

class TestCRUD:
    def test_create_with_defaults(self, session, created_ids):
        r = session.post(f"{API}/protocols", json={}, timeout=20)
        assert r.status_code == 200, r.text
        data = r.json()
        assert "id" in data and len(data["id"]) >= 8
        assert "_id" not in data
        assert data["vertragsnummer"] == ""
        assert data["verschmutzung"] is False
        assert data["photos"] == []
        assert data["damage_markers"] == []
        assert data["created_at"]
        assert data["updated_at"] == data["created_at"]
        created_ids.append(data["id"])

    def test_create_with_fields(self, session, created_ids):
        payload = {
            "vertragsnummer": "V-2026-001",
            "leasingnehmer": "TEST_ACME GmbH",
            "kennzeichen": "M-AB 123",
            "hersteller_typ": "VW Golf 8",
            "fahrzeug_ident_nr": "WVWZZZ1KZAW000001",
            "datum": "2026-01-10",
            "ersteller": "TEST_Tester",
            "verschmutzung": True,
            "unfall_vorschaeden_bekannt": True,
            "unfall_bemerkungen": "Kleiner Kratzer hinten links",
            "sommer_vl": "6.5",
            "tankfuellung": "3/4",
            "damage_markers": [{"x": 0.1, "y": 0.2, "note": "Dent"}],
        }
        r = session.post(f"{API}/protocols", json=payload, timeout=20)
        assert r.status_code == 200, r.text
        data = r.json()
        assert "_id" not in data
        assert data["leasingnehmer"] == "TEST_ACME GmbH"
        assert data["verschmutzung"] is True
        assert data["damage_markers"] == [{"x": 0.1, "y": 0.2, "note": "Dent"}]
        created_ids.append(data["id"])

    def test_list_summary(self, session, created_ids):
        r = session.get(f"{API}/protocols", timeout=20)
        assert r.status_code == 200
        items = r.json()
        assert isinstance(items, list)
        # find our created entry
        match = next((i for i in items if i["id"] in created_ids), None)
        assert match is not None
        # summary fields
        for f in ["id", "kennzeichen", "leasingnehmer", "hersteller_typ",
                  "datum", "ersteller", "photo_count", "created_at", "updated_at"]:
            assert f in match
        assert "_id" not in match
        # photo_count is int
        assert isinstance(match["photo_count"], int)

    def test_get_one(self, session, created_ids):
        pid = created_ids[0]
        r = session.get(f"{API}/protocols/{pid}", timeout=15)
        assert r.status_code == 200
        data = r.json()
        assert data["id"] == pid
        assert "_id" not in data

    def test_update_persists(self, session, created_ids):
        pid = created_ids[1]
        # ensure timestamp would differ
        time.sleep(1.1)
        get_r = session.get(f"{API}/protocols/{pid}", timeout=15).json()
        payload = {**get_r}
        # drop fields not on Protocol model (id/created_at/updated_at are ignored due to extra=ignore)
        payload["leasingnehmer"] = "TEST_ACME UPDATED"
        payload["sommer_vorhanden"] = True
        payload["bereifung_bemerkungen"] = "neue Reifen"
        r = session.put(f"{API}/protocols/{pid}", json=payload, timeout=20)
        assert r.status_code == 200, r.text
        data = r.json()
        assert data["leasingnehmer"] == "TEST_ACME UPDATED"
        assert data["sommer_vorhanden"] is True
        assert data["bereifung_bemerkungen"] == "neue Reifen"
        assert data["updated_at"] > data["created_at"], (data["updated_at"], data["created_at"])
        # GET verify
        g = session.get(f"{API}/protocols/{pid}", timeout=15).json()
        assert g["leasingnehmer"] == "TEST_ACME UPDATED"
        assert g["sommer_vorhanden"] is True

    def test_404_get(self, session):
        r = session.get(f"{API}/protocols/does-not-exist-xyz", timeout=10)
        assert r.status_code == 404

    def test_404_put(self, session):
        r = session.put(f"{API}/protocols/does-not-exist-xyz", json={}, timeout=10)
        assert r.status_code == 404

    def test_404_delete(self, session):
        r = session.delete(f"{API}/protocols/does-not-exist-xyz", timeout=10)
        assert r.status_code == 404

    def test_404_pdf(self, session):
        r = session.get(f"{API}/protocols/does-not-exist-xyz/pdf", timeout=10)
        assert r.status_code == 404

    def test_404_photo(self, session):
        r = session.get(f"{API}/protocols/does-not-exist-xyz/photos/none.jpg", timeout=10)
        assert r.status_code == 404


# ── Photos ───────────────────────────────────────────────────────────────────

class TestPhotos:
    @pytest.fixture(scope="class")
    def proto_id(self, created_ids):
        # use second created (with data)
        return created_ids[1]

    def test_upload_and_resize(self, session, proto_id):
        files = {"file": ("big.jpg", make_large_jpg(), "image/jpeg")}
        r = session.post(f"{API}/protocols/{proto_id}/photos", files=files, timeout=30)
        assert r.status_code == 200, r.text
        data = r.json()
        assert data["filename"].endswith(".jpg")
        assert f"/api/protocols/{proto_id}/photos/" in data["url"]

        # fetch the photo back
        get_r = session.get(f"{API}/protocols/{proto_id}/photos/{data['filename']}", timeout=20)
        assert get_r.status_code == 200
        assert get_r.headers["content-type"].startswith("image/jpeg")
        img = Image.open(io.BytesIO(get_r.content))
        assert img.width <= 1600, f"width {img.width} not resized to 1600"
        assert img.format == "JPEG"

        # photo is reflected on the protocol
        g = session.get(f"{API}/protocols/{proto_id}", timeout=15).json()
        assert data["filename"] in g["photos"]

    def test_upload_invalid_image(self, session, proto_id):
        files = {"file": ("bad.jpg", b"this is not an image", "image/jpeg")}
        r = session.post(f"{API}/protocols/{proto_id}/photos", files=files, timeout=15)
        assert r.status_code == 400

    def test_404_upload_unknown_protocol(self, session):
        files = {"file": ("x.jpg", make_jpg(), "image/jpeg")}
        r = session.post(f"{API}/protocols/no-such-id/photos", files=files, timeout=15)
        assert r.status_code == 404

    def test_delete_photo(self, session, proto_id):
        # upload one then delete
        files = {"file": ("del.jpg", make_jpg(), "image/jpeg")}
        up = session.post(f"{API}/protocols/{proto_id}/photos", files=files, timeout=20).json()
        fname = up["filename"]
        d = session.delete(f"{API}/protocols/{proto_id}/photos/{fname}", timeout=15)
        assert d.status_code == 200
        # Confirm removed from doc
        g = session.get(f"{API}/protocols/{proto_id}", timeout=15).json()
        assert fname not in g["photos"]
        # File should 404 now
        gp = session.get(f"{API}/protocols/{proto_id}/photos/{fname}", timeout=10)
        assert gp.status_code == 404

    def test_max_20_photos(self, session):
        # use a fresh protocol
        r = session.post(f"{API}/protocols", json={"kennzeichen": "TEST-MAX"}, timeout=15)
        pid = r.json()["id"]
        try:
            for i in range(20):
                files = {"file": (f"p{i}.jpg", make_jpg(size=(200, 150)), "image/jpeg")}
                rr = session.post(f"{API}/protocols/{pid}/photos", files=files, timeout=20)
                assert rr.status_code == 200, f"upload {i} failed: {rr.text}"
            # 21st must fail
            files = {"file": ("p21.jpg", make_jpg(size=(200, 150)), "image/jpeg")}
            rr = session.post(f"{API}/protocols/{pid}/photos", files=files, timeout=20)
            assert rr.status_code == 400, rr.text
            g = session.get(f"{API}/protocols/{pid}", timeout=15).json()
            assert len(g["photos"]) == 20
        finally:
            session.delete(f"{API}/protocols/{pid}", timeout=20)


# ── PDF ──────────────────────────────────────────────────────────────────────

class TestPDF:
    def test_pdf_generation(self, session, created_ids):
        pid = created_ids[1]
        r = session.get(f"{API}/protocols/{pid}/pdf", timeout=60)
        assert r.status_code == 200, r.text
        assert r.headers["content-type"].startswith("application/pdf")
        assert r.content[:4] == b"%PDF"
        assert len(r.content) > 1000


# ── Delete cleans up photos ──────────────────────────────────────────────────

class TestDeleteCleanup:
    def test_delete_protocol_and_photos(self, session):
        r = session.post(f"{API}/protocols", json={"kennzeichen": "TEST-DEL"}, timeout=15)
        pid = r.json()["id"]
        files = {"file": ("a.jpg", make_jpg(), "image/jpeg")}
        up = session.post(f"{API}/protocols/{pid}/photos", files=files, timeout=20).json()
        fname = up["filename"]
        # delete
        d = session.delete(f"{API}/protocols/{pid}", timeout=20)
        assert d.status_code == 200
        # get protocol => 404
        g = session.get(f"{API}/protocols/{pid}", timeout=10)
        assert g.status_code == 404
        # photo => 404
        gp = session.get(f"{API}/protocols/{pid}/photos/{fname}", timeout=10)
        assert gp.status_code == 404
        # uploads dir gone (if running locally) – skip if not accessible
        local_dir = f"/app/backend/uploads/{pid}"
        assert not os.path.exists(local_dir), f"photos dir not cleaned: {local_dir}"


# ── Final delete of created data ────────────────────────────────────────────

class TestCleanup:
    def test_zz_cleanup(self, session, created_ids):
        for pid in list(created_ids):
            r = session.delete(f"{API}/protocols/{pid}", timeout=20)
            assert r.status_code in (200, 404)
