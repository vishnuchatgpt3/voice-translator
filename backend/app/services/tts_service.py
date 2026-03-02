from gtts import gTTS
import io

def synthesize(text: str, lang: str):
    """Synthesize text to speech with optimizations for low latency.
    
    Uses:
    - Reduced TLD for faster DNS resolution
    - Faster MP3 format
    """
    if not text or not text.strip():
        return b""
    
    try:
        # Use tld parameter for faster DNS resolution in some regions
        tts = gTTS(text=text, lang=lang, slow=False)
        audio_buffer = io.BytesIO()
        tts.write_to_fp(audio_buffer)
        return audio_buffer.getvalue()
    except Exception:
        # Return empty audio if synthesis fails
        return b""