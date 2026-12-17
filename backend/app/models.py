from huggingface_hub import hf_hub_download

REVISION = "1110a243fdf4706b3f48f1d95db1a4f5529b4d41"
MODEL = "sentence-transformers/all-MiniLM-L6-v2"


def paths(local=False):
    return [
        hf_hub_download(
            MODEL, name, revision=REVISION, local_files_only=local, token=False
        )
        for name in ("tokenizer.json", "onnx/model.onnx")
    ]


if __name__ == "__main__":
    paths()
