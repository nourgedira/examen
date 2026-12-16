def split_text_into_chunks(
    text: str,
    chunk_size: int = 100,
    overlap: int = 20
):
    words = text.split()
    chunks = []

    start = 0

    while start < len(words):
        end = start + chunk_size
        chunk = " ".join(words[start:end])

        if chunk.strip():
            chunks.append(chunk)

        if end >= len(words):
            break  # évite un dernier chunk entièrement inclus dans le précédent

        start += chunk_size - overlap

    return chunks
