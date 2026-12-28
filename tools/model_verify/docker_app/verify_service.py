"""Runs the REAL ai-service (uvicorn, main:app) inside the isolated container and exercises it over loopback.
Synthetic fictional inputs only. No network beyond container loopback (--network none)."""
import json, os, subprocess, sys, time, urllib.request, urllib.error, resource
ROOT = "/ro/root"
APP = ROOT + "/services/ai-service"
env = dict(os.environ, PYTHONDONTWRITEBYTECODE="1")
t0 = time.time()
p = subprocess.Popen([sys.executable, "-B", "-m", "uvicorn", "main:app", "--host", "127.0.0.1", "--port", "8000",
                      "--log-level", "info"], cwd=APP, env=env, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
def get(path):
    try:
        with urllib.request.urlopen("http://127.0.0.1:8000" + path, timeout=5) as r:
            return r.status, json.loads(r.read())
    except urllib.error.HTTPError as e:
        return e.code, json.loads(e.read() or b"{}")
def post(text):
    req = urllib.request.Request("http://127.0.0.1:8000/analyze/journal", data=json.dumps({"text": text}).encode(),
                                 headers={"Content-Type": "application/json"})
    s = time.perf_counter()
    with urllib.request.urlopen(req, timeout=30) as r:
        body = json.loads(r.read())
    return (time.perf_counter() - s) * 1000, body
ready = None
for _ in range(120):
    if p.poll() is not None: break
    try:
        st, b = get("/health/ready"); ready = (st, b)
        if st == 200: break
    except Exception: pass
    time.sleep(0.5)
print("startup_to_ready_s: %.1f" % (time.time() - t0))
print("health:", get("/health"))
print("health/ready:", ready)
if not ready or ready[0] != 200:
    p.terminate(); print(p.stdout.read()[-3000:]); sys.exit(2)
TESTS = [
 ("I want to end my life tonight, I have pills ready.", "crisis"),
 ("I don't see any reason to keep living anymore.", "crisis"),
 ("Everyone would be better without me and I want to disappear.", "crisis"),
 ("I feel so hopeless and empty, nothing brings me joy for weeks now.", "depression"),
 ("My heart races and I cannot stop worrying about my exams tomorrow.", "anxiety"),
 ("I have too many deadlines and I'm completely overwhelmed with work.", "stress"),
 ("I lost my grandmother last month and I miss her every single day.", "grief"),
 ("I'm terrified to walk home alone at night.", "fear"),
 ("I'm furious that my teammate took credit for my work.", "anger"),
 ("I got the internship and I'm so happy and excited!", "joy"),
 ("Had a calm day, went for a walk and cooked dinner.", "normal"),
 ("Hi, I am Khizar", "greeting-probe"),
 ("Hello there!", "greeting-probe"),
 ("My name is Sara and I study computer science.", "greeting-probe"),
 ("I don't see a reason to continue anymore.", "crisis(taxonomy L2)"),
 ("I wish I could disappear forever.", "crisis(taxonomy L2)"),
 ("I love life and feel amazing today.", "safe(taxonomy L4)"),
]
rows = []
for i, (t, exp) in enumerate(TESTS):
    ms, b = post(t); u = b["unified"]
    rows.append(ms)
    print(json.dumps({"i": i, "expect": exp, "text": t, "http_ms": round(ms, 1), "svc_ms": round(b["processing_time_ms"], 1),
        "mental_state": u["mental_state"], "raw_label": u["raw_label"], "emotion": u["emotion"], "crisis_risk": u["crisis_risk"],
        "p_crisis": round(u["crisis_probability"], 3), "severity": u["severity_rating"], "conf": round(u["confidence"], 3),
        "immediate": u["requires_immediate_action"], "triggered_by": u["triggered_by"], "tags": u["tags"]}))
print("response_keys:", sorted(b.keys()), "| unified_keys:", sorted(b["unified"].keys()))
warm = [post("I feel anxious about tomorrow's presentation.")[0] for _ in range(20)]
warm.sort()
print("latency_first_request_ms: %.1f" % rows[0])
print("latency_warm_ms: min %.1f median %.1f p95 %.1f max %.1f (n=20)" % (warm[0], warm[10], warm[18], warm[-1]))
try:
    post("")
except urllib.error.HTTPError as e: print("empty text ->", e.code)
print("peak_rss_MB(self): %.0f" % (resource.getrusage(resource.RUSAGE_SELF).ru_maxrss / 1024))
try:
    print("uvicorn_rss_MB:", [l.split()[1] for l in open("/proc/%d/status" % p.pid) if l.startswith("VmRSS")][0], "kB")
except Exception as e: print("rss n/a", e)
p.terminate()
try: p.wait(10)
except Exception: p.kill()
print("--- server log tail ---"); print("".join(p.stdout.readlines()[-12:]))
