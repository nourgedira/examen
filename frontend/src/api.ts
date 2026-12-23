const API = import.meta.env.VITE_API_URL ?? "http://localhost:4000/api";

export interface User { id: number; email: string; full_name: string; role: string }
export interface Doc { id: number; filename: string; status: string; total_pages: number; size_bytes: number; created_at: string }
export interface Source { document_id: number; filename: string; page_number: number; similarity: number | null; excerpt: string; cited: boolean }
export interface Claim { claim: string; supported: boolean; page?: number }
export interface Verification {
  report?: { verdict?: string; claims?: Claim[]; issues?: string[]; citations_ok?: boolean } | null;
  citations?: { cited_pages: number[]; invalid_pages: number[] } | null;
  rounds: number;
}
export interface Answer {
  id: number; document_id: number | null; question: string; answer: string; status: string; mode: string;
  sources: Source[] | null; verification: Verification | null; duration_ms: number; created_at: string;
}
export interface Stats {
  users: number; documents: number; questions: number; avg_chat_ms: number | null; avg_request_ms: number | null;
  server_errors: number; questions_by_status: Record<string, number>;
  questions_by_mode: Record<string, { count: number; avg_ms: number | null }>;
}
export interface LogRow { id: number; method: string; path: string; status_code: number; duration_ms: number; error: string | null; created_at: string }
export interface Keyword { keyword: string; count: number; pages: number[] }

let token: string | null = localStorage.getItem("token");
export const getToken = () => token;
export function setToken(t: string | null) {
  token = t;
  if (t) localStorage.setItem("token", t); else localStorage.removeItem("token");
}

async function raw(path: string, options: RequestInit = {}): Promise<Response> {
  const headers = new Headers(options.headers);
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const res = await fetch(API + path, { ...options, headers });
  if (res.status === 401 && path !== "/auth/login") {
    setToken(null);
    window.location.href = "/login";
  }
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    const detail = body?.erreur ?? body?.detail;
    throw new Error(typeof detail === "string" ? detail : detail ? JSON.stringify(detail) : `Erreur ${res.status}`);
  }
  return res;
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  return (await raw(path, options)).json();
}

const json = (body: unknown): RequestInit => ({
  method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
});

type Utilisateur = { id: number; nom: string; email: string; role: string };

const versUser = (u: Utilisateur): User => ({
  id: u.id, email: u.email, full_name: u.nom, role: u.role,
});

type DocumentNode = {
  id: number; titre: string; nom_fichier: string;
  nombre_pages: number | null; taille_octets: number; cree_le: string;
};

const versDoc = (d: DocumentNode): Doc => ({
  id: d.id,
  filename: d.nom_fichier,
  status: "ready",
  total_pages: d.nombre_pages ?? 0,
  size_bytes: d.taille_octets,
  created_at: d.cree_le,
});

export const api = {
  login: async (email: string, password: string) => {
    const data = await request<{ utilisateur: Utilisateur; token: string }>(
      "/auth/login", json({ email, motDePasse: password })
    );
    return { access_token: data.token, user: versUser(data.utilisateur) };
  },
  register: (email: string, full_name: string, password: string) =>
    request("/auth/register", json({ nom: full_name, email, motDePasse: password })),
  me: async () => {
    const data = await request<{ utilisateur: Utilisateur }>("/auth/me");
    return versUser(data.utilisateur);
  },

  documents: async () => {
    const data = await request<{ documents: DocumentNode[] }>("/documents");
    return data.documents.map(versDoc);
  },
  upload: async (file: File) => {
    const form = new FormData();
    form.append("titre", file.name.replace(/\.pdf$/i, ""));
    form.append("fichier", file);
    const data = await request<{ document: DocumentNode }>("/documents", {
      method: "POST", body: form,
    });
    return versDoc(data.document);
  },

  // Routes pas encore vues dans le backend Node
  deleteDocument: (id: number) => request(`/documents/${id}`, { method: "DELETE" }),
  summary: (id: number, refresh = false) =>
    request<{ summary: string }>(`/documents/${id}/summary?refresh=${refresh}`),
  keywords: (id: number) => request<{ keywords: Keyword[] }>(`/documents/${id}/keywords`),

  ask: (question: string, document_id: number, mode: "agentic" | "rag") =>
    request<Answer>("/chat/ask", json({ question, document_id, mode })),
  history: (document_id?: number) =>
    request<Answer[]>(`/chat/history${document_id ? `?document_id=${document_id}` : ""}`),
  deleteMessage: (id: number) => request(`/chat/history/${id}`, { method: "DELETE" }),

  stats: () => request<Stats>("/admin/stats"),
  errors: () => request<LogRow[]>("/admin/errors"),
};

/** Ouvre le PDF à la page citée (le fichier est protégé : on le récupère avec le jeton). */
export async function openPdfPage(documentId: number, page: number) {
  const res = await raw(`/documents/${documentId}/file`);
  const blob = await res.blob();
  window.open(`${URL.createObjectURL(blob)}#page=${page}`, "_blank");
}