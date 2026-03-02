from deep_translator import GoogleTranslator
import functools

# Cache translator instances per target language to avoid recreation
@functools.lru_cache(maxsize=32)
def _get_translator(target_lang: str):
    return GoogleTranslator(source="auto", target=target_lang)

def translate(text: str, target_lang: str):
    """Translate text with cached translator instance."""
    if not text or not text.strip():
        return text
    translator = _get_translator(target_lang)
    translated = translator.translate(text)
    if translated is None:
        raise RuntimeError("Translation returned empty result")
    return translated