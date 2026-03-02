import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

const CONNECTION_STATUS = {
  CONNECTED: 'connected',
  RECONNECTING: 'reconnecting',
  CONNECTING: 'connecting',
  DISCONNECTED: 'disconnected'
};

export function useWebSocket({ onJsonMessage, onBinaryMessage }) {
  const [connectionStatus, setConnectionStatus] = useState(CONNECTION_STATUS.CONNECTING);
  const socketRef = useRef(null);
  const reconnectTimerRef = useRef(null);
  const reconnectAttemptsRef = useRef(0);
  const activeUrlIndexRef = useRef(0);
  const isUnmountingRef = useRef(false);

  const wsUrls = useMemo(() => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const configuredUrl = import.meta.env.VITE_WS_URL;
    const sameOriginProxyUrl = `${protocol}//${window.location.host}/ws`;
    const directBackendUrl = `${protocol}//localhost:8000/ws`;

    return [configuredUrl, sameOriginProxyUrl, directBackendUrl].filter(
      (url, index, list) => Boolean(url) && list.indexOf(url) === index
    );
  }, []);

  const connect = useCallback(() => {
    if (
      socketRef.current &&
      (socketRef.current.readyState === WebSocket.OPEN ||
        socketRef.current.readyState === WebSocket.CONNECTING)
    ) {
      return;
    }

    setConnectionStatus((prev) =>
      prev === CONNECTION_STATUS.CONNECTED ? CONNECTION_STATUS.CONNECTED : CONNECTION_STATUS.CONNECTING
    );

    const currentUrl = wsUrls[activeUrlIndexRef.current] || wsUrls[0];
    const socket = new WebSocket(currentUrl);
    socket.binaryType = 'arraybuffer';

    socket.onopen = () => {
      reconnectAttemptsRef.current = 0;
      setConnectionStatus(CONNECTION_STATUS.CONNECTED);
    };

    socket.onmessage = async (event) => {
      if (typeof event.data === 'string') {
        try {
          const payload = JSON.parse(event.data);
          onJsonMessage?.(payload);
        } catch {
          onJsonMessage?.({ error: 'invalid_json', message: 'Invalid JSON from server.' });
        }
        return;
      }

      const binaryData = event.data instanceof Blob ? await event.data.arrayBuffer() : event.data;
      onBinaryMessage?.(binaryData);
    };

    socket.onerror = () => {
      setConnectionStatus(CONNECTION_STATUS.RECONNECTING);
    };

    socket.onclose = () => {
      socketRef.current = null;

      if (isUnmountingRef.current) {
        setConnectionStatus(CONNECTION_STATUS.DISCONNECTED);
        return;
      }

      reconnectAttemptsRef.current += 1;
      setConnectionStatus(CONNECTION_STATUS.RECONNECTING);

      if (reconnectAttemptsRef.current % 2 === 0 && wsUrls.length > 1) {
        activeUrlIndexRef.current = (activeUrlIndexRef.current + 1) % wsUrls.length;
      }

      const retryDelay = Math.min(1000 * reconnectAttemptsRef.current, 5000);
      reconnectTimerRef.current = window.setTimeout(() => {
        connect();
      }, retryDelay);
    };

    socketRef.current = socket;
  }, [onBinaryMessage, onJsonMessage, wsUrls]);

  const sendJson = useCallback((payload) => {
    if (!socketRef.current || socketRef.current.readyState !== WebSocket.OPEN) return false;
    socketRef.current.send(JSON.stringify(payload));
    return true;
  }, []);

  const sendBinary = useCallback((buffer) => {
    if (!socketRef.current || socketRef.current.readyState !== WebSocket.OPEN) return false;
    socketRef.current.send(buffer);
    return true;
  }, []);

  useEffect(() => {
    connect();

    return () => {
      isUnmountingRef.current = true;
      if (reconnectTimerRef.current) {
        window.clearTimeout(reconnectTimerRef.current);
      }
      if (socketRef.current) {
        socketRef.current.close();
      }
    };
  }, [connect]);

  return {
    connectionStatus,
    sendJson,
    sendBinary
  };
}

export { CONNECTION_STATUS };
