# Linked evidence explorer

[**Open live demo**](https://sydrayyanasif.github.io/graph-rag-intelligence/) · [Watch the walkthrough](https://sydrayyanasif.github.io/media/graph-rag-intelligence.mp4)

Try a sample query and select a node to inspect the evidence. Import up to ten local TXT or Markdown files. Use [[guide]] to link to guide.md. Browser results are extracts from the documents. The Python app also supports generation with Ollama.

![Linked documents and their retrieval scores](docs/preview.png)

Can a retrieval system follow a reference from a product description to the right operations guide?

Graph expansion placed the target in the top two for **8 of 8** authored queries. Word-only and hybrid retrieval each found **6 of 8**. Mean reciprocal rank at two was 1.000 versus 0.688 for both baselines.

![Experiment comparison](comparison.png)

## Explore the results

Use Python 3.13 in a fresh virtual environment. Run these commands in the repository root. The dashboard starts from the included scores and needs no training run.

```bash
python -m pip install -r requirements.txt
python -m streamlit run app.py
```

## Design

```mermaid
flowchart LR
  Documents --> TFIDF --> Fusion --> Links --> Evidence --> Answer
```

Compare word TF-IDF against a 65/35 blend with character n-grams. One-hop expansion adds 0.85 times incoming scores. Each displayed passage includes its source ID. A local [Ollama](https://ollama.com/) model is optional for synthesis. Set up the model separately and use the local Streamlit process to reach localhost. See [Lewis et al., 2020](https://arxiv.org/abs/2005.11401) for retrieval-augmented generation.

## Data and reproduction

Eight fictional passages and eight single-target questions are included in corpus.json. Edit the cases to create a harder benchmark. Upload TXT or Markdown documents in the UI and link them using double brackets such as [[finch]] for finch.txt.

```bash
python -m unittest -v
python experiment.py
```

The experiment replaces scores.csv and comparison.png. The dashboard reads scores.csv when it starts.

## Interpretation

The tiny reference graph favours direct links. The benchmark scores retrieval only. Citation correctness and the optional language model are unverified. Dense adjacency uses quadratic memory. A production system would need sparse links, larger blinded evaluation and document access controls.

## Run with Docker

```bash
docker build -t graph-rag-intelligence .
docker run --rm -p 127.0.0.1:8501:8501 graph-rag-intelligence
```

Open [the local dashboard](http://localhost:8501). The included workflow runs unit tests on pushes and pull requests.
