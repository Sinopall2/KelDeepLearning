"""Tokenisasi, arsitektur BiLSTM, serta fungsi simpan, muat, dan prediksi untuk model klasifikasi pengaduan."""
import re
import numpy as np, torch, torch.nn as nn, joblib
from torch.nn.utils.rnn import pack_padded_sequence

TOKEN_PATTERN = r"[a-z0-9]+(?:-[a-z0-9]+)*"
_TOKEN_RE = re.compile(TOKEN_PATTERN)


def tokenize(text):
    return _TOKEN_RE.findall(str(text).lower())


def build_vocab(texts):
    """Kosakata dari data latih. Indeks 0 = <pad>, 1 = <unk>."""
    return ["<pad>", "<unk>"] + sorted({t for s in texts for t in tokenize(s)})


def encode(texts, stoi, max_len):
    ids = np.zeros((len(texts), max_len), dtype=np.int64)
    lengths = np.ones(len(texts), dtype=np.int64)
    for i, s in enumerate(texts):
        tok = [stoi.get(t, 1) for t in tokenize(s)][:max_len] or [1]
        ids[i, :len(tok)] = tok
        lengths[i] = len(tok)
    return torch.from_numpy(ids), torch.from_numpy(lengths)


class BiLSTMClassifier(nn.Module):
    def __init__(self, vocab_size, n_classes, emb_dim=100, hidden=128, dropout=0.3):
        super().__init__()
        self.emb = nn.Embedding(vocab_size, emb_dim, padding_idx=0)
        self.drop = nn.Dropout(dropout)
        self.lstm = nn.LSTM(emb_dim, hidden, batch_first=True, bidirectional=True)
        self.fc = nn.Linear(2 * hidden, n_classes)

    def forward(self, x, lengths):
        e = self.drop(self.emb(x))
        packed = pack_padded_sequence(e, lengths.cpu(), batch_first=True, enforce_sorted=False)
        _, (h, _) = self.lstm(packed)
        return self.fc(self.drop(torch.cat([h[-2], h[-1]], dim=1)))


def save_bilstm(path, model, itos, labels, config):
    torch.save({"state_dict": model.state_dict(), "itos": itos, "labels": list(labels), "config": config}, path)


def load_bilstm(path, device="cpu"):
    ck = torch.load(path, map_location=device, weights_only=False)
    c = ck["config"]
    model = BiLSTMClassifier(len(ck["itos"]), len(ck["labels"]), c["emb_dim"], c["hidden"], c["dropout"]).to(device)
    model.load_state_dict(ck["state_dict"]); model.eval()
    meta = {"stoi": {w: i for i, w in enumerate(ck["itos"])}, "labels": ck["labels"], "max_len": c["max_len"], "device": device}
    return model, meta


@torch.no_grad()
def predict_bilstm(model, meta, texts, batch_size=256):
    """Mengembalikan (label, probabilitas per kelas)."""
    model.eval(); probs = []
    for i in range(0, len(texts), batch_size):
        x, l = encode(texts[i:i + batch_size], meta["stoi"], meta["max_len"])
        probs.append(torch.softmax(model(x.to(meta["device"]), l), dim=1).cpu().numpy())
    p = np.concatenate(probs) if probs else np.zeros((0, len(meta["labels"])))
    return [meta["labels"][k] for k in p.argmax(1)], p


def load_svm(path):
    return joblib.load(path)


def predict_svm(pipe, texts):
    """Mengembalikan (label, skor keputusan per kelas)."""
    return list(pipe.predict(texts)), pipe.decision_function(texts)
