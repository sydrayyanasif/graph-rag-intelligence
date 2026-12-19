"""Compare passage retrieval with one-hop expansion over explicit document links."""

import json
from pathlib import Path

import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity


def index(docs):
    ids = list(docs)
    values = [docs[i]["text"] for i in ids]
    vecs = []
    for opts in [{}, {"analyzer": "char_wb", "ngram_range": (3, 5)}]:
        v = TfidfVectorizer(**opts)
        vecs.append((v, v.fit_transform(values)))
    links = np.zeros((len(ids), len(ids)))
    for i, key in enumerate(ids):
        for target in docs[key]["links"]:
            links[i, ids.index(target)] = 1
    return ids, vecs, links


def search(idx, query, method="graph", k=3):
    ids, vecs, links = idx
    word, char = [cosine_similarity(v.transform([query]), x)[0] for v, x in vecs]
    s = word if method == "word" else 0.65 * word + 0.35 * char
    if method == "graph":
        s = s + 0.85 * s @ links
    return [(ids[i], float(s[i])) for i in np.argsort(-s)[:k] if s[i] > 0.03]


def answer(docs, hits):
    return (
        "\n\n".join(f"[{key}] {docs[key]['text']}" for key, _ in hits)
        or "Insufficient evidence."
    )


def load():
    return json.loads(Path("corpus.json").read_text(encoding="utf8"))


def run():
    data = load()
    idx = index(data["docs"])
    rows = []
    for q, target in data["cases"]:
        for method in ["word", "hybrid", "graph"]:
            ids = [i for i, _ in search(idx, q, method, 2)]
            rows.append(
                dict(
                    query=q,
                    target=target,
                    method=method,
                    hit=int(target in ids),
                    rr=1 / (1 + ids.index(target)) if target in ids else 0,
                )
            )
    df = pd.DataFrame(rows)
    df.to_csv("scores.csv", index=False)
    agg = df.groupby("method")[["hit", "rr"]].mean()
    print(agg)
    agg.plot.bar(
        rot=0,
        ylim=(0, 1.1),
        color=["#108674", "#4961a5"],
        title="Target retrieval at depth 2",
    )
    plt.tight_layout()
    plt.savefig("comparison.png")


if __name__ == "__main__":
    run()
