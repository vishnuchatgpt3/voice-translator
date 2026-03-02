import React from 'react';
import { TARGET_LANGUAGES } from '../constants';

export default function TranslationPanel({
  originalText,
  translatedText,
  detectedLanguage,
  processingTime,
  hasAudio,
  targetLanguage,
  audioRef
}) {
  const targetLangName =
    TARGET_LANGUAGES.find((l) => l.code === targetLanguage)?.name || targetLanguage;

  return (
    <section className="panel">
      <div className="panel-header">
        <div>
          <div className="panel-title">
            <span className="panel-title-icon">🌐</span>
            <span>Transcript &amp; Translation</span>
          </div>
          <div className="panel-subtitle">
            Original text, translated result, and synthesized audio playback.
          </div>
        </div>
        <span className="pill">Whisper → Google Translate → gTTS</span>
      </div>

      <div className="labels-row">
        <div className="label-chip">
          <span className="label-dot" />
          <span>
            Detected: <strong>{detectedLanguage || '—'}</strong>
          </span>
        </div>
        <div className="label-chip">
          <span className="label-dot" />
          <span>
            Time: <strong>{processingTime != null ? `${processingTime.toFixed(2)}s` : '—'}</strong>
          </span>
        </div>
      </div>

      <div style={{ display: 'grid', gap: 10 }}>
        <div>
          <div className="field-label">Original transcript</div>
          {originalText ? (
            <div className="text-block">{originalText}</div>
          ) : (
            <div className="text-block muted">
              Your spoken text will appear here after you record and send.
            </div>
          )}
        </div>

        <div>
          <div className="field-label">Translated ({targetLangName})</div>
          {translatedText ? (
            <div className="text-block secondary">{translatedText}</div>
          ) : (
            <div className="text-block muted">
              The translation will show here once the backend responds.
            </div>
          )}
        </div>

        <div>
          <div className="field-label">Synthesized audio</div>
          <div className="audio-player">
            <div className="audio-meta">
              <span>
                {hasAudio
                  ? 'Replay the translated audio.'
                  : 'Playback will appear here when translation completes.'}
              </span>
            </div>
            <audio ref={audioRef} controls controlsList="nodownload" />
          </div>
        </div>
      </div>
    </section>
  );
}
