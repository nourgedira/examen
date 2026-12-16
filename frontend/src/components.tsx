import { Answer, openPdfPage } from "./api";

const STATUS: Record<string, [string, string]> = {
  verified: ["Réponse vérifiée", "ok"],
  corrected: ["Réponse corrigée puis vérifiée", "ok"],
  abstained: ["Preuve insuffisante", "warn"],
  unverified: ["Non vérifiée (RAG classique)", "neutral"],
  retrieval_only: ["Passages seuls (LLM indisponible)", "warn"],
};

export function StatusBadge({ status }: { status: string }) {
  const [label, tone] = STATUS[status] ?? [status, "neutral"];
  return <span className={`badge ${tone}`}>{label}</span>;
}

export function AnswerCard({ a }: { a: Answer }) {
  const report = a.verification?.report;
  return (
    <div className="card">
      <div className="row">
        <strong>{a.question}</strong>
        <span className="spacer" />
        <StatusBadge status={a.status} />
      </div>
      <pre className="answer">{a.answer}</pre>

      {a.sources && a.sources.length > 0 && (
        <>
          <h4>Pages sources</h4>
          {a.sources.map((s) => (
            <div key={`${s.document_id}-${s.page_number}`} className={`source ${s.cited ? "cited" : ""}`}>
              <button onClick={() => a.document_id && openPdfPage(s.document_id, s.page_number)}>
                Page {s.page_number}
              </button>
              <span className="muted">
                {s.cited ? "citée · " : ""}{s.similarity != null ? `similarité ${s.similarity}` : ""}
              </span>
              <div className="excerpt">{s.excerpt}…</div>
            </div>
          ))}
        </>
      )}

      {report && (
        <details>
          <summary>Détail de la vérification ({a.verification?.rounds ?? 0} correction(s))</summary>
          <ul>
            {report.claims?.map((c, i) => (
              <li key={i}>{c.supported ? "✓" : "✗"} {c.claim}{c.page ? ` (p. ${c.page})` : ""}</li>
            ))}
            {report.issues?.map((x, i) => <li key={`i${i}`} className="error">⚠ {x}</li>)}
          </ul>
          {a.verification?.citations?.invalid_pages?.length ? (
            <p className="error">Pages citées absentes des passages : {a.verification.citations.invalid_pages.join(", ")}</p>
          ) : null}
        </details>
      )}
      <div className="muted">{a.mode === "agentic" ? "RAG + vérification agentique" : "RAG classique"} · {(a.duration_ms / 1000).toFixed(1)} s</div>
    </div>
  );
}
