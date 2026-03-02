export function toTranslatedAudioSource(translatedAudio) {
  if (!translatedAudio) return '';
  if (translatedAudio.startsWith('http://') || translatedAudio.startsWith('https://')) return translatedAudio;
  if (translatedAudio.startsWith('data:audio')) return translatedAudio;
  return `data:audio/mpeg;base64,${translatedAudio}`;
}

export function normalizeSocketPayload(rawPayload) {
  return {
    detectedLanguage: rawPayload.detected_language || rawPayload.detectedLanguage || '',
    transcript: rawPayload.transcript || rawPayload.original_text || '',
    translatedText: rawPayload.translated_text || rawPayload.translation || '',
    translatedAudio: rawPayload.translated_audio || rawPayload.audio_url || ''
  };
}
