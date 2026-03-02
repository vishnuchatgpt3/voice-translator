from faster_whisper import WhisperModel
import tempfile
import os
import struct
from app.core.config import MODEL_SIZE

# Map MODEL_SIZE to faster-whisper model names (tiny/base for CPU performance)
MODEL_NAME = "tiny" if MODEL_SIZE == "tiny" else "base"

model = WhisperModel(MODEL_NAME, device="cpu", compute_type="int8")


def _warmup():
    """Run one short transcribe so the first real request is faster."""
    sample_rate = 16000
    num_samples = 1600
    data = struct.pack("<" + "h" * num_samples, *([0] * num_samples))
    wav_header = (
        b"RIFF"
        + struct.pack("<I", 36 + len(data))
        + b"WAVE"
        + b"fmt "
        + struct.pack("<IHHIIHH", 16, 1, 1, sample_rate, sample_rate * 2, 2, 16)
        + b"data"
        + struct.pack("<I", len(data))
    )
    with tempfile.NamedTemporaryFile(delete=False, suffix=".wav") as f:
        f.write(wav_header + data)
        path = f.name
    try:
        list(model.transcribe(path, beam_size=1))
    finally:
        os.remove(path)


_warmup()


def transcribe(audio_bytes: bytes):
    with tempfile.NamedTemporaryFile(delete=False, suffix=".webm") as temp:
        temp.write(audio_bytes)
        temp_path = temp.name

    try:
        # Use beam_size=1 for fastest transcription (trade-off: slightly lower accuracy)
        segments, info = model.transcribe(temp_path, beam_size=1, language=None)
        text = " ".join(seg.text for seg in segments).strip()
        detected_lang = info.language or "unknown"
        return text, detected_lang
    finally:
        os.remove(temp_path)
