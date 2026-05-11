"""Visionix Evaluator - FastAPI backend"""
from fastapi import FastAPI, APIRouter, HTTPException, Depends, UploadFile, File, Form, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.responses import StreamingResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, EmailStr, Field
from pathlib import Path
from datetime import datetime, timezone, timedelta
from typing import Optional, List, Any, Dict
import os, uuid, logging, io, json, asyncio, tempfile, re, bcrypt, jwt

from reportlab.lib.pagesizes import letter, A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch
from reportlab.lib import colors
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak
from reportlab.lib.enums import TA_CENTER, TA_LEFT

from emergentintegrations.llm.chat import LlmChat, UserMessage
from emergentintegrations.llm.openai import OpenAISpeechToText

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

MONGO_URL = os.environ['MONGO_URL']
DB_NAME = os.environ['DB_NAME']
EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY', '')
JWT_SECRET = os.environ.get('JWT_SECRET', 'change-me')
JWT_ALGO = "HS256"
JWT_EXP_DAYS = 30

client = AsyncIOMotorClient(MONGO_URL)
db = client[DB_NAME]

app = FastAPI(title="Visionix Evaluator API")
api = APIRouter(prefix="/api")
security = HTTPBearer()

logging.basicConfig(level=logging.INFO)
log = logging.getLogger("visionix")

# ============================================================
# Helpers
# ============================================================
def now_iso():
    return datetime.now(timezone.utc).isoformat()

def hash_password(p: str) -> str:
    return bcrypt.hashpw(p.encode(), bcrypt.gensalt()).decode()

def verify_password(p: str, h: str) -> bool:
    try:
        return bcrypt.checkpw(p.encode(), h.encode())
    except Exception:
        return False

def make_token(user_id: str) -> str:
    payload = {"sub": user_id, "exp": datetime.now(timezone.utc) + timedelta(days=JWT_EXP_DAYS)}
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGO)

async def current_user(creds: HTTPAuthorizationCredentials = Depends(security)) -> Dict[str, Any]:
    try:
        payload = jwt.decode(creds.credentials, JWT_SECRET, algorithms=[JWT_ALGO])
        uid = payload["sub"]
    except Exception:
        raise HTTPException(401, "Invalid token")
    user = await db.users.find_one({"id": uid}, {"_id": 0, "password": 0})
    if not user:
        raise HTTPException(401, "User not found")
    return user

# ============================================================
# Models
# ============================================================
class SignupReq(BaseModel):
    name: str
    email: EmailStr
    password: str

class LoginReq(BaseModel):
    email: EmailStr
    password: str

class SessionCreateReq(BaseModel):
    title: str = "Untitled Evaluation"
    topic: Optional[str] = None

class AudioChunkResp(BaseModel):
    transcript_chunk: str
    metrics: Dict[str, Any]
    insight: Optional[Dict[str, Any]] = None

# ============================================================
# AI helpers
# ============================================================
async def transcribe_audio_bytes(data: bytes, filename: str = "chunk.webm") -> str:
    """Transcribe audio bytes via Whisper. Returns text."""
    if not EMERGENT_LLM_KEY:
        return ""
    suffix = "." + (filename.rsplit(".", 1)[-1] if "." in filename else "webm")
    tmp = tempfile.NamedTemporaryFile(delete=False, suffix=suffix)
    try:
        tmp.write(data); tmp.flush(); tmp.close()
        stt = OpenAISpeechToText(api_key=EMERGENT_LLM_KEY)
        with open(tmp.name, "rb") as f:
            resp = await stt.transcribe(file=f, model="whisper-1", response_format="json", language="en")
        return (resp.text or "").strip()
    except Exception as e:
        log.exception("Whisper failed: %s", e)
        return ""
    finally:
        try: os.unlink(tmp.name)
        except Exception: pass

def _llm_chat(session_id: str, system: str):
    return LlmChat(api_key=EMERGENT_LLM_KEY, session_id=session_id, system_message=system).with_model("openai", "gpt-5.1")

def _safe_json(text: str) -> Optional[dict]:
    if not text: return None
    m = re.search(r"\{[\s\S]*\}", text)
    raw = m.group(0) if m else text
    try:
        return json.loads(raw)
    except Exception:
        return None

async def analyze_chunk(session_id: str, recent_transcript: str, full_so_far: str) -> Dict[str, Any]:
    """Score the new chunk & emit one insight. Returns dict with metrics and insight."""
    if not EMERGENT_LLM_KEY or not recent_transcript.strip():
        return {"metrics": {}, "insight": None}
    system = (
        "You are Visionix AI, a real-time trainer evaluator. "
        "Score the trainer based on the latest spoken segment and prior context. "
        "Respond ONLY with strict JSON of the form: "
        '{"confidence":0-100,"engagement":0-100,"communication":0-100,"clarity":0-100,"pacing":0-100,'
        '"wpm":number,"filler_count":number,"insight":{"type":"positive|warning|info","message":"short observation"}}'
    )
    user_msg = (
        f"PRIOR TRANSCRIPT (truncated):\n{full_so_far[-1500:]}\n\n"
        f"LATEST SEGMENT:\n{recent_transcript}\n\n"
        "Return JSON only."
    )
    try:
        chat = _llm_chat(f"analyze-{session_id}", system)
        resp = await chat.send_message(UserMessage(text=user_msg))
        data = _safe_json(resp) or {}
        metrics = {k: float(data.get(k, 0) or 0) for k in ["confidence","engagement","communication","clarity","pacing","wpm","filler_count"]}
        insight = data.get("insight")
        if insight and isinstance(insight, dict) and insight.get("message"):
            insight["id"] = str(uuid.uuid4())
            insight["created_at"] = now_iso()
        else:
            insight = None
        return {"metrics": metrics, "insight": insight}
    except Exception as e:
        log.exception("LLM analyze failed: %s", e)
        return {"metrics": {}, "insight": None}

async def generate_final_report(session: dict, transcript: str) -> Dict[str, Any]:
    """Generate full structured evaluation report."""
    if not EMERGENT_LLM_KEY or not transcript.strip():
        return {
            "summary": "Insufficient audio captured during this session for detailed analysis.",
            "scores": {"overall": 0, "confidence": 0, "engagement": 0, "communication": 0, "clarity": 0, "pacing": 0, "empathy": 0, "adaptability": 0},
            "strengths": [],
            "weaknesses": [],
            "recommendations": [],
            "highlights": [],
        }
    system = (
        "You are Visionix AI, generating a final trainer evaluation. Be specific and constructive. "
        "Return ONLY JSON: "
        '{"summary":"2-3 sentence overview","scores":{"overall":0-100,"confidence":0-100,"engagement":0-100,'
        '"communication":0-100,"clarity":0-100,"pacing":0-100,"empathy":0-100,"adaptability":0-100},'
        '"strengths":["..."],"weaknesses":["..."],"recommendations":["..."],"highlights":["3-5 short quotes or paraphrases"]}'
    )
    prompt = f"Trainer: {session.get('trainer_name','')}\nSession: {session.get('title','')}\nTopic: {session.get('topic','')}\n\nFULL TRANSCRIPT:\n{transcript[-8000:]}\n\nReturn the JSON now."
    try:
        chat = _llm_chat(f"report-{session['id']}", system)
        resp = await chat.send_message(UserMessage(text=prompt))
        data = _safe_json(resp) or {}
        data.setdefault("summary", "")
        data.setdefault("scores", {})
        data.setdefault("strengths", []); data.setdefault("weaknesses", [])
        data.setdefault("recommendations", []); data.setdefault("highlights", [])
        return data
    except Exception as e:
        log.exception("Report gen failed: %s", e)
        return {"summary": "Report generation failed.", "scores": {}, "strengths": [], "weaknesses": [], "recommendations": [], "highlights": []}

# ============================================================
# Auth Routes
# ============================================================
@api.post("/auth/signup")
async def signup(req: SignupReq):
    existing = await db.users.find_one({"email": req.email.lower()})
    if existing:
        raise HTTPException(400, "Email already registered")
    uid = str(uuid.uuid4())
    doc = {"id": uid, "name": req.name, "email": req.email.lower(), "password": hash_password(req.password), "created_at": now_iso()}
    await db.users.insert_one(doc)
    return {"token": make_token(uid), "user": {"id": uid, "name": req.name, "email": req.email.lower()}}

@api.post("/auth/login")
async def login(req: LoginReq):
    user = await db.users.find_one({"email": req.email.lower()})
    if not user or not verify_password(req.password, user["password"]):
        raise HTTPException(401, "Invalid credentials")
    return {"token": make_token(user["id"]), "user": {"id": user["id"], "name": user["name"], "email": user["email"]}}

@api.get("/auth/me")
async def me(user=Depends(current_user)):
    return user

# ============================================================
# Sessions
# ============================================================
@api.post("/sessions")
async def create_session(req: SessionCreateReq, user=Depends(current_user)):
    sid = str(uuid.uuid4())
    doc = {
        "id": sid, "owner_id": user["id"], "trainer_name": user["name"],
        "title": req.title, "topic": req.topic or "",
        "status": "active", "started_at": now_iso(), "ended_at": None,
        "transcript": "", "metrics": {}, "insights": [],
        "report_id": None,
    }
    await db.sessions.insert_one(doc)
    # AI welcome message as first insight
    welcome = {
        "id": str(uuid.uuid4()),
        "type": "info",
        "message": "Welcome to Visionix AI Evaluation. Please begin your teaching session.",
        "created_at": now_iso(),
    }
    await db.sessions.update_one({"id": sid}, {"$push": {"insights": welcome}})
    return {"id": sid, "welcome": welcome}

@api.get("/sessions")
async def list_sessions(user=Depends(current_user)):
    docs = await db.sessions.find(
        {"owner_id": user["id"]}, {"_id": 0, "transcript": 0}
    ).sort("started_at", -1).to_list(200)
    return docs

@api.get("/sessions/{sid}")
async def get_session(sid: str, user=Depends(current_user)):
    s = await db.sessions.find_one({"id": sid, "owner_id": user["id"]}, {"_id": 0})
    if not s: raise HTTPException(404, "Not found")
    return s

@api.get("/sessions/{sid}/live")
async def get_live(sid: str, since: Optional[str] = None, user=Depends(current_user)):
    s = await db.sessions.find_one({"id": sid, "owner_id": user["id"]}, {"_id": 0})
    if not s: raise HTTPException(404, "Not found")
    insights = s.get("insights", [])
    if since:
        insights = [i for i in insights if i.get("created_at", "") > since]
    return {
        "status": s.get("status"),
        "transcript": s.get("transcript", ""),
        "metrics": s.get("metrics", {}),
        "insights": insights,
    }

@api.post("/sessions/{sid}/audio", response_model=AudioChunkResp)
async def upload_audio(sid: str, audio: UploadFile = File(...), user=Depends(current_user)):
    s = await db.sessions.find_one({"id": sid, "owner_id": user["id"]})
    if not s: raise HTTPException(404, "Session not found")
    if s.get("status") != "active":
        raise HTTPException(400, "Session not active")
    data = await audio.read()
    text = await transcribe_audio_bytes(data, audio.filename or "chunk.webm")
    if not text:
        return AudioChunkResp(transcript_chunk="", metrics=s.get("metrics", {}), insight=None)
    new_transcript = (s.get("transcript", "") + " " + text).strip()
    analysis = await analyze_chunk(sid, text, new_transcript)
    metrics = analysis["metrics"] or s.get("metrics", {})
    update = {"$set": {"transcript": new_transcript, "metrics": metrics}}
    if analysis["insight"]:
        update["$push"] = {"insights": analysis["insight"]}
    await db.sessions.update_one({"id": sid}, update)
    return AudioChunkResp(transcript_chunk=text, metrics=metrics, insight=analysis["insight"])

@api.post("/sessions/{sid}/end")
async def end_session(sid: str, user=Depends(current_user)):
    s = await db.sessions.find_one({"id": sid, "owner_id": user["id"]})
    if not s: raise HTTPException(404, "Not found")
    if s.get("status") == "completed" and s.get("report_id"):
        return {"id": sid, "report_id": s["report_id"]}
    report_data = await generate_final_report(s, s.get("transcript", ""))
    duration_min = 0
    try:
        started = datetime.fromisoformat(s["started_at"].replace("Z","+00:00"))
        duration_min = max(1, int((datetime.now(timezone.utc) - started).total_seconds() / 60))
    except Exception:
        duration_min = 1
    rid = str(uuid.uuid4())
    report_doc = {
        "id": rid, "owner_id": user["id"], "session_id": sid,
        "trainer_name": s["trainer_name"], "title": s["title"], "topic": s.get("topic", ""),
        "summary": report_data.get("summary", ""),
        "scores": report_data.get("scores", {}),
        "strengths": report_data.get("strengths", []),
        "weaknesses": report_data.get("weaknesses", []),
        "recommendations": report_data.get("recommendations", []),
        "highlights": report_data.get("highlights", []),
        "duration_minutes": duration_min,
        "transcript_preview": s.get("transcript", "")[:2000],
        "created_at": now_iso(),
    }
    await db.reports.insert_one(report_doc)
    await db.sessions.update_one({"id": sid}, {"$set": {"status": "completed", "ended_at": now_iso(), "report_id": rid, "duration_minutes": duration_min}})
    return {"id": sid, "report_id": rid}

# ============================================================
# Reports
# ============================================================
@api.get("/reports")
async def list_reports(user=Depends(current_user)):
    docs = await db.reports.find({"owner_id": user["id"]}, {"_id": 0}).sort("created_at", -1).to_list(200)
    return docs

@api.get("/reports/{rid}")
async def get_report(rid: str, user=Depends(current_user)):
    r = await db.reports.find_one({"id": rid, "owner_id": user["id"]}, {"_id": 0})
    if not r: raise HTTPException(404, "Not found")
    return r

@api.get("/reports/{rid}/pdf")
async def download_pdf(rid: str, token: Optional[str] = None):
    # Accept token via query string for browser download links
    if not token:
        raise HTTPException(401, "Token required")
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGO])
        uid = payload["sub"]
    except Exception:
        raise HTTPException(401, "Invalid token")
    r = await db.reports.find_one({"id": rid, "owner_id": uid}, {"_id": 0})
    if not r: raise HTTPException(404, "Not found")
    pdf_bytes = build_report_pdf(r)
    return StreamingResponse(io.BytesIO(pdf_bytes),
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="visionix-report-{rid[:8]}.pdf"'})

def build_report_pdf(r: dict) -> bytes:
    buf = io.BytesIO()
    doc = SimpleDocTemplate(buf, pagesize=A4, leftMargin=0.7*inch, rightMargin=0.7*inch, topMargin=0.6*inch, bottomMargin=0.6*inch)
    styles = getSampleStyleSheet()
    NAVY = colors.HexColor("#050816"); CYAN = colors.HexColor("#00F0FF"); VIOLET = colors.HexColor("#6600FF"); WHITE = colors.white
    title_st = ParagraphStyle("t", parent=styles["Heading1"], textColor=CYAN, alignment=TA_LEFT, fontSize=24, leading=28, spaceAfter=4)
    sub_st = ParagraphStyle("s", parent=styles["Normal"], textColor=colors.HexColor("#94a3b8"), fontSize=10, leading=14, spaceAfter=14)
    h2 = ParagraphStyle("h2", parent=styles["Heading2"], textColor=CYAN, fontSize=14, leading=18, spaceBefore=12, spaceAfter=6)
    body = ParagraphStyle("b", parent=styles["Normal"], textColor=colors.HexColor("#1e293b"), fontSize=10.5, leading=15)
    bullet = ParagraphStyle("bul", parent=body, leftIndent=14, bulletIndent=2)

    flow = []
    flow.append(Paragraph("VISIONIX EVALUATOR", title_st))
    flow.append(Paragraph("AI Trainer Intelligence Report", sub_st))

    meta = [
        ["Trainer", r.get("trainer_name","")],
        ["Session", r.get("title","")],
        ["Topic", r.get("topic","") or "—"],
        ["Duration", f"{r.get('duration_minutes',0)} min"],
        ["Generated", r.get("created_at","")[:19].replace("T"," ")],
        ["Report ID", r.get("id","")[:8]],
    ]
    tbl = Table(meta, colWidths=[1.4*inch, 4.6*inch])
    tbl.setStyle(TableStyle([
        ("BACKGROUND",(0,0),(0,-1), NAVY),
        ("TEXTCOLOR",(0,0),(0,-1), CYAN),
        ("BACKGROUND",(1,0),(1,-1), colors.HexColor("#0A0D1F")),
        ("TEXTCOLOR",(1,0),(1,-1), WHITE),
        ("FONTNAME",(0,0),(-1,-1), "Helvetica"),
        ("FONTSIZE",(0,0),(-1,-1), 9.5),
        ("BOTTOMPADDING",(0,0),(-1,-1), 8),
        ("TOPPADDING",(0,0),(-1,-1), 8),
        ("LEFTPADDING",(0,0),(-1,-1), 10),
        ("LINEBELOW",(0,0),(-1,-1), 0.3, colors.HexColor("#1e293b")),
    ]))
    flow.append(tbl)

    flow.append(Paragraph("Executive Summary", h2))
    flow.append(Paragraph(r.get("summary","—"), body))

    scores = r.get("scores", {}) or {}
    if scores:
        flow.append(Paragraph("Performance Scores", h2))
        rows = [["Metric","Score","/100"]]
        for k in ["overall","confidence","engagement","communication","clarity","pacing","empathy","adaptability"]:
            if k in scores:
                v = int(float(scores.get(k, 0) or 0))
                bar = "█" * (v // 5) + "░" * (20 - v // 5)
                rows.append([k.capitalize(), bar, str(v)])
        score_tbl = Table(rows, colWidths=[1.4*inch, 3.6*inch, 0.6*inch])
        score_tbl.setStyle(TableStyle([
            ("BACKGROUND",(0,0),(-1,0), NAVY),
            ("TEXTCOLOR",(0,0),(-1,0), CYAN),
            ("TEXTCOLOR",(1,1),(1,-1), VIOLET),
            ("FONTNAME",(0,0),(-1,-1), "Helvetica"),
            ("FONTNAME",(1,1),(1,-1), "Courier"),
            ("FONTSIZE",(0,0),(-1,-1), 10),
            ("BOTTOMPADDING",(0,0),(-1,-1), 6),
            ("TOPPADDING",(0,0),(-1,-1), 6),
            ("ROWBACKGROUNDS",(0,1),(-1,-1), [colors.HexColor("#f8fafc"), colors.white]),
        ]))
        flow.append(score_tbl)

    def bullet_section(title, items):
        if not items: return
        flow.append(Paragraph(title, h2))
        for it in items:
            flow.append(Paragraph(f"• {it}", bullet))

    bullet_section("Strengths", r.get("strengths", []))
    bullet_section("Areas for Improvement", r.get("weaknesses", []))
    bullet_section("AI Recommendations", r.get("recommendations", []))
    bullet_section("Session Highlights", r.get("highlights", []))

    flow.append(PageBreak())
    flow.append(Paragraph("Transcript Preview", h2))
    flow.append(Paragraph((r.get("transcript_preview","") or "—").replace("\n","<br/>"), body))

    doc.build(flow)
    return buf.getvalue()

# ============================================================
# Dashboard & Trainer DNA
# ============================================================
@api.get("/dashboard")
async def dashboard(user=Depends(current_user)):
    sessions = await db.sessions.find({"owner_id": user["id"]}, {"_id": 0, "transcript": 0}).sort("started_at", -1).to_list(200)
    reports = await db.reports.find({"owner_id": user["id"]}, {"_id": 0}).sort("created_at", -1).to_list(200)
    total_sessions = len(sessions)
    completed = [s for s in sessions if s.get("status") == "completed"]
    minutes = sum(int(s.get("duration_minutes", 0) or 0) for s in sessions)
    overall_scores = [int(float((r.get("scores") or {}).get("overall", 0) or 0)) for r in reports]
    avg_score = round(sum(overall_scores)/len(overall_scores), 1) if overall_scores else 0
    return {
        "stats": {
            "total_sessions": total_sessions,
            "completed_sessions": len(completed),
            "hours_analyzed": round(minutes / 60, 1),
            "average_score": avg_score,
            "reports_count": len(reports),
        },
        "recent_sessions": sessions[:6],
        "recent_reports": reports[:6],
    }

@api.get("/trainer-dna")
async def trainer_dna(user=Depends(current_user)):
    reports = await db.reports.find({"owner_id": user["id"]}, {"_id": 0}).to_list(500)
    dims = ["confidence","engagement","communication","clarity","pacing","empathy","adaptability"]
    if not reports:
        return {"dna": {d: 0 for d in dims}, "history": [], "count": 0}
    dna = {}
    for d in dims:
        vals = [float((r.get("scores") or {}).get(d, 0) or 0) for r in reports]
        dna[d] = round(sum(vals)/len(vals), 1) if vals else 0
    history = [{"date": r.get("created_at","")[:10], "overall": int(float((r.get("scores") or {}).get("overall",0) or 0)), "title": r.get("title","")} for r in sorted(reports, key=lambda x: x.get("created_at",""))]
    return {"dna": dna, "history": history, "count": len(reports)}

# ============================================================
# Settings
# ============================================================
class SettingsReq(BaseModel):
    name: Optional[str] = None

@api.patch("/settings")
async def update_settings(req: SettingsReq, user=Depends(current_user)):
    upd = {}
    if req.name: upd["name"] = req.name
    if upd:
        await db.users.update_one({"id": user["id"]}, {"$set": upd})
    u = await db.users.find_one({"id": user["id"]}, {"_id": 0, "password": 0})
    return u

# ============================================================
# Health
# ============================================================
@api.get("/")
async def root():
    return {"service": "Visionix Evaluator", "status": "ok"}

app.include_router(api)
app.add_middleware(CORSMiddleware, allow_credentials=True, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])

@app.on_event("shutdown")
async def shutdown():
    client.close()
