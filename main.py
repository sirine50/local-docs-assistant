import os
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sentence_transformers import SentenceTransformer, util
import requests
import json

PROJECT_STORE = {}
OLLAMA_HOST = os.environ.get("OLLAMA_HOST", "127.0.0.1:11434")
OLLAMA_URL = f"http://{OLLAMA_HOST}/api/chat"
OLLAMA_MODEL = "qwen2.5"
VALID_EXTENSIONS = (".py", ".js", ".md", ".txt", ".json", ".html", ".css")
app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

def chunk_text(text: str, chunk_size: int = 500, overlap: int = 50) -> list[str]:
    chunks = []
    start = 0
    while start < len(text):
        end = start + chunk_size
        chunks.append(text[start:end])
        start += (chunk_size - overlap)
    return chunks

def generate_embeddings(chunks, model_name: str = "all-MiniLM-L6-v2"):
    model = SentenceTransformer(model_name_or_path=model_name)
    vectors = model.encode(chunks, convert_to_tensor=True, show_progress_bar=False)
    return vectors

@app.get("/scan")
def scan_project(folder_name: str):
    if not os.path.isdir(folder_name):
        raise HTTPException(status_code=404, detail="Directory doesn't exist")
    
    global PROJECT_STORE
    PROJECT_STORE.clear()
    
    for root, _, files in os.walk(folder_name):
        if "venv" in root or ".git" in root or "__pycache__" in root:
            continue
            
        for file in files:
            if file.endswith(VALID_EXTENSIONS):
                file_path = os.path.join(root, file)
                try:
                    with open(file_path, "r", encoding="utf-8") as f:
                        file_content = f.read()
                        
                    chunks = chunk_text(file_content)
                    if chunks:
                        vectors = generate_embeddings(chunks)
                        PROJECT_STORE[file_path] = {
                            "chunks": chunks,
                            "vectors": vectors
                        }
                except Exception as e:
                    print(f"Error reading {file_path}: {e}")
                    
    return {
        "status": "success", 
        "indexed_files": list(PROJECT_STORE.keys())
    }

def ollama_call(prompt: str):
    payload = {
        "model": OLLAMA_MODEL,
        "messages": [{"role": "user", "content": prompt}],
        "stream": False
    }
    
    try:
        response = requests.post(OLLAMA_URL, json=payload, timeout=300)
    except requests.exceptions.ConnectionError:
        raise HTTPException(
            status_code=503,
            detail=f"Could not connect to Ollama at http://{OLLAMA_HOST}. Make sure Ollama is running.",
        )
    except requests.exceptions.Timeout:
        raise HTTPException(
            status_code=504,
            detail="Ollama did not respond within 300s.",
        )

    if response.status_code == 404:
        raise HTTPException(
            status_code=503,
            detail=f"Model '{OLLAMA_MODEL}' isn't available. Run `ollama pull {OLLAMA_MODEL}`.",
        )
    if not response.ok:
        raise HTTPException(
            status_code=502,
            detail=f"Ollama returned an error (HTTP {response.status_code}): {response.text[:300]}",
        )

    try:
        data = response.json()
    except json.JSONDecodeError:
        raise HTTPException(status_code=502, detail="Ollama returned a non-JSON response.")

    text = (data.get("message") or {}).get("content", "")
    if not text:
        raise HTTPException(status_code=502, detail="Ollama returned an empty response.")

    return text.strip()

@app.get("/")
def root():
    return {"message": "Codebase assistant backend is running successfully!"}

@app.post("/ask")
def ask(query: str):
    if not PROJECT_STORE:
        raise HTTPException(status_code=400, detail="No project indexed yet. Call /scan first.")
    
    query_vector = generate_embeddings([query])
    
    best_score = -1.0
    best_chunk = None
    best_file = None
    
    for file_path, data in PROJECT_STORE.items():
        chunk_vectors = data["vectors"]
        file_chunks = data["chunks"]
        
        scores = util.cos_sim(query_vector, chunk_vectors)[0]
        max_score_idx = int(scores.argmax().item())
        max_score = scores[max_score_idx].item()
        
        if max_score > best_score:
            best_score = max_score
            best_chunk = file_chunks[max_score_idx]
            best_file = file_path

    prompt = (
        "You are a helpful assistant. You are given a chunk of "
        "either code or text or md. Format it in a good way while "
        "explaining in detail the content of the chunk. Don't skip any detail. "
        f"User Query: {query}\n\n"
        f"Here is the code chunk from {best_file}:\n\n"
        f"{best_chunk}"
    )
            
    return {
        "query": query,
        "best_match_file": best_file,
        "similarity_score": round(best_score, 4),
        "context_chunk": best_chunk,
        "ollama_answer": ollama_call(prompt)
    }