import { useEffect, useState } from "react";
import { Answer, api } from "../api";
import { AnswerCard } from "../components";

export default function History() {
  const [items, setItems] = useState<Answer[]>([]);
  const [error, setError] = useState("");

  const load = () => api.history().then(setItems).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  async function remove(id: number) {
    await api.deleteMessage(id).catch((e) => setError(e.message));
    load();
  }

  return (
    <>
      <h2>Historique</h2>
      {error && <p className="error">{error}</p>}
      {items.length === 0 && <p className="muted">Aucune question pour le moment.</p>}
      {items.map((a) => (
        <div key={a.id}>
          <div className="muted row">
            {new Date(a.created_at).toLocaleString("fr-FR")}
            <span className="spacer" />
            <button className="danger" onClick={() => remove(a.id)}>Supprimer</button>
          </div>
          <AnswerCard a={a} />
        </div>
      ))}
    </>
  );
}
