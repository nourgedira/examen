import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { api, Doc, Keyword, openPdfPage } from "../api";

const size = (b: number) => (b > 1e6 ? `${(b / 1e6).toFixed(1)} Mo` : `${Math.round(b / 1e3)} Ko`);

export default function Documents() {
  const [docs, setDocs] = useState<Doc[]>([]);
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);
  const [openId, setOpenId] = useState<number | null>(null);
  const [summary, setSummary] = useState("");
  const [keywords, setKeywords] = useState<Keyword[]>([]);
  const [busyId, setBusyId] = useState<number | null>(null);
  const input = useRef<HTMLInputElement>(null);

  const load = () => api.documents().then(setDocs).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  async function upload(file?: File) {
    if (!file) return;
    setError(""); setUploading(true);
    try { await api.upload(file); await load(); }
    catch (e) { setError((e as Error).message); }
    finally { setUploading(false); if (input.current) input.current.value = ""; }
  }

  async function remove(d: Doc) {
    if (!confirm(`Supprimer « ${d.filename} » ?`)) return;
    try { await api.deleteDocument(d.id); if (openId === d.id) setOpenId(null); await load(); }
    catch (e) { setError((e as Error).message); }
  }

  async function details(d: Doc) {
    if (openId === d.id) { setOpenId(null); return; }
    setOpenId(d.id); setSummary(""); setKeywords([]); setBusyId(d.id); setError("");
    try {
      setKeywords((await api.keywords(d.id)).keywords);
      setSummary((await api.summary(d.id)).summary);
    } catch (e) { setError((e as Error).message); }
    finally { setBusyId(null); }
  }

  return (
    <>
      <h2>Mes documents</h2>
      <div className="card row">
        <input ref={input} type="file" accept="application/pdf" onChange={(e) => upload(e.target.files?.[0])} disabled={uploading} />
        {uploading && <span className="muted">Analyse et indexation en cours…</span>}
      </div>
      {error && <p className="error">{error}</p>}

      {docs.length === 0 && <p className="muted">Aucun document. Importez un PDF pour commencer.</p>}
      {docs.map((d) => (
        <div key={d.id} className="card">
          <div className="row">
            <div>
              <strong>{d.filename}</strong>
              <div className="muted">{d.total_pages} pages · {size(d.size_bytes)} · {new Date(d.created_at).toLocaleDateString("fr-FR")}</div>
            </div>
            <span className="spacer" />
            <Link to={`/chat?doc=${d.id}`}><button>Poser une question</button></Link>
            <button onClick={() => openPdfPage(d.id, 1)}>Ouvrir</button>
            <button onClick={() => details(d)}>{openId === d.id ? "Masquer" : "Résumé"}</button>
            <button className="danger" onClick={() => remove(d)}>Supprimer</button>
          </div>
          {openId === d.id && (
            <div className="details">
              {busyId === d.id && <p className="muted">Génération du résumé…</p>}
              {keywords.length > 0 && (
                <p>{keywords.map((k) => <span key={k.keyword} className="chip" title={`pages ${k.pages.join(", ")}`}>{k.keyword} ({k.count})</span>)}</p>
              )}
              {summary && <pre className="answer">{summary}</pre>}
            </div>
          )}
        </div>
      ))}
    </>
  );
}
