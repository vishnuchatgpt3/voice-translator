from fastapi import APIRouter, WebSocket, WebSocketDisconnect
import asyncio
import json
import time
import base64
from app.managers.connection_manager import ConnectionManager
from app.services.stt_service import transcribe
from app.services.translation_service import translate
from app.services.tts_service import synthesize
from app.core.config import DEFAULT_TARGET_LANGUAGE

router = APIRouter()
manager = ConnectionManager()

# Per-connection target language. Keyed by websocket id() since WebSocket is not hashable.
_connection_target_lang: dict[int, str] = {}

_SUPPORTED_LANGS = frozenset({"hi", "es", "fr", "de", "ja", "ko", "zh-cn", "ar", "pt", "ru", "en"})

# Simple guardrail: ~2 MB of audio per request (tune as needed).
MAX_AUDIO_BYTES = 2 * 1024 * 1024


@router.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await manager.connect(websocket)
    conn_id = id(websocket)
    _connection_target_lang[conn_id] = DEFAULT_TARGET_LANGUAGE

    try:
        while True:
            msg = await websocket.receive()

            # Handle JSON config (e.g. first message from client)
            if "text" in msg:
                try:
                    data = json.loads(msg["text"])
                    if isinstance(data, dict) and data.get("type") == "config":
                        lang = data.get("target_language", "").lower().strip()
                        if lang and lang in _SUPPORTED_LANGS:
                            _connection_target_lang[conn_id] = lang
                except (json.JSONDecodeError, TypeError):
                    # Ignore malformed config messages; keep current settings.
                    pass
                continue

            # Handle binary audio
            if "bytes" not in msg:
                continue

            audio_bytes = msg["bytes"]
            target_lang = _connection_target_lang.get(conn_id, DEFAULT_TARGET_LANGUAGE)

            # Basic size guardrail
            if len(audio_bytes) > MAX_AUDIO_BYTES:
                await manager.send_json(
                    websocket,
                    {
                        "error": "audio_too_large",
                        "message": "Audio clip is too large. Please record a shorter segment.",
                        "max_bytes": MAX_AUDIO_BYTES,
                        "received_bytes": len(audio_bytes),
                    },
                )
                continue

            start_time = time.time()

            try:
                loop = asyncio.get_running_loop()

                # Step 1: Transcribe
                original_text, detected_lang = await loop.run_in_executor(
                    None, lambda: transcribe(audio_bytes)
                )
                stt_time = round(time.time() - start_time, 2)

                # Send early response with transcription (improves perceived latency)
                await manager.send_json(
                    websocket,
                    {
                        "type": "transcription",
                        "original_transcript": original_text,
                        "original_text": original_text,
                        "transcript": original_text,
                        "detected_language": detected_lang,
                        "stt_time": stt_time,
                    },
                )

                # Step 2: Translate strictly to selected target language
                target_lang = _connection_target_lang.get(conn_id, DEFAULT_TARGET_LANGUAGE)
            except Exception:
                # Best-effort error reporting over WebSocket; keep connection open.
                await manager.send_json(
                    websocket,
                    {
                        "error": "processing_failed",
                        "message": "Failed to process audio. Please try again with a shorter clip.",
                    },
                )
                # Optional: log details server-side
                # print(f"Processing error: {exc!r}")
                continue

            try:
                translated_text = await loop.run_in_executor(
                    None, lambda: translate(original_text, target_lang)
                )
            except Exception:
                await manager.send_json(
                    websocket,
                    {
                        "error": "translation_failed",
                        "message": "Translation failed. Please try again.",
                        "detected_language": detected_lang,
                        "original_transcript": original_text,
                        "target_language": target_lang,
                    },
                )
                continue

            if not translated_text or not translated_text.strip():
                await manager.send_json(
                    websocket,
                    {
                        "error": "translation_failed",
                        "message": "Translation failed. Please try again.",
                        "detected_language": detected_lang,
                        "original_transcript": original_text,
                        "target_language": target_lang,
                    },
                )
                continue

            try:
                # Step 3: Synthesize translated text only
                audio_output = await loop.run_in_executor(
                    None, lambda: synthesize(translated_text, target_lang)
                )
            except Exception:
                audio_output = b""

            processing_time = round(time.time() - start_time, 2)

            translated_audio_base64 = (
                base64.b64encode(audio_output).decode("utf-8") if audio_output else ""
            )
            translated_audio_url = (
                f"data:audio/mpeg;base64,{translated_audio_base64}" if translated_audio_base64 else ""
            )

            await manager.send_json(
                websocket,
                {
                    "type": "translation",
                    "target_language": target_lang,
                    "original_transcript": original_text,
                    "transcript": original_text,
                    "translated_text": translated_text,
                    "detected_language": detected_lang,
                    "processing_time": processing_time,
                    "translated_audio_url": translated_audio_url,
                    "translated_audio": translated_audio_base64,
                },
            )

            if not audio_output:
                await manager.send_json(
                    websocket,
                    {
                        "type": "tts_status",
                        "error": "tts_failed",
                        "message": "Translated text is ready, but speech synthesis failed.",
                        "detected_language": detected_lang,
                        "original_transcript": original_text,
                        "translated_text": translated_text,
                        "target_language": target_lang,
                    },
                )

    except WebSocketDisconnect:
        _connection_target_lang.pop(conn_id, None)
        manager.disconnect(websocket)