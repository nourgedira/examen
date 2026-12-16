
from sqlalchemy import Column, Integer, Text, ForeignKey
from sqlalchemy.orm import relationship

from app.database.connection import Base


class DocumentPage(Base):
    __tablename__ = "document_pages"

    id = Column(Integer, primary_key=True, index=True)

    document_id = Column(
        Integer,
        ForeignKey("documents.id"),
        nullable=False
    )

    page_number = Column(Integer, nullable=False)
    content = Column(Text, nullable=False)

    document = relationship(
        "Document",
        back_populates="pages"
    )
