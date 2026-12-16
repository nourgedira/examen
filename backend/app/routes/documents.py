import logging
import uuid
from pathlib import Path
from typing import Literal

from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.core.config import UPLOAD_DIR, settings
from app.database.connection import get_db
from app.deps import get_current_user, get_owned_document
from app.models.document import Document
from app.models.document_chunk import DocumentChunk
from app.models.document_page import DocumentPage
from app.models.user import User
from app.schemas.api import DocumentOut
from app.services.chunk_service import split_text_into_chunks
from app.services.embedding_service import generate_embeddings
from app.services.keyword_service import extract_keywords
from app.services.llm_service import LLMError
from app.services.pdf_service import extract_text_from_pdf
from app.services.search_service import keyword_search, retrieve_relevant_chunks
from app.services.summary_service import summarize_document

logger = logging.getLogger("uvicorn.error")

router = APIRouter(prefix="/documents", tags=["Documents"])

MIN_TEXT_CHARS = 50


def _cleanup(path: Path) -> None:
    if path.exists():
        path.unlink()


@router.post("/upload", response_model=DocumentOut, status_code=201)
def upload_document(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    # --- validation du format et de la taille ---
    if not file.filename or not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Seuls les fichiers PDF sont autorisés.")

    header = file.file.read(5)
    file.file.seek(0, 2)
    size = file.file.tell()
    file.file.seek(0)

    if header != b"%PDF-":
        raise HTTPException(status_code=400, detail="Le fichier n'est pas un PDF valide.")
    if size > settings.MAX_UPLOAD_MB * 1024 * 1024:
        raise HTTPException(
            status_code=413,
            detail=f"Fichier trop volumineux (maximum {settings.MAX_UPLOAD_MB} Mo).",
        )

    file_path = UPLOAD_DIR / f"{uuid.uuid4()}.pdf"

    try:
        with open(file_path, "wb") as buffer:
            while block := file.file.read(1024 * 1024):
                buffer.write(block)

        pages = extract_text_from_pdf(str(file_path))
        if sum(len(p["text"].strip()) for p in pages) < MIN_TEXT_CHARS:
            raise HTTPException(
                status_code=422,
                detail="Aucun texte extractible : PDF scanné ? (l'OCR n'est pas encore géré).",
            )

        document = Document(
            owner_id=user.id,
            filename=file.filename,
            file_path=str(file_path),
            status="processed",
            size_bytes=size,
            total_pages=len(pages),
        )
        db.add(document)
        db.flush()

        chunk_rows: list[tuple[int, str]] = []
        for page in pages:
            db.add(DocumentPage(
                document_id=document.id, page_number=page["page"], content=page["text"]
            ))
            for chunk in split_text_into_chunks(
                page["text"], settings.CHUNK_SIZE, settings.CHUNK_OVERLAP
            ):
                chunk_rows.append((page["page"], chunk))

        embeddings = generate_embeddings([text for _, text in chunk_rows])
        for (page_number, text), embedding in zip(chunk_rows, embeddings):
            db.add(DocumentChunk(
                document_id=document.id, page_number=page_number,
                content=text, embedding=embedding,
            ))

        db.commit()
        db.refresh(document)
        return document

    except HTTPException:
        db.rollback()
        _cleanup(file_path)
        raise
    except Exception:
        logger.exception("Erreur pendant l'upload")
        db.rollback()
        _cleanup(file_path)
        raise HTTPException(
            status_code=500, detail="Erreur lors de l'importation ou de l'analyse du PDF."
        )


@router.get("", response_model=list[DocumentOut])
def list_documents(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return (
        db.query(Document)
        .filter(Document.owner_id == user.id)
        .order_by(Document.created_at.desc())
        .all()
    )


# NB : /search doit être déclarée AVANT /{document_id}
@router.get("/search")
def search_documents(
    question: str = Query(..., min_length=2),
    document_id: int | None = None,
    mode: Literal["semantic", "keyword"] = "semantic",
    top_k: int = Query(5, ge=1, le=20),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    if document_id is not None:
        get_owned_document(db, document_id, user)

    if mode == "keyword":
        results = keyword_search(question, db, user.id, document_id, limit=top_k)
    else:
        results = retrieve_relevant_chunks(question, db, user.id, document_id, top_k)

    return {"question": question, "mode": mode, "total_results": len(results), "results": results}


@router.get("/{document_id}", response_model=DocumentOut)
def get_document(
    document_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)
):
    return get_owned_document(db, document_id, user)


@router.get("/{document_id}/pages")
def get_pages(
    document_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)
):
    document = get_owned_document(db, document_id, user)
    pages = (
        db.query(DocumentPage)
        .filter(DocumentPage.document_id == document.id)
        .order_by(DocumentPage.page_number)
        .all()
    )
    return {
        "document_id": document.id,
        "filename": document.filename,
        "total_pages": len(pages),
        "pages": [{"page": p.page_number, "text": p.content} for p in pages],
    }


@router.get("/{document_id}/file")
def download_file(
    document_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)
):
    document = get_owned_document(db, document_id, user)
    path = Path(document.file_path)
    if not path.exists():
        raise HTTPException(status_code=404, detail="Fichier introuvable sur le serveur.")
    return FileResponse(
        path, media_type="application/pdf", filename=document.filename,
        content_disposition_type="inline",
    )


@router.get("/{document_id}/summary")
def get_summary(
    document_id: int,
    refresh: bool = False,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    document = get_owned_document(db, document_id, user)

    if document.summary is None or refresh:
        pages = (
            db.query(DocumentPage.page_number, DocumentPage.content)
            .filter(DocumentPage.document_id == document.id)
            .order_by(DocumentPage.page_number)
            .all()
        )
        try:
            document.summary = summarize_document([(n, t) for n, t in pages])
        except LLMError as exc:
            raise HTTPException(status_code=503, detail=f"Résumé indisponible : {exc}")
        db.commit()

    return {"document_id": document.id, "summary": document.summary}


@router.get("/{document_id}/keywords")
def get_keywords(
    document_id: int,
    limit: int = Query(20, ge=1, le=50),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    document = get_owned_document(db, document_id, user)
    pages = (
        db.query(DocumentPage.page_number, DocumentPage.content)
        .filter(DocumentPage.document_id == document.id)
        .all()
    )
    return {"document_id": document.id, "keywords": extract_keywords([(n, t) for n, t in pages], limit)}


@router.delete("/{document_id}")
def delete_document(
    document_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)
):
    document = get_owned_document(db, document_id, user)
    path = Path(document.file_path)
    db.delete(document)  # supprime aussi pages et chunks (cascade)
    db.commit()
    _cleanup(path)
    return {"ok": True}