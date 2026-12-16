from sqlalchemy.orm import Session

from app.models.document import Document
from app.models.document_chunk import DocumentChunk
from app.services.embedding_service import generate_embedding


def _base_query(db: Session, user_id: int, document_id: int | None, *columns):
    query = (
        db.query(DocumentChunk, Document.filename, *columns)
        .join(Document, Document.id == DocumentChunk.document_id)
        .filter(Document.owner_id == user_id)
    )
    if document_id is not None:
        query = query.filter(DocumentChunk.document_id == document_id)
    return query


def retrieve_relevant_chunks(
    question: str,
    db: Session,
    user_id: int,
    document_id: int | None = None,
    top_k: int = 5,
):
    """Recherche sémantique (pgvector, distance cosinus), limitée aux documents de l'utilisateur."""
    question_embedding = generate_embedding(question)
    distance = DocumentChunk.embedding.cosine_distance(question_embedding).label("distance")

    rows = (
        _base_query(db, user_id, document_id, distance)
        .filter(DocumentChunk.embedding.isnot(None))
        .order_by(distance)
        .limit(top_k)
        .all()
    )

    return [
        {
            "chunk_id": chunk.id,
            "document_id": chunk.document_id,
            "filename": filename,
            "page_number": chunk.page_number,
            "content": chunk.content,
            "similarity": round(1 - float(dist), 4),
        }
        for chunk, filename, dist in rows
    ]


def keyword_search(
    query_text: str,
    db: Session,
    user_id: int,
    document_id: int | None = None,
    limit: int = 10,
):
    """Recherche par mot-clé exact (insensible à la casse)."""
    escaped = query_text.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
    rows = (
        _base_query(db, user_id, document_id)
        .filter(DocumentChunk.content.ilike(f"%{escaped}%", escape="\\"))
        .order_by(DocumentChunk.document_id, DocumentChunk.page_number)
        .limit(limit)
        .all()
    )
    return [
        {
            "chunk_id": chunk.id,
            "document_id": chunk.document_id,
            "filename": filename,
            "page_number": chunk.page_number,
            "content": chunk.content,
            "similarity": None,
        }
        for chunk, filename in rows
    ]
