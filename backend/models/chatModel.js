import { pool } from "../config/db.js";

export async function enregistrer({ userId, documentId, question, reponse, pages, statut, duree }) {
    const conv = await pool.query(
        "INSERT INTO conversations (utilisateur_id, document_id) VALUES ($1, $2) RETURNING id",
        [userId, documentId]
    );
    const { rows } = await pool.query(
        `INSERT INTO messages (conversation_id, question, reponse, pages_sources, statut_verification, duree_ms)
         VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
        [conv.rows[0].id, question, reponse, pages, statut, duree]
    );
    return rows[0];
}

export async function historique(userId, documentId) {
    const { rows } = await pool.query(
        `SELECT m.*, c.document_id FROM messages m
         JOIN conversations c ON c.id = m.conversation_id
         WHERE c.utilisateur_id = $1 AND ($2::int IS NULL OR c.document_id = $2)
         ORDER BY m.cree_le DESC`,
        [userId, documentId]
    );
    return rows;
}

export async function supprimer(id, userId) {
    await pool.query(
        `DELETE FROM messages m USING conversations c
         WHERE m.conversation_id = c.id AND m.id = $1 AND c.utilisateur_id = $2`,
        [id, userId]
    );
}