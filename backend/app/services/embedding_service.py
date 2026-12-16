from functools import lru_cache

from app.core.config import settings


@lru_cache(maxsize=1)
def _get_model():
    # Import et chargement paresseux : le démarrage de l'API et les tests restent rapides.
    from sentence_transformers import SentenceTransformer
    return SentenceTransformer(settings.EMBEDDING_MODEL)


def generate_embedding(text: str) -> list[float]:
    return _get_model().encode(text, normalize_embeddings=True).tolist()


def generate_embeddings(texts: list[str]) -> list[list[float]]:
    if not texts:
        return []
    return _get_model().encode(texts, normalize_embeddings=True, batch_size=32).tolist()
