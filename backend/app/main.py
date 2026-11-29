import os, json, hmac, hashlib, secrets
from pathlib import Path
from typing import Optional, List, Dict
from fastapi import FastAPI, Depends, Header, HTTPException, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parents[1] / ".env")

from . import core, llm, extras
from .data import ROLES

app = FastAPI(title="AVEORA API", version="1.0")
origins = [o.strip() for o in os.getenv("ALLOWED_ORIGINS", "http://localhost:5173").split(",") if o.strip()]
app.add_middleware(CORSMiddleware, allow_origins=origins, allow_origin_regex=r"https://.*\.netlify\.app", allow_credentials=True, allow_methods=["*"], allow_headers=["*"])

# ---- tiny JSON persistence (swap for MongoDB/Postgres later) ----
DB_PATH = os.getenv("DATA_PATH", "./data/db.json"); SECRET = os.getenv("JWT_SECRET", "dev-secret")
DB: Dict = {"users": {}}
try:
    DB = json.load(open(DB_PATH))
except Exception:
    pass
def save():
    try:
        os.makedirs(os.path.dirname(DB_PATH) or ".", exist_ok=True); json.dump(DB, open(DB_PATH, "w"))
    except Exception as e: print("save failed", e)

def sign(uid): return f"{uid}.{hmac.new(SECRET.encode(), uid.encode(), hashlib.sha256).hexdigest()[:32]}"
def hash_pw(p, salt=""): return hashlib.pbkdf2_hmac("sha256", p.encode(), (SECRET + salt).encode(), 100_000).hex()
def auth(authorization: Optional[str] = Header(None)):
    try:
        uid, sig = (authorization or "").replace("Bearer ", "").split(".")
        if not hmac.compare_digest(sign(uid).split(".")[1], sig): raise ValueError
        return DB["users"][uid]
    except Exception:
        raise HTTPException(401, "Please sign in (or use the demo)")

class Cred(BaseModel): email: str; password: str; name: Optional[str] = "Student"
class Profile(BaseModel):
    name: Optional[str] = None; year: Optional[str] = None; education: Optional[str] = None; hours_per_week: Optional[int] = None; timeline_weeks: Optional[int] = None; branch: Optional[str] = None
    interests: Optional[List[str]] = None; target_role: Optional[str] = None; target_roles: Optional[List[str]] = None; github: Optional[str] = None
class Text(BaseModel): text: str; include_summary: bool = False
class Gh(BaseModel): username: str
class Skill(BaseModel): skill: str
class Ans(BaseModel): skill: str; answer: str
class SimIn(BaseModel): role: str; answer: str
class Sub(BaseModel): submission: str = ""
class Msg(BaseModel): message: str
class Weeks(BaseModel): weeks: Optional[int] = None
class Q(BaseModel): question: str; answer: str
class Refresh(BaseModel): role: str; skills: Dict[str, int]

@app.get("/api/health")
def health(): return {"ok": True, "ai": "live" if llm.live() else "demo", "roles": len(ROLES)}

# ---- auth ----
@app.post("/api/auth/demo")
def demo():
    u = core.seed_demo(core.new_user("Aarav (Demo)")); DB["users"][u["id"]] = u; save()
    return {"token": sign(u["id"]), "user": u["profile"]}
@app.post("/api/auth/signup")
def signup(c: Cred):
    if any(x.get("email") == c.email for x in DB["users"].values()): raise HTTPException(400, "Email already registered")
    u = core.new_user(c.name, c.email); u["salt"] = secrets.token_hex(8); u["pw"] = hash_pw(c.password, u["salt"]); DB["users"][u["id"]] = u; save()
    return {"token": sign(u["id"]), "user": u["profile"]}
@app.post("/api/auth/login")
def login(c: Cred):
    u = next((x for x in DB["users"].values() if x.get("email") == c.email and x.get("pw") == hash_pw(c.password, x.get("salt", ""))), None)
    if not u: raise HTTPException(401, "Wrong email or password")
    return {"token": sign(u["id"]), "user": u["profile"]}
@app.get("/api/auth/me")
def me(u=Depends(auth)): return {"profile": u["profile"], "claimed": u["claimed"], "week": u["week"], "ai": "live" if llm.live() else "demo", "has_roadmap": bool(u["roadmap"])}

# ---- profile ----
@app.put("/api/profile")
def put_profile(p: Profile, u=Depends(auth)):
    u["profile"].update({k: v for k, v in p.model_dump().items() if v is not None}); save(); return u["profile"]
@app.post("/api/profile/resume")
def resume(t: Text, u=Depends(auth)):
    sk = core.extract_skills(t.text); core.add_claimed(u, sk)
    summary = core.summarize_resume(t.text, sk) if t.include_summary else None
    if summary: u["profile"]["resume_summary"] = summary
    save(); return {"skills": sk, "claimed": u["claimed"], "summary": summary}
@app.post("/api/profile/resume/file")
def resume_file(file: UploadFile = File(...), u=Depends(auth)):
    raw = file.file.read()
    if len(raw) > 5_000_000: raise HTTPException(413, "File too large (max 5 MB)")
    try:
        if (file.filename or "").lower().endswith(".pdf"):
            import io; from pypdf import PdfReader
            text = "\n".join((pg.extract_text() or "") for pg in PdfReader(io.BytesIO(raw)).pages)
        else: text = raw.decode("utf-8", "ignore")
    except Exception: raise HTTPException(400, "Could not read that file. Paste the text instead.")
    if len(text.strip()) < 20: raise HTTPException(400, "No readable text found (scanned PDF?). Paste the text instead.")
    sk = core.extract_skills(text); core.add_claimed(u, sk)
    summary = core.summarize_resume(text, sk); u["profile"]["resume_summary"] = summary
    save(); return {"skills": sk, "claimed": u["claimed"], "chars": len(text), "summary": summary}
@app.post("/api/profile/github")
def github(g: Gh, u=Depends(auth)):
    r = core.github_skills(g.username)
    if r["ok"]: core.add_claimed(u, r["skills"]); u["profile"]["github"] = g.username; save()
    return r

# ---- discovery / skills / market ----
@app.get("/api/careers/recommend")
def recommend(u=Depends(auth)):
    roles = core.recommend(u); save(); return {"roles": roles}
@app.get("/api/skills/graph")
def graph(u=Depends(auth)):
    skills = core.skill_map(u); save(); return {"skills": skills, "role": u["profile"].get("target_role")}
@app.post("/api/skills/verify/start")
def v_start(s: Skill, u=Depends(auth)): r = core.verify_start(u, s.skill); save(); return r
@app.post("/api/skills/verify/answer")
def v_answer(a: Ans, u=Depends(auth)): r = core.verify_answer(u, a.skill, a.answer); core.compute_readiness(u, record=False); save(); return r
@app.get("/api/market/roles")
def roles(): return {"roles": list(core.MARKET.keys())}
@app.get("/api/market/gap")
def market_gap(role: Optional[str] = None, u=Depends(auth)):
    if role and role not in core.MARKET: raise HTTPException(404, "Unknown role")
    g = core.gap(u, role); g["insight"] = extras.gap_insight(u, g); save(); return g
@app.post("/api/market/refresh")
def refresh(r: Refresh, x_webhook_secret: Optional[str] = Header(None)):
    if x_webhook_secret != os.getenv("WEBHOOK_SECRET", "change-me-too"): raise HTTPException(403, "bad secret")
    core.MARKET.setdefault(r.role, {}).update({k: max(1, min(10, v)) for k, v in r.skills.items()}); return {"ok": True, "role": r.role}

# ---- simulator ----
@app.get("/api/simulator/tasks")
def sim_tasks(role: str, u=Depends(auth)):
    task = core.sim_task(role, u); save(); return {"role": role, **task, "last_score": u["sim"].get(role)}
@app.post("/api/simulator/submit")
def sim_submit(s: SimIn, u=Depends(auth)): r = core.sim_submit(u, s.role, s.answer); core.compute_readiness(u); save(); return r

# ---- roadmap & readiness ----
@app.post("/api/roadmap/generate")
def rm_gen(w: Weeks, u=Depends(auth)): r = core.roadmap_generate(u, w.weeks); save(); return {"roadmap": r, "week": u["week"], "timeline": extras.timeline(r)}
@app.get("/api/roadmap")
def rm_get(u=Depends(auth)): return {"roadmap": u["roadmap"], "week": u["week"], "timeline": extras.timeline(u["roadmap"])}
@app.patch("/api/roadmap/task/{tid}")
def rm_toggle(tid: str, u=Depends(auth)):
    for w in u["roadmap"]:
        for t in w["tasks"]:
            if t["id"] == tid: t["done"] = not t["done"]
    core.compute_readiness(u); save(); return {"roadmap": u["roadmap"], "readiness": u["readiness"]}
@app.post("/api/roadmap/task/{tid}/submit")
def rm_submit(tid: str, s: Sub, u=Depends(auth)): r = core.task_submit(u, tid, s.submission); save(); return {**r, "roadmap": u["roadmap"]}
@app.get("/api/readiness")
def readiness(u=Depends(auth)): return {**(u["readiness"] or core.compute_readiness(u)), "week": u["week"]}
@app.get("/api/readiness/history")
def history(u=Depends(auth)): return {"history": u["history"]}

# ---- automation (n8n) ----
@app.post("/api/automation/simulate-week")
def sim_week(u=Depends(auth)): r = core.weekly_checkin(u); save(); return {**r, "roadmap": u["roadmap"]}
@app.post("/api/automation/weekly-checkin")
def weekly(x_webhook_secret: Optional[str] = Header(None)):
    if x_webhook_secret != os.getenv("WEBHOOK_SECRET", "change-me-too"): raise HTTPException(403, "bad secret")
    out = [{"user": u["profile"].get("name"), **core.weekly_checkin(u)} for u in DB["users"].values() if u["roadmap"]]; save(); return {"processed": len(out), "results": out}

# ---- projects / interview prep / guidance ----
@app.get("/api/projects")
def projects(u=Depends(auth)):
    result = extras.projects(u); save(); return result
@app.get("/api/interview/questions")
def iv_q(u=Depends(auth)):
    questions = extras.interview_questions(u); save(); return {"questions": questions}
@app.post("/api/interview/feedback")
def iv_fb(q: Q, u=Depends(auth)): return extras.interview_feedback(u, q.question, q.answer)
@app.get("/api/guidance")
def guide(u=Depends(auth)):
    result = extras.guidance(u); save(); return result

# ---- unique features ----
@app.get("/api/forecast")
def forecast(u=Depends(auth)): return extras.forecast(u)
@app.get("/api/badges")
def badges(u=Depends(auth)): return extras.badges(u)
@app.post("/api/jobs/match")
def job_match(t: Text, u=Depends(auth)):
    r = extras.job_match(u, t.text)
    if "error" in r: raise HTTPException(400, r["error"])
    return r

# ---- coach / notifications / report ----
@app.get("/api/notifications")
def notes(u=Depends(auth)): return {"notifications": u["notifications"][:20]}
@app.post("/api/coach/chat")
def chat(m: Msg, u=Depends(auth)): return core.coach(u, m.message)
@app.get("/api/report")
def rep(u=Depends(auth)): return core.report(u)
