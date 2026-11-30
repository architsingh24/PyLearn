# Folklore Python Academy (PyBe) — Story-Driven NLP & Python Learning Dashboard

PyBe transforms classic fables and user-submitted short stories into interactive, animated Python learning quests. An academic **spaCy + Python AST NLP pipeline** powers dynamic story-to-Python entity mapping, syntactic triplet extraction, AST-verified quiz generation, and quantitative evaluation.

View the legacy project overview in [WIKI.md](WIKI.md).

---

## Architecture Overview

```
pybe/
├── nlp_pipeline/                 # Modular Python NLP Backend (spaCy + ast)
│   ├── preprocessor.py           # Sentence tokenization, cleaning & rule-based coreference resolution
│   ├── extractor.py              # Hybrid spaCy NER + noun-chunk filtering & dependency SVO triplets
│   ├── quiz_generator.py         # Topic-driven MCQ, fill-in-the-blank & output prediction + ast.parse()
│   ├── evaluator.py              # Baseline (Regex+POS) vs. Proposed benchmark on 15 gold fables
│   └── cli.py                    # JSON stdin/stdout bridge for Express API
├── data/
│   └── sample_stories.json       # 15 fables with gold-standard characters, objects & SVO triplets
├── results/
│   └── metrics.json              # Exported Precision, Recall, F1 & AST Syntax Pass Rate metrics
├── server/                       # Express + Node.js API & JSON store (port 5000)
│   └── src/routes/nlp.js         # /api/nlp/generate, /api/nlp/analyze, /api/nlp/metrics
├── client/                       # React + Vite animated UI + Pyodide WebAssembly Python sandbox (port 5173)
├── NLP_Evaluation_Walkthrough.ipynb  # Step-by-step pipeline walkthrough & error analysis
└── requirements.txt              # Python NLP & notebook dependencies
```

### Key Features

- **Animated Folklore Academy**: Interactive SVG story stages, RPG hero progression (XP & Level-Up), 3-step guided learning flow, and an in-browser Pyodide Python sandbox.
- **Try Custom Story (Live NLP Quiz Generator)**: Paste any short story, choose a Python topic (`Variables`, `Lists/Dicts`, `Loops`, `Conditionals`, `Functions`), and dynamically generate a story-grounded animated quest + `ast.parse()`-verified Python exercises.
- **NLP Inspector Modal**: Toggleable inspector displaying:
  1. Highlighted NER & Noun-Chunk badges (`Character` → Python Variable, `Object` → Data Structure) + resolved coreferences.
  2. Extracted `Subject -> Verb -> Object` dependency triplets (`nsubj`, `ROOT`, `dobj`, `advcl`) and triggered Python constructs.
  3. Live benchmark metrics loaded from `results/metrics.json`.

---

## Prerequisites

- **Node.js 18+**
- **Python 3.10 – 3.12**

---

## Setup Instructions

### 1. Python NLP Environment

Create and activate a virtual environment (recommended), install Python dependencies, and download the spaCy English model:

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python -m spacy download en_core_web_sm
```

### 2. Node.js Backend & React Frontend

```bash
npm run installAll
cp server/.env.example server/.env
npm run seed
```

---

## Running the Project

### Run the Benchmark Evaluator (`evaluator.py`)

Evaluates the **Baseline (Regex + basic POS tagging)** against the **Proposed Pipeline (Coreference + spaCy NER + Dependency Parsing)** on the 15 gold-annotated fables in `data/sample_stories.json` and writes results to `results/metrics.json`:

```bash
python -m nlp_pipeline.evaluator
```

### Run the Interactive Dashboard

Start both the Express API (`http://localhost:5000/api`) and the React/Vite client (`http://localhost:5173`):

```bash
npm run dev
```

*(The Express `/api/nlp/*` bridge automatically uses `.venv/bin/python` if present, or `PYTHON_BIN` / `python3`.)*

### Explore the Reproducible Walkthrough Notebook

Open or execute [NLP_Evaluation_Walkthrough.ipynb](NLP_Evaluation_Walkthrough.ipynb) in Jupyter to step through all four pipeline stages, inspect the Baseline vs. Proposed F1 table, and review three concrete error-analysis cases.
