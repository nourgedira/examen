import { PROMPT_SYSTEME } from "../prompts/chatPrompt.js";

export function chercherPassages(pages, question, limite = 4) {
    const mots = new Set(question.toLowerCase().match(/\p{L}{3,}/gu) ?? []);
    return pages
        .map((p) => ({
            page: p.num,
            texte: p.text.slice(0, 3000),
            score: [...mots].filter((m) => p.text.toLowerCase().includes(m)).length
        }))
        .filter((p) => p.score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, limite);
}

export async function genererReponse(question, passages) {
    const extraits = passages.map((p) => `[p. ${p.page}]\n${p.texte}`).join("\n\n");

    // Sans clé : on renvoie les extraits, sans génération
    if (!process.env.ANTHROPIC_API_KEY) return extraits.slice(0, 1500);

    const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
            "content-type": "application/json",
            "x-api-key": process.env.ANTHROPIC_API_KEY,
            "anthropic-version": "2023-06-01"
        },
        body: JSON.stringify({
            model: process.env.LLM_MODEL,
            max_tokens: 4000,
            system: PROMPT_SYSTEME,
            messages: [{ role: "user", content: `${extraits}\n\nQuestion : ${question}` }]
        })
    });
    if (!res.ok) throw new Error(`Anthropic ${res.status} : ${await res.text()}`);
    const data = await res.json();
    return data.content.filter((b) => b.type === "text").map((b) => b.text).join("");
}