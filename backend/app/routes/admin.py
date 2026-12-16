from fastapi import APIRouter, Depends, Query
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.deps import require_admin
from app.models.chat_message import ChatMessage
from app.models.document import Document
from app.models.request_log import RequestLog
from app.models.user import User
from app.schemas.api import UserOut

router = APIRouter(prefix="/admin", tags=["Administration"], dependencies=[Depends(require_admin)])


def _round(value):
    return round(float(value)) if value is not None else None


@router.get("/stats")
def stats(db: Session = Depends(get_db)):
    by_status = dict(
        db.query(ChatMessage.status, func.count()).group_by(ChatMessage.status).all()
    )
    by_mode = {
        mode: {"count": count, "avg_ms": _round(avg)}
        for mode, count, avg in db.query(
            ChatMessage.mode, func.count(), func.avg(ChatMessage.duration_ms)
        ).group_by(ChatMessage.mode).all()
    }
    return {
        "users": db.query(func.count(User.id)).scalar(),
        "documents": db.query(func.count(Document.id)).scalar(),
        "questions": db.query(func.count(ChatMessage.id)).scalar(),
        "questions_by_status": by_status,
        "questions_by_mode": by_mode,
        "avg_chat_ms": _round(db.query(func.avg(ChatMessage.duration_ms)).scalar()),
        "avg_request_ms": _round(db.query(func.avg(RequestLog.duration_ms)).scalar()),
        "server_errors": db.query(func.count(RequestLog.id))
        .filter(RequestLog.status_code >= 500).scalar(),
    }


@router.get("/errors")
def errors(
    min_status: int = Query(400, ge=400, le=599),
    limit: int = Query(50, ge=1, le=200),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(RequestLog)
        .filter(RequestLog.status_code >= min_status)
        .order_by(RequestLog.created_at.desc())
        .limit(limit)
        .all()
    )
    return [
        {
            "id": r.id, "method": r.method, "path": r.path, "status_code": r.status_code,
            "duration_ms": r.duration_ms, "error": r.error, "created_at": r.created_at,
        }
        for r in rows
    ]


@router.get("/users", response_model=list[UserOut])
def users(db: Session = Depends(get_db)):
    return db.query(User).order_by(User.created_at.desc()).all()
