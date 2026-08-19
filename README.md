# Local Codebase Companion

An offline-first, privacy-focused codebase assistant powered by **FastAPI**, **SentenceTransformers**, **Ollama (Qwen2.5)**, and a tactile React frontend. It scans your local source directories, embeds file chunks into a local vector store via cosine similarity, and passes relevant code context directly to a local LLM for grounded explanations.

---

## Architecture & Tech Stack

* **Backend**: Python, FastAPI, SentenceTransformers (`all-MiniLM-L6-v2`), NumPy
* **LLM Engine**: Ollama running locally (`qwen2.5` or `qwen3:4b`)
* **Frontend**: React, Vite, Tailwind CSS, Lucide Icons

---

## Getting Started

### 1. Backend Setup (FastAPI & Ollama)
1. Ensure [Ollama](https://ollama.com) is installed and running locally with your model pulled:
   ```bash
   ollama run qwen2.5

## Create and activate a Python virtual environment:
    ```bash
    python -m venv venv
    source venv/bin/activate  ## Windows: venv\Scripts\activate
    ```

## Install dependencies:
    ```bash
    pip install fastapi uvicorn sentence-transformers numpy