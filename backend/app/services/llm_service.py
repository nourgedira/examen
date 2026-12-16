import httpx

from app.core.config import settings


class LLMError(Exception):
    """LLM indisponible, mal configuré ou en erreur."""


def complete(system: str, user: str, max_tokens: int = 1000, temperature: float = 0.0) -> str:
    provider = settings.LLM_PROVIDER.lower()

    if provider == "anthropic":
        if not settings.ANTHROPIC_API_KEY:
            raise LLMError("ANTHROPIC_API_KEY manquante dans le fichier .env")
        try:
            import anthropic

            client = anthropic.Anthropic(api_key=settings.ANTHROPIC_API_KEY, timeout=60)
            message = client.messages.create(
                model=settings.LLM_MODEL,
                max_tokens=max_tokens,
                temperature=temperature,
                system=system,
                messages=[{"role": "user", "content": user}],
            )
            return "".join(b.text for b in message.content if b.type == "text")
        except Exception as exc:
            raise LLMError(f"Erreur API Anthropic : {exc}") from exc

    if provider == "ollama":
        try:
            response = httpx.post(
                f"{settings.OLLAMA_URL}/api/chat",
                json={
                    "model": settings.LLM_MODEL,
                    "stream": False,
                    "options": {"temperature": temperature},
                    "messages": [
                        {"role": "system", "content": system},
                        {"role": "user", "content": user},
                    ],
                },
                timeout=180,
            )
            response.raise_for_status()
            return response.json()["message"]["content"]
        except Exception as exc:
            raise LLMError(f"Erreur Ollama : {exc}") from exc

    raise LLMError("Génération désactivée (LLM_PROVIDER=none).")
