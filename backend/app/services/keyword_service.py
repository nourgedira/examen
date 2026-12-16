import re
from collections import Counter, defaultdict

STOPWORDS = set("""
alors aussi autre avec avoir bien cette chez comme dans donc elle elles encore entre etre être fait faire
leur leurs mais même moins nous pour plus puis sans sont sous tout tous très vous cela ceux dont lors
afin ainsi apres après avant selon ainsi peut peuvent ces ses son sur par est les des une aux qui que
the and for with that this from have has are was were not but can may also which their been into than
such these those they them its our your more most other some only over under between during after
""".split())

WORD_RE = re.compile(r"[A-Za-zÀ-ÿ]{4,}")


def extract_keywords(pages: list[tuple[int, str]], limit: int = 20) -> list[dict]:
    counts: Counter = Counter()
    where: dict[str, set[int]] = defaultdict(set)
    for page_number, text in pages:
        for word in WORD_RE.findall(text.lower()):
            if word in STOPWORDS:
                continue
            counts[word] += 1
            where[word].add(page_number)
    return [
        {"keyword": w, "count": n, "pages": sorted(where[w])[:8]}
        for w, n in counts.most_common(limit)
    ]
