# Importer tous les modèles ici garantit que Base.metadata.create_all() les voit.
from app.models.user import User  # noqa: F401
from app.models.document import Document  # noqa: F401
from app.models.document_page import DocumentPage  # noqa: F401
from app.models.document_chunk import DocumentChunk  # noqa: F401
from app.models.chat_message import ChatMessage  # noqa: F401
from app.models.request_log import RequestLog  # noqa: F401
