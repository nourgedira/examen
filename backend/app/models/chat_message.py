from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey, JSON
from sqlalchemy.sql import func

from app.database.connection import Base


class ChatMessage(Base):
    """Une question + sa réponse (sert d'historique et de source de statistiques)."""
    __tablename__ = "chat_messages"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    document_id = Column(Integer, ForeignKey("documents.id", ondelete="SET NULL"), nullable=True)
    question = Column(Text, nullable=False)
    answer = Column(Text, nullable=False)
    status = Column(String(30), nullable=False)  # verified | corrected | abstained | unverified | retrieval_only
    mode = Column(String(20), nullable=False)    # agentic | rag
    sources = Column(JSON, nullable=True)
    verification = Column(JSON, nullable=True)
    duration_ms = Column(Integer, default=0)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
