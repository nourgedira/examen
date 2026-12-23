
import { useEffect, useState } from "react";
import { Answer, api } from "../api";
import { AnswerCard } from "../components";

export default function History() {
  const [items, setItems] = useState<Answer[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  // Charger l'historique
  const load = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await api.history();

      // Vérifier le format retourné par le backend
      let conversations: Answer[] = [];

      if (Array.isArray(data)) {
        conversations = data;
      } else if (Array.isArray(data?.conversations)) {
        conversations = data.conversations;
      } else if (Array.isArray(data?.items)) {
        conversations = data.items;
      } else {
        console.error("Format historique incorrect :", data);
        conversations = [];
      }

      setItems(conversations);

    } catch (e: any) {
      console.error("Erreur historique :", e);
      setError(e.message || "Impossible de charger l'historique.");
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  // Supprimer une conversation
  async function remove(id: number) {
    try {
      await api.deleteMessage(id);
      await load();
    } catch (e: any) {
      setError(e.message || "Erreur lors de la suppression.");
    }
  }

  return (
    <>
      <h2>Historique</h2>

      {error && <p className="error">{error}</p>}

      {loading ? (
        <p className="muted">Chargement de l'historique...</p>
      ) : items.length === 0 ? (
        <p className="muted">
          Aucune question pour le moment.
        </p>
      ) : (
        items.map((a) => (
          <div key={a.id}>
            <div className="muted row">
              {a.created_at
                ? new Date(a.created_at).toLocaleString("fr-FR")
                : "Date inconnue"}

              <span className="spacer" />

              <button
                className="danger"
                onClick={() => remove(a.id)}
              >
                Supprimer
              </button>
            </div>

            <AnswerCard a={a} />
          </div>
        ))
      )}
    </>
  );
}
