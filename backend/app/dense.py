"""Local MiniLM inference and a rebuildable SQLite embedding cache."""

import hashlib
import sqlite3
from functools import lru_cache
from pathlib import Path
import numpy as np
import onnxruntime as ort

from .models import paths, REVISION
from .search import records

DB = Path(__file__).parents[1] / "atlas.db"


def available():
    try:
        paths(local=True)
        return True
    except OSError:
        return False


@lru_cache(maxsize=1)
def encoder():
    from tokenizers import Tokenizer

    vocab, weights = paths(local=True)
    tokenizer = Tokenizer.from_file(vocab)
    tokenizer.enable_truncation(max_length=256)
    tokenizer.enable_padding()
    options = ort.SessionOptions()
    options.intra_op_num_threads = 2
    return tokenizer, ort.InferenceSession(
        weights, options, providers=["CPUExecutionProvider"]
    )


def embed(texts):
    tokenizer, session = encoder()
    batch = tokenizer.encode_batch(texts)
    mask = np.array([x.attention_mask for x in batch], dtype=np.int64)
    inputs = {
        "input_ids": np.array([x.ids for x in batch], dtype=np.int64),
        "attention_mask": mask,
        "token_type_ids": np.zeros_like(mask),
    }
    hidden = session.run(None, inputs)[0]
    pooled = (hidden * mask[:, :, None]).sum(axis=1) / mask.sum(axis=1, keepdims=True)
    return (
        pooled / np.linalg.norm(pooled, axis=1, keepdims=True).clip(min=1e-10)
    ).astype("float32")


def index(db):
    texts = [f"{r['title']}. {r['body']}" for r in records]
    key = hashlib.sha256((REVISION + repr(texts)).encode()).hexdigest()
    conn = sqlite3.connect(db)
    try:
        with conn:
            conn.execute(
                "CREATE TABLE IF NOT EXISTS embeddings (digest TEXT PRIMARY KEY, vectors BLOB)"
            )
            row = conn.execute(
                "SELECT vectors FROM embeddings WHERE digest=?", (key,)
            ).fetchone()
            if row:
                return np.frombuffer(row[0], dtype="float32").reshape(len(records), 384)
            matrix = embed(texts)
            conn.execute(
                "INSERT OR REPLACE INTO embeddings VALUES (?,?)",
                (key, matrix.tobytes()),
            )
            return matrix
    finally:
        conn.close()


def semantic(question, db=DB):
    scores = index(db) @ embed([question])[0]
    return [records[i] for i in np.argsort(-scores)[:3] if scores[i] >= 0.25]
