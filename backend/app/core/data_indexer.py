import hashlib

import faiss
import numpy as np
import pandas as pd

# FAISS index — lazy-created so import never pulls torch / sentence_transformers
embedding_dim = 384
index = None

# None = not tried yet, False = use lightweight fallback, otherwise SentenceTransformer
_encoder = None

TABLE_REGISTRY = {}  # { "filename_sheet": DataFrame }
METADATA = []  # list of {text, embedding, table_key}


def _fallback_embedding(text: str) -> np.ndarray:
    """Deterministic pseudo-embedding when sentence-transformers is not installed."""
    digest = hashlib.sha256(text.encode("utf-8", errors="ignore")).digest()
    seed = int.from_bytes(digest[:8], "little") % (2**32 - 1)
    rng = np.random.default_rng(seed)
    v = rng.standard_normal(embedding_dim).astype(np.float32)
    n = np.linalg.norm(v)
    if n > 1e-8:
        v /= n
    return v


def encode_query(text: str) -> np.ndarray:
    """Public: embedding for NL query text (same space as indexed table blobs)."""
    return _encode_text(text)


def _encode_text(text: str) -> np.ndarray:
    global _encoder
    if _encoder is False:
        return _fallback_embedding(text)
    if _encoder is None:
        try:
            from sentence_transformers import SentenceTransformer

            _encoder = SentenceTransformer("all-MiniLM-L6-v2")
        except Exception:
            _encoder = False
            print(
                ">>> Capitalize: sentence-transformers unavailable — "
                "using deterministic fallback embeddings (install sentence-transformers for semantic search)."
            )
            return _fallback_embedding(text)
    return _encoder.encode([text], show_progress_bar=False)[0].astype(np.float32)


def _ensure_index():
    global index
    if index is None:
        return faiss.IndexFlatL2(embedding_dim)
    return index


def dataframe_to_text(df: pd.DataFrame):
    return df.to_string()


def index_data(extracted_data: dict, file_name: str):
    global index, METADATA, TABLE_REGISTRY

    if index is None:
        index = _ensure_index()

    for sheet, df in extracted_data.items():
        key = f"{file_name}_{sheet}"
        TABLE_REGISTRY[key] = df

        text = dataframe_to_text(df)
        emb = _encode_text(text)

        index.add(np.array([emb]).astype("float32"))
        METADATA.append(
            {
                "table": key,
                "text": text,
                "embedding": emb,
            }
        )
