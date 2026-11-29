"""Projects, interview prep, career guidance, gap insight, roadmap timeline."""
import hashlib, json
from . import core
from .data import ROLE_PROJECTS, INTERVIEW_LINKS

def timeline(roadmap):
    n = len(roadmap)
    if not n: return []
    size = -(-n // min(4, n)); rows = []
    for i in range(0, n, size):
        ch = roadmap[i:i + size]; skills = list(dict.fromkeys(w["skill"] for w in ch))
        rows.append({"range": f"Weeks {ch[0]['week']}-{ch[-1]['week']}" if len(ch) > 1 else f"Week {ch[0]['week']}", "focus": ", ".join(skills),
                     "activity": "; ".join(w["project"]["title"] for w in ch)})
    return rows

def _avg(u):
    v = [x["level"] for x in u["verified"].values()]
    return sum(v) / len(v) if v else (30 if u["claimed"] else 0)

def _context_key(u, extra=None):
    context = {
        "profile": u.get("profile", {}),
        "claimed": sorted(u.get("claimed", [])),
        "verified": {k: v.get("level", 0) for k, v in u.get("verified", {}).items()},
        "readiness": (u.get("readiness") or {}).get("score"),
        "extra": extra,
    }
    return hashlib.sha256(json.dumps(context, sort_keys=True, ensure_ascii=False).encode()).hexdigest()

def projects(u):
    role = u["profile"].get("target_role") or "Full-Stack Developer"; g = core.gap(u, role); hrs = int(u["profile"].get("hours_per_week") or 8)
    cache_key = _context_key(u, {"role": role, "gaps": g["top3"], "hours": hrs})
    cached = u.get("_projects_cache")
    if cached and cached.get("key") == cache_key:
        return cached["value"]

    levels, estimates = ["Beginner", "Intermediate", "Advanced"], [12, 24, 40]
    mine = levels[0] if _avg(u) < 35 else levels[1] if _avg(u) < 65 else levels[2]
    templates = ROLE_PROJECTS.get(role, ROLE_PROJECTS["Full-Stack Developer"])
    def fallback():
        return {"projects": [{"title": t, "level": levels[i], "skills": sk, "est_hours": estimates[i],
                              "description": d, "why": f"Builds experience with {', '.join(s for s in sk if s in g['top3']) or sk[0]}.",
                              "features": [f"MVP: {d}", "Add one role-relevant stretch feature", "Deploy it and document setup and results"],
                              "portfolio_value": f"Demonstrates {role}-related skills in a portfolio."}
                             for i, (t, sk, d) in enumerate(templates)]}
    def valid(output):
        projects = output.get("projects")
        return isinstance(projects, list) and len(projects) >= 3 and all(
            isinstance(p, dict) and isinstance(p.get("title"), str) and bool(p["title"].strip())
            and isinstance(p.get("description"), str) and bool(p["description"].strip())
            and isinstance(p.get("skills"), list) and bool(p["skills"]) and all(isinstance(s, str) for s in p["skills"])
            and p.get("level") in levels and isinstance(p.get("est_hours"), (int, float))
            and isinstance(p.get("why"), str) and isinstance(p.get("features"), list)
            and all(isinstance(feature, str) for feature in p["features"])
            and isinstance(p.get("portfolio_value"), str)
            for p in projects[:3]
        )

    generated, generation_source = core.ai_with_source(
        f"Create three distinct portfolio projects for a learner targeting {role}. Personalize topics, skills, scope, and difficulty "
        "to their profile, resume summary, demonstrated skills, available weekly hours, and priority gaps. Provide a sensible number of hours, "
        "three concrete build features, a one-sentence reason tied to their profile, and truthful portfolio value. Do not invent credentials or work history. "
        'Output {"projects":[{"title":"","level":"Beginner|Intermediate|Advanced","skills":[""],"est_hours":12,'
        '"description":"","why":"","features":["","",""],"portfolio_value":""}]}',
        json.dumps({"profile": u["profile"], "claimed_skills": u["claimed"],
                    "verified_skill_levels": {k: v["level"] for k, v in u["verified"].items()},
                    "priority_gaps": g["top3"], "hours_per_week": hrs}, ensure_ascii=False),
        fallback, valid,
    )
    generated = generated["projects"][:3]

    out = []
    for i, project in enumerate(generated):
        skills = list(dict.fromkeys(s.strip() for s in project["skills"] if s.strip()))[:8] or g["top3"]
        level = project.get("level") if project.get("level") in levels else levels[i]
        try:
            est_hours = max(2, min(200, int(project.get("est_hours", estimates[i]))))
        except (TypeError, ValueError, OverflowError):
            est_hours = estimates[i]
        features = [f.strip() for f in project.get("features", []) if isinstance(f, str) and f.strip()][:5]
        if not features: features = [project["description"], "Build one role-relevant stretch feature", "Deploy and document the project"]
        cover = [s for s in skills if s in g["top3"]]
        out.append({"title": project["title"].strip(), "level": level, "skills": skills, "est_hours": est_hours,
                    "weeks": max(1, round(est_hours / hrs)), "description": project["description"].strip(),
                    "fills_gaps": cover, "start_here": False,
                    "why": project.get("why") or (f"Builds evidence in {', '.join(cover)}." if cover else f"Practice skills relevant to {role}."),
                    "features": features, "portfolio_value": project.get("portfolio_value") or f"Demonstrates {role}-related skills in a portfolio."})
    start = min(range(len(out)), key=lambda i: (out[i]["level"] != mine, out[i]["est_hours"]))
    out[start]["start_here"] = True
    result = {"role": role, "level": mine, "projects": out, "priority_source": g["priority_source"],
              "generation_source": generation_source}
    u["_projects_cache"] = {"key": cache_key, "value": result}
    return result

def interview_questions(u):
    role = u["profile"].get("target_role") or "Full-Stack Developer"; g = core.gap(u, role)
    cache_key = _context_key(u, {"role": role, "gaps": g["top3"]})
    cached = u.get("_interview_questions_cache")
    if cached and cached.get("key") == cache_key:
        return cached["value"]
    sk = g["top3"] + [s["skill"] for s in core.skill_map(u) if s["verified"]][:2]
    def fb():
        qs = [{"type": "Intro", "skill": None, "question": f"Tell me about yourself and why you want to become a {role}.", "tip": "Present, past, future: who you are, what you've built, where you're heading."}]
        qs += [{"type": "Technical", "skill": s, "question": f"Explain {s} and describe a project where you used (or would use) it. What trade-offs did you consider?", "tip": "Give one concrete example and name a trade-off."} for s in sk[:4]]
        qs += [{"type": "Behavioural", "skill": None, "question": q, "tip": "Use STAR: Situation, Task, Action, Result."} for q in
               ["Describe a time you were stuck on a hard problem. What did you do?", "Tell me about a project you're proud of and your exact contribution.", "How do you prioritise when you have too much to do?"]]
        return {"questions": qs}
    out = core.ai(f"Write 8 interview questions for a junior {role}: 1 intro, 4 technical on these skills {sk} (tailored to the student's level), 3 behavioural. "
                  'Output {"questions":[{"type":"Intro|Technical|Behavioural","skill":"or null","question":"","tip":"one-line answering tip"}]}',
                  json.dumps({"profile": u["profile"], "claimed_skills": u["claimed"],
                              "verified_skill_levels": {k: v["level"] for k, v in u["verified"].items()},
                              "priority_gaps": g["top3"]}, ensure_ascii=False), fb,
                  lambda o: isinstance(o.get("questions"), list) and len(o["questions"]) >= 5 and all(isinstance(q.get("question"), str) for q in o["questions"]))
    for i, q in enumerate(out["questions"]): q["id"] = i; q.setdefault("type", "Technical"); q.setdefault("tip", "")
    u["_interview_questions_cache"] = {"key": cache_key, "value": out["questions"]}
    return out["questions"]

def interview_feedback(u, question, answer):
    def fb():
        t = answer.lower(); star = [k for k in ["situation", "task", "action", "result", "because", "for example", "learned", "impact", "trade"] if k in t]
        sc = int(core.clamp(20 + min(35, len(answer.split()) * 0.8) + len(star) * 6, 0, 90))
        return {"score": sc, "strengths": [f"Used '{k}' framing" for k in star[:2]] or ["You attempted a structured answer"],
                "improve": ["Add a concrete example with numbers", "End with the result and what you learned"] if sc < 70 else ["Tighten to ~90 seconds"],
                "better_answer_tip": "Open with the headline, give one specific example, quantify the result."}
    return core.ai(f"You are a strict but kind interviewer for a junior {u['profile'].get('target_role', 'tech')} role. Grade the answer 0-100. "
                   'Output {"score":int,"strengths":["",""],"improve":["",""],"better_answer_tip":"one sentence"}',
                   json.dumps({"question": question, "answer": answer, "profile": u["profile"],
                               "verified_skill_levels": {k: v["level"] for k, v in u["verified"].items()}}, ensure_ascii=False), fb,
                   lambda o: isinstance(o.get("score"), (int, float)) and isinstance(o.get("improve"), list))

def guidance(u):
    role = u["profile"].get("target_role") or "Full-Stack Developer"; g = core.gap(u, role); r = u.get("readiness") or core.compute_readiness(u); top = ", ".join(g["top3"])
    cache_key = _context_key(u, {"role": role, "gaps": g["top3"], "score": r["score"]})
    cached = u.get("_guidance_cache")
    if cached and cached.get("key") == cache_key:
        return cached["value"]
    def fallback():
        status = ("Build evidence before applying: focus on " + top + ".") if r["score"] < 40 else \
                 ("You're building readiness: close " + top + " and begin selective applications.") if r["score"] < 65 else \
                 f"Your current evidence suggests you can start applying to {role} roles while continuing interview practice."
        items = [("Resume", f"Highlight projects and skills you can demonstrate for {role}; use only accurate outcomes."),
                 ("Portfolio", f"Pin a project that practices {top} and explain your contribution."),
                 ("Skills", f"Prioritize these profile-specific gaps: {top}."),
                 ("Profile", f"Describe your current direction as {role} and include skills you can discuss confidently."),
                 ("Applications", "Compare each job description with your evidence and tailor your application truthfully."),
                 ("Practice", f"Rehearse examples related to {top}, then retry the weakest interview answers.")]
        return {"status": status, "checklist": [{"title": t, "text": x} for t, x in items]}
    def valid(output):
        checklist = output.get("checklist")
        return isinstance(output.get("status"), str) and isinstance(checklist, list) and len(checklist) >= 4 \
            and all(isinstance(i.get("title"), str) and isinstance(i.get("text"), str) for i in checklist)
    result = core.ai(
        f"Create specific, practical job-search guidance for a learner targeting {role}. Base every recommendation on their actual profile, "
        "resume summary, claimed/verified skills, readiness score, and priority gaps. Do not claim that they have achievements or experience not shown. "
        'Output {"status":"one concise assessment","checklist":[{"title":"","text":""}]} with 5-7 useful items.',
        json.dumps({"profile": u["profile"], "claimed_skills": u["claimed"],
                    "verified_skill_levels": {k: v["level"] for k, v in u["verified"].items()},
                    "priority_gaps": g["top3"], "readiness_score": r["score"]}, ensure_ascii=False),
        fallback, valid,
    )
    result.update({"score": r["score"], "links": INTERVIEW_LINKS})
    u["_guidance_cache"] = {"key": cache_key, "value": result}
    return result

def gap_insight(u, g):
    key = _context_key(u, {"role": g["role"], "gaps": g["top3"], "coverage": g["coverage"]}); cache = u.setdefault("insight_cache", {})
    if key in cache: return cache[key]
    have = [r["skill"] for r in g["gaps"] if r["level"] >= 35][:5]; miss = g["top3"]
    def fb(): return {"existing": ", ".join(have) or "Early stage: no verified skills for this role yet", "gap": ", ".join(miss),
                      "next_step": f"Start with {miss[0]} through a short module, then build a small project using it."}
    out = core.ai("You write a 3-part skill-gap summary for a student. Be specific and encouraging. "
                  'Output {"existing":"strengths in one short sentence","gap":"the key gap in one short sentence","next_step":"one concrete next step"} (all strings).',
                  str({"role": g["role"], "profile": u["profile"], "have": have, "top_gaps": miss, "coverage": g["coverage"]}), fb,
                  lambda o: all(isinstance(o.get(k), str) for k in ("existing", "gap", "next_step")))
    cache[key] = out; return out


# ================= unique features: forecast, gamification, job match =================
import copy

def forecast(u):
    """Predict readiness trajectory under 3 pacing scenarios by simulating the remaining roadmap on a copy."""
    r0 = u.get("readiness") or core.compute_readiness(u); rm = u["roadmap"]
    if not rm: return {"has_roadmap": False, "series": [], "ready_week": {}, "now": r0["score"]}
    cur, n = u["week"], len(rm); pace = max(0.3, min(0.9, (r0["components"]["consistency"] or 60) / 100))
    scen = {"Current pace": pace, "Full plan": 1.0, "Push harder": min(1.0, pace + 0.3)}
    series = [{"label": "Now", **{k: r0["score"] for k in scen}}]; ready = {}
    runs = {}
    for name, frac in scen.items():
        cp = copy.deepcopy(u); pts = []
        for w in range(cur, n + 1):
            wk = rm[w - 1]; ts = cp["roadmap"][w - 1]["tasks"]; k = round(frac * len(ts))
            for t in ts[:k]: t["done"] = True
            if frac >= 0.67:
                v = cp["verified"].get(wk["skill"])
                if v: v["level"] = min(100, v["level"] + int(10 * frac))
                else: cp["verified"][wk["skill"]] = {"level": 20 + int(15 * frac), "confidence": 50, "scores": []}
            cp["week"] = w; pts.append(core.compute_readiness(cp, record=False)["score"])
        runs[name] = pts
        ready[name] = next((cur + i for i, s in enumerate(pts) if s >= 65), None)
    for i, w in enumerate(range(cur, n + 1)): series.append({"label": f"W{w}", **{k: runs[k][i] for k in scen}})
    return {"has_roadmap": True, "series": series, "ready_week": ready, "now": r0["score"], "target": 65, "pace": round(pace * 100)}

TITLES = ["Explorer", "Apprentice", "Builder", "Specialist", "Pro", "Master"]
def badges(u):
    r = u.get("readiness") or core.compute_readiness(u); tasks = [t for w in u["roadmap"] for t in w["tasks"]]
    done = sum(t["done"] for t in tasks); projects = sum(1 for t in tasks if t.get("project") and t["done"]); ver = len(u["verified"])
    fullweeks = sum(1 for w in u["roadmap"] if w["tasks"] and all(t["done"] for t in w["tasks"])); sim = max(u["sim"].values() or [0]); sc = r["score"]
    defs = [("first", "First Step", "Built your profile", bool(u["claimed"]), "🌱"), ("v3", "Proven", "Verified 3 skills", ver >= 3, "🛡️"), ("v6", "Skill Collector", "Verified 6 skills", ver >= 6, "💎"),
            ("p1", "Shipper", "Completed a project", projects >= 1, "🚢"), ("p3", "Builder", "Completed 3 projects", projects >= 3, "🏗️"), ("w2", "On a Roll", "Finished 2 full weeks", fullweeks >= 2, "🔥"),
            ("sim", "Role-Ready Mind", "Scored 70+ in the simulator", sim >= 70, "🧠"), ("s50", "Halfway There", "Readiness 50+", sc >= 50, "🚀"), ("s75", "Interview Ready", "Readiness 75+", sc >= 75, "🏆")]
    xp = ver * 50 + done * 20 + projects * 40 + sum(u["sim"].values()) // 2; lvl = xp // 150
    return {"badges": [{"id": i, "title": t, "desc": d, "earned": bool(e), "icon": ic} for i, t, d, e, ic in defs], "xp": xp, "level": lvl + 1,
            "title": TITLES[min(lvl, len(TITLES) - 1)], "xp_into": xp % 150, "xp_next": 150, "earned": sum(1 for d in defs if d[3])}

def job_match(u, text):
    skills = core.extract_skills(text)
    if len(skills) < 2: return {"error": "I couldn't detect enough skills. Paste the full job description (responsibilities + requirements)."}
    mine = {s["skill"]: s for s in core.skill_map(u)}; rows = []
    for s in skills:
        m = mine.get(s); lvl = m["level"] if m and m["verified"] else (30 if m and m["claimed"] else 0)
        rows.append({"skill": s, "level": lvl, "status": "verified" if m and m["verified"] and lvl >= 50 else "weak" if lvl else "missing"})
    match = round(sum(min(100, r["level"] * 1.3) for r in rows) / len(rows)); missing = [r["skill"] for r in rows if r["level"] < 35]; strong = [r["skill"] for r in rows if r["level"] >= 50]
    verdict = "Strong match: apply now" if match >= 70 else "Stretch: apply after closing the gaps" if match >= 45 else "Not yet: build the missing skills first"
    def fb(): return {"summary": f"You cover {len(strong)} of {len(skills)} required skills with evidence." + (f" Biggest gaps: {', '.join(missing[:3])}." if missing else " No major gaps."),
                      "resume_bullets": [f"Built a project using {s} and shipped it with a public README and demo." for s in (strong[:3] or skills[:3])],
                      "interview_focus": missing[:3] or strong[:3]}
    o = core.ai("You help a student tailor an application to a job post. Given the job's required skills and the student's evidence, write a 2-sentence honest summary, 3 resume bullet ideas "
                "(truthful, built on skills the student actually has, with placeholders like [metric]) and the 3 skills to prepare for the interview. "
                'Output {"summary":"","resume_bullets":["","",""],"interview_focus":["","",""]}', str({"required": rows, "profile": u["profile"]}), fb,
                lambda x: isinstance(x.get("summary"), str) and isinstance(x.get("resume_bullets"), list) and isinstance(x.get("interview_focus"), list))
    return {"match": match, "verdict": verdict, "skills": rows, "missing": missing, "strong": strong, **o}
