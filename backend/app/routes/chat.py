from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.deps import get_current_user, get_owned_document
from app.models.chat_message import ChatMessage
from app.models.user import User
from app.schemas.api import AskRequest, ChatOut
from app.services.rag_service import answer_question

router = APIRouter(prefix="/chat", tags=["Chat"])


@router.post("/ask", response_model=ChatOut)
def ask(
    payload: AskRequest,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    get_owned_document(db, payload.document_id, user)

    result = answer_question(
        db=db,
        user_id=user.id,
        question=payload.question.strip(),
        document_id=payload.document_id,
        agentic=payload.mode == "agentic",
    )

    message = ChatMessage(
        user_id=user.id,
        document_id=payload.document_id,
        question=payload.question.strip(),
        answer=result["answer"],
        status=result["status"],
        mode=result["mode"],
        sources=result["sources"],
        verification=result["verification"],
        duration_ms=result["duration_ms"],
    )
    db.add(message)
    db.commit()
    db.refresh(message)
    return message


@router.get("/history", response_model=list[ChatOut])
def history(
    document_id: int | None = None,
    limit: int = Query(50, ge=1, le=200),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    query = db.query(ChatMessage).filter(ChatMessage.user_id == user.id)
    if document_id is not None:
        query = query.filter(ChatMessage.document_id == document_id)
    return query.order_by(ChatMessage.created_at.desc()).limit(limit).all()


@router.delete("/history/{message_id}")
def delete_message(
    message_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)
):
    message = db.get(ChatMessage, message_id)
    if message is None or message.user_id != user.id:
        raise HTTPException(status_code=404, detail="Message introuvable.")
    db.delete(message)
    db.commit()
    return {"ok": True}
