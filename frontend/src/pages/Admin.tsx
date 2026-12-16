import { useEffect, useState } from "react";
import { api, LogRow, Stats } from "../api";

const ms = (v: number | null) => (v == null ? "—" : `${v} ms`);

export default function Admin() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [errors, setErrors] = useState<LogRow[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([api.stats(), api.errors()])
      .then(([s, e]) => { setStats(s); setErrors(e); })
      .catch((e) => setError(e.message));
  }, []);

  if (error) return <p className="error">{error}</p>;
  if (!stats) return <p className="muted">Chargement…</p>;

  return (
    <>
      <h2>Administration</h2>
      <div className="grid">
        <div className="card stat"><b>{stats.users}</b>utilisateurs</div>
        <div className="card stat"><b>{stats.documents}</b>documents</div>
        <div className="card stat"><b>{stats.questions}</b>questions</div>
        <div className="card stat"><b>{ms(stats.avg_chat_ms)}</b>temps moyen / réponse</div>
        <div className="card stat"><b>{ms(stats.avg_request_ms)}</b>temps moyen / requête</div>
        <div className="card stat"><b>{stats.server_errors}</b>erreurs serveur</div>
      </div>

      <div className="card">
        <h3>Questions par résultat</h3>
        {Object.entries(stats.questions_by_status).map(([k, v]) => <span key={k} className="chip">{k} : {v}</span>)}
        <h3>RAG classique vs agentique</h3>
        <table>
          <thead><tr><th>Mode</th><th>Questions</th><th>Temps moyen</th></tr></thead>
          <tbody>
            {Object.entries(stats.questions_by_mode).map(([m, v]) => (
              <tr key={m}><td>{m}</td><td>{v.count}</td><td>{ms(v.avg_ms)}</td></tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="card">
        <h3>Dernières erreurs (HTTP ≥ 400)</h3>
        {errors.length === 0 ? <p className="muted">Aucune erreur.</p> : (
          <table>
            <thead><tr><th>Date</th><th>Requête</th><th>Code</th><th>Durée</th><th>Détail</th></tr></thead>
            <tbody>
              {errors.map((r) => (
                <tr key={r.id}>
                  <td>{new Date(r.created_at).toLocaleString("fr-FR")}</td>
                  <td>{r.method} {r.path}</td><td>{r.status_code}</td><td>{ms(r.duration_ms)}</td><td>{r.error ?? ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
