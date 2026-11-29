"""All business logic (framework-free, testable). Every AI step has an LLM path and a demo fallback."""
import hashlib, json, re, os, math, time, uuid, httpx
from urllib.parse import quote
from . import llm
from .data import ROLES, SIM_TASKS, RESOURCE_TERMS, RESOURCES, ROLE_PROJECTS

MARKET = {r: dict(s) for r, s in ROLES.items()}   # Seeded reference priorities; optionally refreshable by n8n
ALL_SKILLS = sorted({s for r in ROLES.values() for s in r})
ALIASES = {"js":"JavaScript","javascript":"JavaScript","node":"Node.js","nodejs":"Node.js","node.js":"Node.js","reactjs":"React","react":"React",
 "ml":"Machine Learning","machine learning":"Machine Learning","html":"HTML/CSS","css":"HTML/CSS","postgres":"SQL","mysql":"SQL","sql":"SQL",
 "tensorflow":"Deep Learning","pytorch":"Deep Learning","deep learning":"Deep Learning","sklearn":"Machine Learning","scikit-learn":"Machine Learning",
 "figma":"Figma","docker":"Docker","git":"Git","github":"Git","linux":"Linux","excel":"Excel","tableau":"Data Visualization","power bi":"Power BI",
 "powerbi":"Power BI","python":"Python","typescript":"TypeScript","rest":"REST APIs","api":"REST APIs","apis":"REST APIs","agile":"Agile","scrum":"Agile",
 "pandas":"Pandas","numpy":"NumPy","statistics":"Statistics","networking":"Networking","cryptography":"Cryptography","jwt":"Authentication","oauth":"Authentication",
 "redis":"Caching","mongodb":"Databases","wireframe":"Wireframing","prototype":"Prototyping","siem":"SIEM","mlops":"MLOps","jest":"Testing","pytest":"Testing"}
GH_LANG = {"JavaScript":"JavaScript","TypeScript":"TypeScript","Python":"Python","HTML":"HTML/CSS","CSS":"HTML/CSS","Jupyter Notebook":"Machine Learning","Dockerfile":"Docker","Shell":"Linux"}

def ai_with_source(system, payload, fallback, validate=lambda o: True):
    try:
        out = llm.chat_json(system, payload)
        if out and validate(out):
            return out, "llm"
    except Exception as e:
        print("ai() failed:", e)
    return fallback(), "fallback"

def ai(system, payload, fallback, validate=lambda o: True):
    return ai_with_source(system, payload, fallback, validate)[0]

def clamp(x, lo=0, hi=100): return max(lo, min(hi, x))

# ---------------- profile & skills ----------------
def extract_skills(text):
    def fb():
        t = text.lower(); found = set(s for s in ALL_SKILLS if s.lower() in t)
        for k, v in ALIASES.items():
            if re.search(r"(?<![a-z0-9])" + re.escape(k) + r"(?![a-z0-9])", t): found.add(v)
        return {"skills": sorted(found)}
    out = ai("Extract the technical and professional skills from this resume text. Prefer names from this list when applicable: "
             + ", ".join(ALL_SKILLS) + '. Output {"skills":["..."]}.', text[:6000], fb, lambda o: isinstance(o.get("skills"), list))
    return [s for s in out["skills"] if isinstance(s, str)][:30]

def summarize_resume(text, skills):
    def fb():
        if skills:
            return {"summary": "The resume mentions skills including " + ", ".join(skills[:8]) + "."}
        return {"summary": "The resume was readable, but no skills from the supported skills list were recognized."}
    out = ai("Write a concise, factual resume summary in 2-3 sentences and no more than 60 words. "
             "Use only facts present in the resume; do not infer experience, seniority, or achievements. "
             'Output {"summary":"..."}', text[:8000], fb,
             lambda o: isinstance(o.get("summary"), str) and bool(o["summary"].strip()) and len(o["summary"]) <= 600)
    return out["summary"].strip()

def add_claimed(u, skills):
    for s in skills:
        if s not in u["claimed"]: u["claimed"].append(s)

def personalized_priorities(u):
    profile = u.get("profile", {})
    roles = list(MARKET)
    for role in [profile.get("target_role"), *(profile.get("target_roles") or [])]:
        if role and role not in roles: roles.append(role)
    context = {
        "profile": {k: profile.get(k) for k in ("year", "education", "branch", "interests", "target_role", "target_roles", "hours_per_week")},
        "resume_summary": profile.get("resume_summary", ""),
        "claimed_skills": sorted(u.get("claimed", [])),
        "verified_skill_levels": {k: v.get("level", 0) for k, v in u.get("verified", {}).items()},
        "role_reference_skills": {role: MARKET.get(role, {}) for role in roles},
    }
    fingerprint = hashlib.sha256(json.dumps(context, sort_keys=True, ensure_ascii=False).encode()).hexdigest()
    cache = u.get("_career_priority_cache")
    now = time.time()
    if cache and cache.get("fingerprint") == fingerprint:
        if cache.get("source") == "llm" or now - cache.get("created_at", 0) < 300:
            return cache["priorities"], cache["source"]

    def fallback():
        return {"priorities": {role: MARKET.get(role, {s: 5 for s in u.get("claimed", [])}) for role in roles}}

    def valid(output):
        priorities = output.get("priorities")
        return isinstance(priorities, dict) and all(
            isinstance(priorities.get(role), dict)
            and len(priorities[role]) >= 3
            and all(isinstance(name, str) and isinstance(value, (int, float)) and 1 <= value <= 10
                    for name, value in priorities[role].items())
            for role in roles
        )

    result, source = ai_with_source(
        "For each listed role, estimate this learner's personalized skill priorities on a 1-10 scale. "
        "Use their profile, resume summary, claimed and verified skills, and the supplied role skill references. "
        "These are learning-priority estimates, NOT live labor-market measurements. Include 5-10 relevant skills per role, "
        "give higher values to important role skills the learner still needs to develop, and use only facts or skills supported by the input. "
        'Output {"priorities":{"Role name":{"Skill name":1}}} with every listed role included.',
        json.dumps({"roles": roles, **context}, ensure_ascii=False),
        fallback,
        valid,
    )
    normalized = {}
    for role in roles:
        values = result["priorities"].get(role, {})
        normalized[role] = {
            name.strip(): max(1, min(10, round(value)))
            for name, value in values.items()
            if isinstance(name, str) and name.strip() and isinstance(value, (int, float))
        }
    u["_career_priority_cache"] = {
        "fingerprint": fingerprint,
        "priorities": normalized,
        "source": source,
        "created_at": now,
    }
    return normalized, source

def github_skills(username):
    try:
        r = httpx.get(f"https://api.github.com/users/{username}/repos?per_page=40&sort=updated", timeout=10)
        r.raise_for_status(); langs, names = {}, []
        for repo in r.json():
            names.append(repo["name"])
            if repo.get("language"): langs[repo["language"]] = langs.get(repo["language"], 0) + 1
        sk = sorted({GH_LANG[l] for l in langs if l in GH_LANG}) + (["Git"] if names else [])
        return {"ok": True, "skills": sk, "repos": names[:8], "languages": langs}
    except Exception as e:
        return {"ok": False, "skills": [], "error": "GitHub lookup failed (rate limit or bad username)"}

def skill_map(u):
    role = u["profile"].get("target_role")
    priorities, source = personalized_priorities(u)
    needed = priorities.get(role, MARKET.get(role, {}))
    names = list(dict.fromkeys(list(u["claimed"]) + list(u["verified"]) + list(needed)))
    out = []
    for s in names:
        v = u["verified"].get(s)
        out.append({"skill": s, "claimed": s in u["claimed"], "verified": bool(v),
                    "level": v["level"] if v else 0, "confidence": v["confidence"] if v else 0,
                    "needed": s in needed, "weight": needed.get(s, 0), "priority_source": source})
    return out

def gap(u, role=None):
    role = role or u["profile"].get("target_role") or "Full-Stack Developer"
    priorities, source = personalized_priorities(u)
    weights = priorities.get(role, MARKET.get(role, {}))
    rows = []
    for s, w in weights.items():
        v = u["verified"].get(s); lvl = v["level"] if v else (30 if s in u["claimed"] else 0)
        rows.append({"skill": s, "weight": w, "level": lvl, "verified": bool(v), "claimed": s in u["claimed"],
                     "gap": round(w * (100 - lvl) / 10, 1)})
    rows.sort(key=lambda r: -r["gap"])
    cover = sum(r["weight"] * r["level"] for r in rows) / max(1, sum(r["weight"] for r in rows))
    return {"role": role, "coverage": round(cover), "gaps": rows, "top3": [r["skill"] for r in rows[:3]],
            "priority_source": source}

def recommend(u):
    interests = " ".join(u["profile"].get("interests", [])).lower(); res = []
    priorities, source = personalized_priorities(u)
    for role, sk in priorities.items():
        tot = sum(sk.values()); score = 0; have = []
        for s, w in sk.items():
            v = u["verified"].get(s); lvl = v["level"] if v else (35 if s in u["claimed"] else 0)
            score += w * lvl
            if lvl: have.append(s)
        cov = score / tot; boost = 12 if any(k and k in role.lower() for k in interests.replace(",", " ").split()) else 0
        if role in u["profile"].get("target_roles", []): boost += 10
        gp = gap(u, role); top_gap = gp["top3"][0]
        role_projects = ROLE_PROJECTS.get(role, ROLE_PROJECTS["Full-Stack Developer"])
        starter = next((p for p in role_projects if any(s in gp["top3"] for s in p[1])), role_projects[0])
        res.append({"role": role, "fit": int(clamp(25 + cov * 0.9 + boost, 0, 98)), "have": have[:4], "top_gap": top_gap, "recommended_skills": [x["skill"] for x in gp["gaps"][:4]],
                    "next_step": f"Start with {top_gap}, then build a project that uses it.",
                    "suggested_action": "Build: " + starter[0],
                    "why": f"Your current evidence covers {', '.join(have[:3]) or 'few role skills'}; prioritize {top_gap}.",
                    "priority_source": source})
    res.sort(key=lambda r: -r["fit"]); res = res[:5]
    out = ai("You are a career coach. For each ranked role, write a warm, honest fit reason and one concrete next action "
             "based only on the learner's profile, resume summary, skill evidence, and largest skill gap. Do not claim live hiring demand. "
             'Output {"recommendations":[{"role":"","why":"","action":""}]}',
             json.dumps({"profile": u["profile"], "claimed_skills": u["claimed"],
                         "verified_skill_levels": {k: v["level"] for k, v in u["verified"].items()},
                         "roles": res}, ensure_ascii=False),
             lambda: {"recommendations": []},
             lambda o: isinstance(o.get("recommendations"), list)
             and all(isinstance(r.get("role"), str) and isinstance(r.get("why"), str)
                     and isinstance(r.get("action"), str) for r in o["recommendations"]))
    for r in res:
        match = next((item for item in out["recommendations"] if item.get("role") == r["role"]), None)
        if match:
            r["why"] = match["why"]
            r["suggested_action"] = match["action"]
    return res

# ---------------- adaptive verification ----------------
DIFF = ["easy", "medium", "hard"]
def _question(skill, diff, prev):
    def fb():
        t = {"easy": f"In 2-3 sentences, what is {skill} and where is it used in real projects?",
             "medium": f"Describe a small project where you would use {skill}. What steps would you take, and what could go wrong?",
             "hard": f"A senior engineer says {skill} is the wrong choice for a production system. Argue for or against, with trade-offs and a concrete example."}
        return {"question": t[diff]}
    return ai(f"Write ONE {diff}-difficulty interview question testing practical ability in {skill}. Avoid repeating earlier questions. "
              'Output {"question":"..."}', str(prev), fb, lambda o: isinstance(o.get("question"), str))["question"]

def verify_start(u, skill):
    u["sessions"][skill] = {"n": 0, "diff": 1, "scores": [], "asked": []}
    q = _question(skill, "medium", []); u["sessions"][skill]["asked"].append(q)
    return {"skill": skill, "step": 1, "total": 3, "difficulty": "medium", "question": q}

def _score(skill, q, a):
    def fb():
        w = len(a.split()); hits = sum(k in a.lower() for k in ["because", "example", "trade", "however", "test", "error", "performance", "scal", "for instance"])
        s = clamp(15 + min(35, w * 1.0) + hits * 5, 0, 90)
        return {"score": int(s), "feedback": "Good depth." if s >= 60 else "Add concrete steps, an example and trade-offs."}
    return ai(f"You grade a student's answer about {skill}. Be strict but fair. 0-100 where 50 = basic working knowledge, 80 = job-ready. "
              'Output {"score":int,"feedback":"one sentence"}', f"Q: {q}\nA: {a}", fb, lambda o: isinstance(o.get("score"), (int, float)))

def verify_answer(u, skill, answer):
    s = u["sessions"].get(skill)
    if not s: return {"error": "start first"}
    r = _score(skill, s["asked"][-1], answer); sc = int(clamp(r["score"])); s["scores"].append(sc); s["n"] += 1
    s["diff"] = clamp(s["diff"] + (1 if sc >= 65 else -1 if sc < 40 else 0), 0, 2)
    if s["n"] >= 3:
        lvl = int(sum(s["scores"]) / len(s["scores"])); prev = u["verified"].get(skill)
        u["verified"][skill] = {"level": lvl, "confidence": 85, "scores": s["scores"]}
        if skill not in u["claimed"]: u["claimed"].append(skill)
        return {"done": True, "score": sc, "feedback": r["feedback"], "level": lvl, "previous": prev["level"] if prev else None}
    q = _question(skill, DIFF[s["diff"]], s["asked"]); s["asked"].append(q)
    return {"done": False, "score": sc, "feedback": r["feedback"], "step": s["n"] + 1, "total": 3, "difficulty": DIFF[s["diff"]], "question": q}

# ---------------- simulator ----------------
def sim_task(role, u=None):
    base = SIM_TASKS.get(role) or SIM_TASKS["Full-Stack Developer"]
    if not u:
        return {**base, "personalization_source": "fallback"}
    priorities, _ = personalized_priorities(u)
    gap_skills = gap(u, role)["top3"] if role in priorities else gap(u)["top3"]
    fingerprint_data = {
        "role": role,
        "profile": u.get("profile", {}),
        "claimed": sorted(u.get("claimed", [])),
        "verified": {k: v.get("level", 0) for k, v in u.get("verified", {}).items()},
        "gaps": gap_skills,
    }
    fingerprint = hashlib.sha256(json.dumps(fingerprint_data, sort_keys=True, ensure_ascii=False).encode()).hexdigest()
    cached = u.setdefault("_sim_task_cache", {}).get(role)
    if cached and cached.get("fingerprint") == fingerprint:
        return cached["task"]

    def valid(output):
        task = output.get("task")
        return isinstance(task, dict) and isinstance(task.get("title"), str) and isinstance(task.get("brief"), str) \
            and isinstance(task.get("keywords"), list) and len(task["keywords"]) >= 3 \
            and all(isinstance(k, str) for k in task["keywords"])

    output, source = ai_with_source(
        f"Create one realistic, safe, role-relevant practice task for a learner targeting {role}. "
        "Adapt the scenario and difficulty to the profile, resume summary, skill evidence and listed skill gaps. "
        "Avoid pretending it is an actual employer task. Return a short title, a clear scenario with numbered deliverables, "
        'and 6-10 lowercase evaluation keywords. Output {"task":{"title":"","brief":"","keywords":[""]}}.',
        json.dumps({"profile": u.get("profile", {}), "claimed_skills": u.get("claimed", []),
                    "verified_skill_levels": {k: v.get("level", 0) for k, v in u.get("verified", {}).items()},
                    "priority_gaps": gap_skills}, ensure_ascii=False),
        lambda: {"task": base}, valid,
    )
    output = output["task"]
    task = {"title": output["title"].strip(), "brief": output["brief"].strip(),
            "keywords": [k.strip().lower() for k in output["keywords"] if k.strip()][:10],
            "personalization_source": source}
    u["_sim_task_cache"][role] = {"fingerprint": fingerprint, "task": task}
    return task

def sim_submit(u, role, answer):
    t = sim_task(role, u)
    def fb():
        hits = [k for k in t["keywords"] if k in answer.lower()]; w = len(answer.split())
        sc = int(clamp(25 + min(35, w * 0.6) + len(hits) * 9))
        return {"score": sc, "strengths": [f"Mentioned {h}" for h in hits[:3]] or ["Clear attempt at the problem"],
                "improve": [k for k in t["keywords"] if k not in hits][:3] or ["Go deeper on trade-offs"],
                "fit": "You engaged well with this kind of problem-solving - a good sign for this role." if sc >= 60 else
                       "This felt like a stretch today. Try the roadmap projects, then retake the simulator."}
    out = ai(f"You evaluate a 'day in the life' task for the role {role}. Task: {t['brief']} Rubric: correctness, depth, trade-offs, communication. "
             'Output {"score":0-100,"strengths":["..",".."],"improve":["..",".."],"fit":"one sentence on role fit/enjoyment"}',
             answer, fb, lambda o: isinstance(o.get("score"), (int, float)) and isinstance(o.get("strengths"), list))
    out["score"] = int(clamp(out["score"])); u["sim"][role] = out["score"]
    return out

# ---------------- roadmap ----------------
def res_objs(skill, items=None):
    out = [{"title": RESOURCES[skill][0], "url": RESOURCES[skill][1]}] if skill in RESOURCES else []
    for t in (items or [f"{skill} crash course", f"{skill} hands-on tutorial"])[:2]:
        if isinstance(t, str): out.append({"title": "Search: " + t, "url": "https://www.google.com/search?q=" + quote(t)})
    return out

def _lvl(u, sk):
    v = u["verified"].get(sk); l = v["level"] if v else (30 if sk in u["claimed"] else 0)
    return "Beginner" if l < 35 else "Intermediate" if l < 65 else "Advanced"

def _roadmap_fallback(u, weeks, focus):
    role = u["profile"].get("target_role", "Full-Stack Developer"); hrs = int(u["profile"].get("hours_per_week") or 8)
    learn = max(2, round(hrs * 0.4)); build = max(3, round(hrs * 0.5)); ship = max(1, hrs - learn - build); wk = []
    for i in range(weeks):
        cap = weeks >= 6 and i == weeks - 1; sk = focus[0] if cap else focus[i % len(focus)]; lvl = _lvl(u, sk)
        title = f"Capstone: end-to-end {role} project" if cap else f"{sk} mini-project #{i+1}"
        brief = (f"Combine your strongest new skills into one end-to-end {role.lower()} project with a live demo." if cap else
                 f"Build a small but real project that uses {sk} end to end ({lvl.lower()} scope). Solve a concrete problem, e.g. a tracker, dashboard or API.")
        wk.append({"week": i + 1, "skill": sk, "level": lvl, "hours": hrs, "goal": "Capstone: ship a portfolio-grade project" if cap else f"Move {sk} from {lvl.lower()} to project-ready",
            "project": {"title": title, "brief": brief, "criteria": ["Works end to end with a README", "At least 3 meaningful features", f"Demonstrates core {sk} concepts", "Pushed to a public GitHub repo"]},
            "resources": res_objs(sk), "portfolio_output": f"GitHub repo + 1-min demo GIF showing {sk} in action",
            "tasks": [{"id": f"w{i+1}t1", "title": f"Learn: {sk} fundamentals (~{learn} hrs)", "done": False},
                      {"id": f"w{i+1}t2", "title": f"Build: {title} (~{build} hrs)", "done": False, "project": True},
                      {"id": f"w{i+1}t3", "title": f"Ship: push to GitHub + write README (~{ship} hr)", "done": False}]})
    return {"weeks": wk}

def roadmap_generate(u, weeks=None):
    weeks = int(max(3, min(12, weeks or u["profile"].get("timeline_weeks") or 6))); hrs = int(u["profile"].get("hours_per_week") or 8)
    g = gap(u); focus = [r["skill"] for r in g["gaps"][:max(3, min(8, weeks))]]
    def valid(o):
        w = o.get("weeks"); return isinstance(w, list) and len(w) == weeks and all(isinstance(x.get("tasks"), list) and isinstance(x.get("project"), dict) for x in w)
    out = ai(f"Create a {weeks}-week project-based learning roadmap for a student targeting {g['role']}. Focus skills in priority order: {focus}. The student has {hrs} hours per week, so size every task to fit; scale difficulty to their current level per skill (verified levels given in the profile). "
             'Output {"weeks":[{"week":1,"skill":"","goal":"","project":{"title":"","brief":"","criteria":["",""]},"resources":["search terms only, no URLs"],'
             '"portfolio_output":"","tasks":[{"title":""}]}]}. Each week must have 3 tasks, one being the project build.',
             json.dumps({"profile": u["profile"], "claimed_skills": u["claimed"],
                         "verified_skill_levels": {k: v["level"] for k, v in u["verified"].items()},
                         "priority_gaps": focus}, ensure_ascii=False), lambda: _roadmap_fallback(u, weeks, focus), valid)
    for i, w in enumerate(out["weeks"]):
        w["week"] = i + 1; w.setdefault("level", _lvl(u, w.get("skill", ""))); w.setdefault("hours", hrs)
        if not (w.get("resources") and isinstance(w["resources"][0], dict)): w["resources"] = res_objs(w.get("skill", ""), w.get("resources"))
        for j, t in enumerate(w["tasks"]): t["id"] = f"w{i+1}t{j+1}"; t["done"] = False; t["project"] = t.get("project") or j == 1
    u["roadmap"] = out["weeks"]; u["week"] = 1
    compute_readiness(u, record=True); return u["roadmap"]

def task_submit(u, task_id, submission):
    for w in u["roadmap"]:
        for t in w["tasks"]:
            if t["id"] != task_id: continue
            review = {"score": 70, "feedback": "Solid submission. Make sure your README explains setup and what you learned."}
            if t.get("project") and submission:
                def fb():
                    s = int(clamp(40 + min(30, len(submission.split()) * 1.5) + (15 if "github.com" in submission else 0)))
                    return {"score": s, "feedback": "Link detected - add tests and screenshots." if "github" in submission else "Describe what you built and paste your repo link."}
                review = ai(f"You review a student's project submission for the skill {w['skill']}. Brief: {w['project']['brief']}. Criteria: {w['project']['criteria']}. "
                            'Output {"score":0-100,"feedback":"2 sentences, specific"}', submission, fb, lambda o: isinstance(o.get("score"), (int, float)))
            t["done"] = True; t["submission"] = submission
            if t.get("project"):
                v = u["verified"].get(w["skill"]); bump = int(clamp(review["score"]) / 10)
                if v: v["level"] = int(clamp(v["level"] + bump))
                else: u["verified"][w["skill"]] = {"level": 20 + bump * 2, "confidence": 50, "scores": []}
                if w["skill"] not in u["claimed"]: u["claimed"].append(w["skill"])
            compute_readiness(u, record=False); return {"ok": True, "review": review, "readiness": u["readiness"]}
    return {"ok": False}

# ---------------- readiness & weekly loop ----------------
def compute_readiness(u, record=False):
    role = u["profile"].get("target_role", "Full-Stack Developer"); g = gap(u, role)
    tasks = [t for w in u["roadmap"] for t in w["tasks"]]; done = sum(t["done"] for t in tasks)
    projects = done / len(tasks) * 100 if tasks else 0
    cur = [t for w in u["roadmap"] if w["week"] <= u["week"] for t in w["tasks"]]
    consistency = (sum(t["done"] for t in cur) / len(cur) * 100) if cur else 0
    sim = u["sim"].get(role, 0)
    comp = {"skills": round(g["coverage"]), "projects": round(projects), "consistency": round(consistency), "simulator": sim}
    score = round(0.45 * comp["skills"] + 0.25 * comp["projects"] + 0.15 * comp["consistency"] + 0.15 * comp["simulator"])
    tips = sorted([("Verify and improve " + g["top3"][0], 0.45 * (g["gaps"][0]["gap"] * 10 / 10)),
                   ("Finish this week's project tasks", 0.25 * (100 - projects) / 4), ("Take the career simulator for your role", 0.15 * (100 - sim) / 2)], key=lambda x: -x[1])
    u["readiness"] = {"score": score, "components": comp, "next_best": tips[0][0], "role": role}
    if record:
        h = u["history"]
        if h and h[-1]["week"] == u["week"]: h[-1]["score"] = score
        else: h.append({"week": u["week"], "score": score})
    return u["readiness"]

def notify(u, msg, kind="coach"):
    n = {"id": uuid.uuid4().hex[:8], "ts": int(time.time()), "kind": kind, "message": msg}
    u["notifications"].insert(0, n)
    url = os.getenv("N8N_NOTIFY_WEBHOOK_URL")
    if url:
        try: httpx.post(url, json={"user": u["profile"].get("name"), "email": u.get("email"), **n}, timeout=8)
        except Exception as e: print("n8n notify failed", e)
    return n

def weekly_checkin(u):
    if not u["roadmap"]: roadmap_generate(u)
    prev = next((w for w in u["roadmap"] if w["week"] == u["week"]), None)
    frac = sum(t["done"] for t in prev["tasks"]) / len(prev["tasks"]) if prev else 1
    u["week"] = min(len(u["roadmap"]) + 1, u["week"] + 1)
    nxt = next((w for w in u["roadmap"] if w["week"] == u["week"]), None); before = u["readiness"]["score"] if u.get("readiness") else 0
    if nxt and frac < 0.5:
        nxt["tasks"].append({"id": f"w{nxt['week']}tc", "title": f"Catch-up: finish leftover {prev['skill']} tasks (1 hr)", "done": False})
        extra = f" You finished {round(frac*100)}% last week, so I added a catch-up task to week {nxt['week']}."
    else: extra = f" You finished {round(frac*100)}% last week - great pace."
    r = compute_readiness(u, record=True)
    def fb(): return {"message": f"Week {u['week']} check-in: readiness {before} to {r['score']}.{extra} Next best move: {r['next_best']}."}
    out = ai("You are a friendly career coach sending a short weekly check-in (max 45 words). "
             'Output {"message":"..."}', str({"week": u["week"], "before": before, "after": r["score"], "completion": frac, "next": r["next_best"]}),
             fb, lambda o: isinstance(o.get("message"), str))
    notify(u, out["message"]); return {"message": out["message"], "readiness": r, "week": u["week"]}

# ---------------- coach & report ----------------
def coach(u, msg):
    r = u.get("readiness") or compute_readiness(u); g = gap(u); m = msg.lower()
    def fb():
        if "score" in m or "low" in m: t = f"Your readiness is {r['score']}. Skills {r['components']['skills']}, projects {r['components']['projects']}, consistency {r['components']['consistency']}, simulator {r['components']['simulator']}. Biggest lever: {r['next_best']}."
        elif "week" in m or "next" in m or "do" in m:
            w = next((x for x in u["roadmap"] if x["week"] == u["week"]), None)
            t = f"This week: {w['goal']}. Open tasks: " + "; ".join(x["title"] for x in w["tasks"] if not x["done"]) if w else "Generate your roadmap first on the Roadmap page."
        elif "gap" in m or "learn" in m or "skill" in m: t = f"Your top gaps for {g['role']}: {', '.join(g['top3'])}."
        else: t = f"You're at {r['score']}/100 for {g['role']}. Ask me about your score, this week, or your skill gaps."
        return {"reply": t}
    ctx = {"profile": u["profile"], "readiness": r, "top_gaps": g["top3"], "week": u["week"], "sim": u["sim"]}
    return ai("You are AVEORA's AI career coach. Be concise (max 70 words), specific and encouraging but honest. Use only this student context: " + str(ctx) +
              '. Output {"reply":"..."}', msg, fb, lambda o: isinstance(o.get("reply"), str))

def report(u):
    return {"profile": u["profile"], "readiness": compute_readiness(u), "skills": [s for s in skill_map(u) if s["verified"]],
            "projects": [{"week": w["week"], "skill": w["skill"], "title": w["project"]["title"]} for w in u["roadmap"] if any(t.get("project") and t["done"] for t in w["tasks"])],
            "history": u["history"], "simulator": u["sim"], "gaps": gap(u)["top3"]}

# ---------------- users ----------------
def new_user(name="Student", email=None):
    return {"id": uuid.uuid4().hex[:12], "email": email, "profile": {"name": name, "interests": [], "target_roles": []}, "claimed": [], "verified": {},
            "sessions": {}, "sim": {}, "roadmap": [], "week": 1, "history": [], "notifications": [], "readiness": None}

def seed_demo(u):
    u["profile"] = {"name": "Aarav (Demo)", "year": "Final year", "branch": "Computer Science", "interests": ["web", "startups", "full-stack"],
                    "target_role": "Full-Stack Developer", "target_roles": ["Full-Stack Developer", "Backend Developer"], "github": "demo-student",
                    "education": "B.Tech Computer Science", "hours_per_week": 10, "timeline_weeks": 6}
    u["claimed"] = ["JavaScript", "HTML/CSS", "React", "Git", "Python", "SQL", "Node.js", "Docker"]
    for s, l in {"JavaScript": 72, "HTML/CSS": 80, "React": 58, "Git": 65, "Python": 55, "SQL": 40}.items(): u["verified"][s] = {"level": l, "confidence": 85, "scores": [l]}
    u["sim"]["Full-Stack Developer"] = 58
    roadmap_demo = _roadmap_fallback(u, 6, [r["skill"] for r in gap(u)["gaps"][:6]])["weeks"]; u["roadmap"] = roadmap_demo; u["week"] = 3
    for w in u["roadmap"][:2]:
        for t in w["tasks"]: t["done"] = True
    u["roadmap"][2]["tasks"][0]["done"] = True
    u["history"] = []
    compute_readiness(u, record=True)
    notify(u, "Welcome back! You completed Week 2 - readiness is up 8 points. Keep the streak going.", "coach"); return u
