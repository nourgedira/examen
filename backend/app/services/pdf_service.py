import fitz  # PyMuPDF


def extract_text_from_pdf(file_path: str):
    pages = []
    with fitz.open(file_path) as document:
        for page_number, page in enumerate(document, start=1):
            pages.append({
                "page": page_number,
                "text": page.get_text().replace("\x00", "")
            })
    return pages