import { FormEvent, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Answer, api, Doc } from "../api";
import { AnswerCard } from "../components";

export default function Chat() {
  const [params] = useSearchParams();
  const [docs, setDocs] = useState<Doc[]>([]);
  const [docId, setDocId] = useState<number | null>(params.get("doc") ? Number(params.get("doc")) : null);
  const [mode, setMode] = useState<"agentic" | "rag">("agentic");
  const [question, setQuestion] = useState("");
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    api.documents().then((d) => {
      setDocs(d);
      setDocId((cur) => cur ?? d[0]?.id ?? null);
    }).catch((e) => setError(e.message));
  }, []);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!docId || question.trim().length < 3) return;
    setError(""); setBusy(true);
    try {
      const a = await api.ask(question.trim(), docId, mode);
      setAnswers((prev) => [a, ...prev]);
      setQuestion("");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (docs.length === 0 && !error) return <p className="muted">Importez d'abord un document dans l'onglet Documents.</p>;

  return (
    <>
      <h2>Poser une question</h2>
      <form className="card" onSubmit={submit}>
        <div className="row">
          <select value={docId ?? ""} onChange={(e) => setDocId(Number(e.target.value))}>
            {docs.map((d) => <option key={d.id} value={d.id}>{d.filename}</option>)}
          </select>
          <select value={mode} onChange={(e) => setMode(e.target.value as "agentic" | "rag")}>
            <option value="agentic">RAG + vérification agentique</option>
            <option value="rag">RAG classique</option>
          </select>
        </div>
        <textarea rows={3} maxLength={1000} placeholder="Ex. : Quelles complications sont mentionnées dans ce document ?"
          value={question} onChange={(e) => setQuestion(e.target.value)} />
        <button className="primary" disabled={busy || !docId}>{busy ? "Recherche et vérification…" : "Envoyer"}</button>
        {error && <p className="error">{error}</p>}
      </form>
      {answers.map((a) => <AnswerCard key={a.id} a={a} />)}
    </>
  );
}
