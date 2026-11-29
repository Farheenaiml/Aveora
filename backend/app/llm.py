"""Single swappable LLM layer. Returns parsed JSON dict, or None (-> caller uses demo fallback)."""
import os, json, re, httpx

def live() -> bool:
    return bool(os.getenv("LLM_API_KEY"))

def _parse(txt: str):
    txt = re.sub(r"^```(?:json)?|```$", "", txt.strip(), flags=re.M).strip()
    try:
        return json.loads(txt)
    except Exception:
        m = re.search(r"\{.*\}", txt, re.S)
        return json.loads(m.group(0)) if m else None

def chat_json(system: str, user: str, retries: int = 1):
    key = os.getenv("LLM_API_KEY")
    if not key:
        return None
    provider = os.getenv("LLM_PROVIDER", "openai").lower()
    model = os.getenv("LLM_MODEL", "gpt-4o-mini")
    system += "\nRespond with ONLY valid minified JSON. No markdown, no commentary."
    for _ in range(retries + 1):
        try:
            if provider == "anthropic":
                r = httpx.post("https://api.anthropic.com/v1/messages", timeout=60,
                    headers={"x-api-key": key, "anthropic-version": "2023-06-01"},
                    json={"model": model, "max_tokens": 2000, "system": system,
                          "messages": [{"role": "user", "content": user}]})
                r.raise_for_status()
                txt = r.json()["content"][0]["text"]
            else:
                base = os.getenv("LLM_BASE_URL", "https://api.openai.com/v1").rstrip("/")
                r = httpx.post(f"{base}/chat/completions", timeout=60,
                    headers={"Authorization": f"Bearer {key}"},
                    json={"model": model, "temperature": 0.4,
                          "messages": [{"role": "system", "content": system},
                                       {"role": "user", "content": user}]})
                r.raise_for_status()
                txt = r.json()["choices"][0]["message"]["content"]
            out = _parse(txt)
            if isinstance(out, dict):
                return out
        except Exception as e:  # network / parse / quota -> fall back
            print("LLM error:", e)
    return None
