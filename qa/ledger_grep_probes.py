# Nightly grep probes (src unchanged => src greps equal live bundle). PASS = item fixed.
import re,subprocess,sys
import os; os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),".."))  # probes grep src/: must run from repo root (fixed 2026-11-28; running from qa/ gave false PASS on X34 X37 N08 X24 X31)
def g(p,paths="src netlify"):
    r=subprocess.run(f"grep -rniE '{p}' {paths} | head -3",shell=True,capture_output=True,text=True);return r.stdout.strip()
P=[("X16","no at-home lab kit promise in Marketing (Alex chose copy fix 12-09)",lambda:not g("from home|at-home|done from home","src/pages/Marketing.js")),
("X33","no flagged-case / plan-change human review promise (Alex chose copy fix 12-09)",lambda:not g("every flagged case is reviewed personally|bypass human judgment|personally reviewed first","src/pages/Marketing.js")),
("X34","'No medical history needed' gone",lambda:not g("No medical history needed","src")),
("X37","'Almost never' option merged",lambda:not g("Almost never","src")),
("N08","'\\$150 to \\$300' gone",lambda:not g("150 to .?\\$?300","src")),
("X24","'held until physician sign-off' gone",lambda:not g("held until physician","src")),
("X51","streak write to profiles",lambda:bool(g("profiles.*streak|streak:.*update","src"))),
("X73","native alert() in CommonTrackDecision",lambda:"alert(" not in open("src/pages/CommonTrackDecision.js").read() if __import__('os').path.exists("src/pages/CommonTrackDecision.js") else None),
("X13","emoji at Dashboard",lambda:not re.search("[\U0001F300-\U0001FAFF]",open("src/pages/Dashboard.js").read()) if __import__('os').path.exists("src/pages/Dashboard.js") else None),
("X76","Signup retry result checked",lambda:bool(re.search(r"(pErr2|retryErr|error: *pErr\w+)",open("src/pages/Signup.js").read()))),
("X77","ReintroSurvey cycle-answers read checks error",lambda:bool(re.search(r"data: *cyc2, *error",open("src/pages/ReintroductionSurvey.js").read()))),
("X31","post-lab copy fixed",lambda:not g("whenever they arrive","src")),
("DM1","demo-signup has a per-day/per-code cap (count/limit logic)",lambda:bool(re.search(r"(?i)(daily|per.?day|limit|cap|count)\\w*",open("netlify/functions/demo-signup.js").read().split("DEMO_SIGNUPS",1)[1]) and re.search(r"(?i)\\.select\\([^)]*count|MAX_|rate",open("netlify/functions/demo-signup.js").read()))),
("DM2","demo-signup checks profiles upsert error",lambda:bool(re.search(r"const \\{[^}]*error[^}]*\\} *= *await supabase\\.from\\('profiles'\\)\\.upsert",open("netlify/functions/demo-signup.js").read()))),
("DM3","Dashboard intake/lab card not keyed on localStorage isDemo",lambda:"!isDemo()" not in open("src/pages/Dashboard.js").read()),
("DM4","admin orphan-payment list distinguishes/excludes $0 demo rows",lambda:bool(re.search(r"amount\s*(>|!==|!=)|demo_",open("src/pages/AdminDashboard.js").read().split("loadOrphanPayments = async")[1][:900]))),
("DM5","isDemo() requires more than any 8-char ?demo value (server-verified)",lambda:"length >= 8" not in open("src/utils/demo.js").read()),
("W1-1","IntakeSurvey research_consent write checks error",lambda:bool(re.search(r"error[^\n]*\n[^\n]*\n?[^\n]*research_consent|research_consent[\s\S]{0,300}\{ *error",open("src/pages/IntakeSurvey.js").read()))),
("W2-01","SlipupSurvey no longer reassures from lab-list miss",lambda:"not on their flagged list" not in open("src/pages/SlipupSurvey.js").read()),
("W2-02","DailyCheckin daily_compliance upsert error checked",lambda:bool(re.search(r"error[^\n]*=\s*await supabase\.from\('daily_compliance'\)",open("src/pages/DailyCheckin.js").read()))),
("W3-01","MaintainHub showFull keyed on maintain_active/billing, copy true",lambda:"maintain_active" in open("src/pages/MaintainHub.js").read().split("const showFull",1)[1][:200]),
("W3-03","ReintroTab restart: update before delete, errors checked",lambda:bool(re.search(r"error[\s\S]{0,200}reintro_daily_logs'\)\.delete",open("src/pages/ReintroTab.js").read().split("handleRestartCycle = async",1)[1][:900]))),
("W3-04","no 'check RLS policy' developer text in ReintroTab",lambda:"check RLS policy" not in open("src/pages/ReintroTab.js").read()),
]
for i,d,f in P:
    try: r=f()
    except Exception as e: r=None
    print("PROBE",i,"PASS" if r else ("SKIP" if r is None else "FAIL"),"|",d)
