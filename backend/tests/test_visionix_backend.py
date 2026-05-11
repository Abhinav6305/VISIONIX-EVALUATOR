"""Visionix Evaluator Backend Tests - covers auth, sessions, reports, dashboard, DNA, settings, ownership."""
import os, uuid, pytest, requests, time

BASE = os.environ.get("REACT_APP_BACKEND_URL", "https://visionix-eval.preview.emergentagent.com").rstrip("/")
API = f"{BASE}/api"

EXISTING_EMAIL = "alex@visionix.com"
EXISTING_PASS = "testpass123"


@pytest.fixture(scope="session")
def s():
    return requests.Session()


@pytest.fixture(scope="session")
def alex_token(s):
    r = s.post(f"{API}/auth/login", json={"email": EXISTING_EMAIL, "password": EXISTING_PASS}, timeout=30)
    assert r.status_code == 200, f"login: {r.status_code} {r.text}"
    return r.json()["token"]


@pytest.fixture(scope="session")
def alex_headers(alex_token):
    return {"Authorization": f"Bearer {alex_token}"}


@pytest.fixture(scope="session")
def fresh_user(s):
    """Brand-new user for empty-state & ownership tests."""
    email = f"TEST_{uuid.uuid4().hex[:8]}@visionix.com"
    r = s.post(f"{API}/auth/signup", json={"name": "Test User", "email": email, "password": "Pass1234!"}, timeout=30)
    assert r.status_code == 200, r.text
    body = r.json()
    return {"email": email, "token": body["token"], "id": body["user"]["id"], "headers": {"Authorization": f"Bearer {body['token']}"}}


# ---------------- Health ----------------
def test_health(s):
    r = s.get(f"{API}/", timeout=20)
    assert r.status_code == 200
    assert r.json().get("status") == "ok"


# ---------------- Auth ----------------
def test_signup_duplicate(s):
    r = s.post(f"{API}/auth/signup", json={"name": "Alex", "email": EXISTING_EMAIL, "password": EXISTING_PASS}, timeout=30)
    assert r.status_code == 400

def test_login_invalid(s):
    r = s.post(f"{API}/auth/login", json={"email": EXISTING_EMAIL, "password": "wrong"}, timeout=30)
    assert r.status_code == 401

def test_me(s, alex_headers):
    r = s.get(f"{API}/auth/me", headers=alex_headers, timeout=20)
    assert r.status_code == 200
    d = r.json()
    assert d["email"] == EXISTING_EMAIL
    assert "password" not in d

def test_me_unauth(s):
    r = s.get(f"{API}/auth/me", timeout=20)
    assert r.status_code in (401, 403)


# ---------------- Sessions ----------------
@pytest.fixture(scope="session")
def session_id(s, alex_headers):
    r = s.post(f"{API}/sessions", json={"title": "TEST_Session", "topic": "Pytest"}, headers=alex_headers, timeout=30)
    assert r.status_code == 200, r.text
    body = r.json()
    assert "id" in body and "welcome" in body
    assert body["welcome"]["message"]
    return body["id"]

def test_list_sessions(s, alex_headers, session_id):
    r = s.get(f"{API}/sessions", headers=alex_headers, timeout=20)
    assert r.status_code == 200
    ids = [x["id"] for x in r.json()]
    assert session_id in ids

def test_get_session(s, alex_headers, session_id):
    r = s.get(f"{API}/sessions/{session_id}", headers=alex_headers, timeout=20)
    assert r.status_code == 200
    assert r.json()["id"] == session_id

def test_get_live(s, alex_headers, session_id):
    r = s.get(f"{API}/sessions/{session_id}/live", headers=alex_headers, timeout=20)
    assert r.status_code == 200
    d = r.json()
    assert d["status"] == "active"
    assert isinstance(d["insights"], list)
    assert len(d["insights"]) >= 1  # welcome insight

def test_session_404(s, alex_headers):
    r = s.get(f"{API}/sessions/{uuid.uuid4()}", headers=alex_headers, timeout=20)
    assert r.status_code == 404


# ---------------- End session & Report ----------------
@pytest.fixture(scope="session")
def report_id(s, alex_headers, session_id):
    # End without audio - should produce empty report gracefully
    r = s.post(f"{API}/sessions/{session_id}/end", headers=alex_headers, timeout=120)
    assert r.status_code == 200, r.text
    body = r.json()
    assert body.get("report_id")
    return body["report_id"]

def test_end_idempotent(s, alex_headers, session_id, report_id):
    r = s.post(f"{API}/sessions/{session_id}/end", headers=alex_headers, timeout=60)
    assert r.status_code == 200
    assert r.json()["report_id"] == report_id

def test_session_completed_after_end(s, alex_headers, session_id, report_id):
    r = s.get(f"{API}/sessions/{session_id}", headers=alex_headers, timeout=20)
    assert r.status_code == 200
    d = r.json()
    assert d["status"] == "completed"
    assert d["report_id"] == report_id


# ---------------- Reports ----------------
def test_list_reports(s, alex_headers, report_id):
    r = s.get(f"{API}/reports", headers=alex_headers, timeout=20)
    assert r.status_code == 200
    assert report_id in [x["id"] for x in r.json()]

def test_get_report(s, alex_headers, report_id):
    r = s.get(f"{API}/reports/{report_id}", headers=alex_headers, timeout=20)
    assert r.status_code == 200
    d = r.json()
    assert d["id"] == report_id
    assert "scores" in d and "summary" in d

def test_pdf_download(s, alex_token, report_id):
    r = s.get(f"{API}/reports/{report_id}/pdf", params={"token": alex_token}, timeout=60)
    assert r.status_code == 200
    assert r.headers.get("content-type", "").startswith("application/pdf")
    assert r.content[:4] == b"%PDF"

def test_pdf_no_token(s, report_id):
    r = s.get(f"{API}/reports/{report_id}/pdf", timeout=20)
    assert r.status_code == 401

def test_pdf_invalid_token(s, report_id):
    r = s.get(f"{API}/reports/{report_id}/pdf", params={"token": "bogus"}, timeout=20)
    assert r.status_code == 401


# ---------------- Dashboard & DNA ----------------
def test_dashboard(s, alex_headers, report_id):
    r = s.get(f"{API}/dashboard", headers=alex_headers, timeout=20)
    assert r.status_code == 200
    d = r.json()
    for k in ("total_sessions", "average_score", "hours_analyzed", "reports_count"):
        assert k in d["stats"]
    assert d["stats"]["reports_count"] >= 1
    assert isinstance(d["recent_sessions"], list)
    assert isinstance(d["recent_reports"], list)

def test_trainer_dna(s, alex_headers, report_id):
    r = s.get(f"{API}/trainer-dna", headers=alex_headers, timeout=20)
    assert r.status_code == 200
    d = r.json()
    assert set(["dna", "history", "count"]).issubset(d.keys())
    for dim in ["confidence","engagement","communication","clarity","pacing","empathy","adaptability"]:
        assert dim in d["dna"]


# ---------------- Empty state ----------------
def test_empty_dashboard(s, fresh_user):
    r = s.get(f"{API}/dashboard", headers=fresh_user["headers"], timeout=20)
    assert r.status_code == 200
    d = r.json()
    assert d["stats"]["total_sessions"] == 0
    assert d["stats"]["reports_count"] == 0
    assert d["stats"]["average_score"] == 0
    assert d["recent_sessions"] == []
    assert d["recent_reports"] == []

def test_empty_dna(s, fresh_user):
    r = s.get(f"{API}/trainer-dna", headers=fresh_user["headers"], timeout=20)
    assert r.status_code == 200
    d = r.json()
    assert d["count"] == 0
    assert all(v == 0 for v in d["dna"].values())

def test_empty_sessions_reports(s, fresh_user):
    r1 = s.get(f"{API}/sessions", headers=fresh_user["headers"], timeout=20)
    r2 = s.get(f"{API}/reports", headers=fresh_user["headers"], timeout=20)
    assert r1.status_code == 200 and r1.json() == []
    assert r2.status_code == 200 and r2.json() == []


# ---------------- Ownership ----------------
def test_ownership_session_404(s, fresh_user, session_id):
    r = s.get(f"{API}/sessions/{session_id}", headers=fresh_user["headers"], timeout=20)
    assert r.status_code == 404

def test_ownership_report_404(s, fresh_user, report_id):
    r = s.get(f"{API}/reports/{report_id}", headers=fresh_user["headers"], timeout=20)
    assert r.status_code == 404

def test_ownership_pdf_404(s, fresh_user, report_id):
    r = s.get(f"{API}/reports/{report_id}/pdf", params={"token": fresh_user["token"]}, timeout=20)
    assert r.status_code == 404


# ---------------- Settings ----------------
def test_update_settings(s, alex_headers):
    new_name = f"Alex Chen {uuid.uuid4().hex[:4]}"
    r = s.patch(f"{API}/settings", json={"name": new_name}, headers=alex_headers, timeout=20)
    assert r.status_code == 200
    assert r.json()["name"] == new_name
    # verify persistence
    me = s.get(f"{API}/auth/me", headers=alex_headers, timeout=20).json()
    assert me["name"] == new_name
    # restore
    s.patch(f"{API}/settings", json={"name": "Alex Chen"}, headers=alex_headers, timeout=20)
