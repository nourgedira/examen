import { FormEvent, useState } from "react";
import { api } from "../api";
import { useAuth } from "../auth";

export default function Login() {
  const { login } = useAuth();
  const [register, setRegister] = useState(false);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(""); setBusy(true);
    try {
      if (register) await api.register(email, name, password);
      await login(email, password);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="card auth" onSubmit={submit}>
      <h1>MediDoc AI</h1>
      <p className="muted">{register ? "Créer un compte" : "Connexion"}</p>
      {register && <input placeholder="Nom complet" value={name} onChange={(e) => setName(e.target.value)} required minLength={2} />}
      <input type="email" placeholder="E-mail" value={email} onChange={(e) => setEmail(e.target.value)} required />
      <input type="password" placeholder="Mot de passe (8 caractères min.)" value={password}
        onChange={(e) => setPassword(e.target.value)} required minLength={8} />
      {error && <p className="error">{error}</p>}
      <button className="primary" disabled={busy}>{register ? "S'inscrire" : "Se connecter"}</button>
      <button type="button" className="link" onClick={() => { setRegister(!register); setError(""); }}>
        {register ? "J'ai déjà un compte" : "Créer un compte"}
      </button>
    </form>
  );
}
