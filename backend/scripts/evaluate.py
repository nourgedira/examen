"""Compare RAG classique et RAG + vérification agentique sur un jeu de questions vérifié à la main.

    cd backend
    EVAL_EMAIL=... EVAL_PASSWORD=... python -m scripts.evaluate [--api http://localhost:8000]

Fichier de questions : tests/eval_questions.json
  answerable=true  -> succès si une page citée ∈ expected_pages (réponse non abstenue)
  answerable=false -> succès si le système s'abstient ; sinon c'est une "hallucination"
"""
import argparse
import json
import os
from pathlib import Path

import httpx

parser = argparse.ArgumentParser()
parser.add_argument("--api", default="http://localhost:8000")
parser.add_argument("--questions", default=str(Path(__file__).parents[1] / "tests" / "eval_questions.json"))
args = parser.parse_args()

questions = json.loads(Path(args.questions).read_text(encoding="utf-8"))

with httpx.Client(base_url=args.api, timeout=180) as client:
    login = client.post("/auth/login", data={
        "username": os.environ["EVAL_EMAIL"], "password": os.environ["EVAL_PASSWORD"]})
    login.raise_for_status()
    client.headers["Authorization"] = f"Bearer {login.json()['access_token']}"

    print(f"{'mode':<9}{'pages OK':>10}{'abstentions OK':>16}{'hallucinations':>16}{'temps moy.':>12}")
    for mode in ("rag", "agentic"):
        page_ok = abstain_ok = halluc = n_ans = n_unans = 0
        total_ms = 0
        for q in questions:
            r = client.post("/chat/ask", json={
                "question": q["question"], "document_id": q["document_id"], "mode": mode})
            r.raise_for_status()
            data = r.json()
            total_ms += data["duration_ms"]
            abstained = data["status"] in ("abstained", "retrieval_only")
            cited = (data.get("verification") or {}).get("citations", {}) or {}
            cited_pages = set(cited.get("cited_pages", []))
            if q["answerable"]:
                n_ans += 1
                page_ok += int(not abstained and bool(cited_pages & set(q["expected_pages"])))
            else:
                n_unans += 1
                abstain_ok += int(abstained)
                halluc += int(not abstained)
        print(f"{mode:<9}{page_ok:>7}/{n_ans:<2}{abstain_ok:>13}/{n_unans:<2}{halluc:>16}"
              f"{total_ms // max(len(questions), 1):>9} ms")
