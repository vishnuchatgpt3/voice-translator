import React from 'react';
import { TARGET_LANGUAGES } from '../constants';

export default function HistoryList({ history, onSelectItem }) {
  const getLangName = (code) => TARGET_LANGUAGES.find((l) => l.code === code)?.name || code;

  if (!history || history.length === 0) {
    return (
      <section className="panel history-panel">
        <div className="panel-header">
          <div className="panel-title">
            <span className="panel-title-icon">📋</span>
            <span>History</span>
          </div>
        </div>
        <div className="text-block muted" style={{ minHeight: 80 }}>
          Past translations will appear here.
        </div>
      </section>
    );
  }

  return (
    <section className="panel history-panel">
      <div className="panel-header">
        <div className="panel-title">
          <span className="panel-title-icon">📋</span>
          <span>History</span>
        </div>
        <span className="pill">{history.length} translation{history.length !== 1 ? 's' : ''}</span>
      </div>
      <ul className="history-list">
        {history.map((item) => (
          <li key={item.id} className="history-item" onClick={() => onSelectItem(item)}>
            <div className="history-item-meta">
              {getLangName(item.detectedLanguage)} → {getLangName(item.targetLanguage)}
              {item.processingTime != null && (
                <span className="history-time"> {item.processingTime.toFixed(1)}s</span>
              )}
            </div>
            <div className="history-item-original" title={item.originalText}>
              {item.originalText.length > 60 ? item.originalText.slice(0, 60) + '…' : item.originalText}
            </div>
            <div className="history-item-translated" title={item.translatedText}>
              {item.translatedText.length > 60
                ? item.translatedText.slice(0, 60) + '…'
                : item.translatedText}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
