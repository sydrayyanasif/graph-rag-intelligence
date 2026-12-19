import pandas as pd
import streamlit as st

st.set_page_config(page_title="Linked evidence explorer", layout="wide")
st.caption("EXPERIMENT  /  03     •     GRAPH-RAG-INTELLIGENCE")
st.title("Linked evidence explorer")
df = pd.read_csv("scores.csv")
from experiment import answer, index, load, search

data = load()
docs = data["docs"]
import re
from generate import generate

uploads = st.file_uploader(
    "Optional TXT or Markdown collection. Link files using [[filename]] without extension.",
    type=["txt", "md"],
    accept_multiple_files=True,
)
if uploads:
    docs = {}
    for file in uploads:
        key = file.name.rsplit(".", 1)[0]
        if (
            not re.fullmatch("[a-zA-Z_][a-zA-Z_0-9]*", key)
            or key in docs
            or file.size > 100000
            or len(uploads) > 50
        ):
            st.error(
                "Use up to 50 unique file names using letters, underscores and digits, starting with a letter. Limit 100 KB per file."
            )
            st.stop()
        raw = file.getvalue().decode("utf8", errors="replace")
        docs[key] = {"text": raw, "links": re.findall(r"\[\[(\w+)\]\]", raw)}
    for doc in docs.values():
        doc["links"] = [x for x in doc["links"] if x in docs]
    if not any(re.search(r"\w\w", d["text"]) for d in docs.values()):
        st.warning("No indexable words")
        st.stop()
q = st.text_input("Question", "Atlas satellite imagery retention")
method = st.radio("Retriever", ["graph", "hybrid", "word"], horizontal=True)
hits = search(index(docs), q, method, st.slider("Passages", 1, 5, 2))
st.subheader("Extractive answer")
st.text(answer(docs, hits))
model = st.text_input("Optional local Ollama model", "llama3.2")
if st.button("Generate with local Ollama"):
    try:
        st.text(generate(model, q, docs, hits))
    except (OSError, ValueError, KeyError) as err:
        st.error(str(err))
st.graphviz_chart(
    "digraph { "
    + " ".join(f"{a} -> {b};" for a, d in docs.items() for b in d["links"])
    + " }"
)
st.caption("Benchmark on the bundled fictional documents")
st.dataframe(df[df.method == method])
