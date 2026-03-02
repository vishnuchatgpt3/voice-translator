import React from 'react';
import { TARGET_LANGUAGES } from '../constants';

const ConnectionStatus = {
  DISCONNECTED: 'disconnected',
  CONNECTING: 'connecting',
  CONNECTED: 'connected',
  ERROR: 'error'
};

export default function ConnectionControls({
  status,
  isRecording,
  recordingSeconds = 0,
  maxRecordingSeconds = 15,
  targetLanguage,
  onTargetLanguageChange,
  onConnect,
  onDisconnect,
  onStartRecording,
  onStopRecording,
  lastError,
  isProcessing
}) {
  const statusLabelMap = {
    [ConnectionStatus.DISCONNECTED]: 'Disconnected',
    [ConnectionStatus.CONNECTING]: 'Connecting…',
    [ConnectionStatus.CONNECTED]: 'Connected',
    [ConnectionStatus.ERROR]: 'Error'
  };

  const statusDotClass =
    status === ConnectionStatus.CONNECTING
      ? 'status-dot connecting'
      : status === ConnectionStatus.CONNECTED
      ? 'status-dot connected'
      : status === ConnectionStatus.ERROR
      ? 'status-dot error'
      : 'status-dot disconnected';

  const isConnected = status === ConnectionStatus.CONNECTED;
  const selectedLang = TARGET_LANGUAGES.find((l) => l.code === targetLanguage) || TARGET_LANGUAGES[0];

  return (
    <section className="panel">
      <div className="panel-header">
        <div>
          <div className="panel-title">
            <span className="panel-title-icon">🎙</span>
            <span>Microphone &amp; Connection</span>
          </div>
          <div className="panel-subtitle">
            1. Connect · 2. Choose language · 3. Record and send.
          </div>
        </div>
        <span className="pill pill-accent">Target: {selectedLang.name}</span>
      </div>

      <div className="controls">
        <div className="language-row">
          <label className="field-label" htmlFor="target-lang">
            Translate to
          </label>
          <select
            id="target-lang"
            className="lang-select"
            value={targetLanguage}
            onChange={(e) => onTargetLanguageChange(e.target.value)}
            disabled={!isConnected}
          >
            {TARGET_LANGUAGES.map(({ code, name }) => (
              <option key={code} value={code}>
                {name}
              </option>
            ))}
          </select>
        </div>

        <div className="button-row">
          <button
            className="btn btn-outline"
            onClick={onConnect}
            disabled={status === ConnectionStatus.CONNECTED || status === ConnectionStatus.CONNECTING}
          >
            <span>⚡</span>
            <span>
              {status === ConnectionStatus.DISCONNECTED && 'Connect to server'}
              {status === ConnectionStatus.CONNECTING && 'Connecting…'}
              {status === ConnectionStatus.ERROR && 'Retry connection'}
              {status === ConnectionStatus.CONNECTED && 'Connected'}
            </span>
          </button>

          <button
            className={isRecording ? 'btn btn-danger' : 'btn btn-primary'}
            onClick={isRecording ? onStopRecording : onStartRecording}
            disabled={!isConnected || isProcessing}
          >
            <span>{isRecording ? '■' : '●'}</span>
            <span>
              {isRecording ? 'Stop & send' : 'Start recording'}
              {isProcessing && !isRecording ? ' (processing…)' : ''}
            </span>
          </button>

          <button
            className="btn btn-outline"
            onClick={onDisconnect}
            disabled={status === ConnectionStatus.DISCONNECTED}
          >
            <span>⏏</span>
            <span>Disconnect</span>
          </button>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginTop: 6,
            gap: 10,
            flexWrap: 'wrap'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            {isRecording && (
              <span className="record-indicator">
                <span className="record-dot" />
                <span>
                  Recording {recordingSeconds}s / {maxRecordingSeconds}s
                  {recordingSeconds >= maxRecordingSeconds
                    ? ' (auto-stopped)'
                    : ' — click Stop to send'}
                </span>
              </span>
            )}
            {isProcessing && !isRecording && (
              <span className="hint processing-hint">
                Processing your audio… this may take a moment.
              </span>
            )}
            {!isRecording && !isProcessing && (
              <span className="hint">
                <strong>Tip:</strong> Best results with clips under {maxRecordingSeconds} seconds.
              </span>
            )}
          </div>
        </div>

        {lastError && (
          <div className="error-message" role="alert">
            {lastError}
          </div>
        )}
      </div>
    </section>
  );
}
