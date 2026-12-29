import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';

import { buildPage, handleMessage, type EngineHandle, type EngineProps } from './protocol';

/** Browser-Variante zum Entwickeln und Testen: gleiche Engine in einem iframe. */
export const EngineView = forwardRef<EngineHandle, EngineProps>(function EngineView({ hash, songId, onHome }, ref) {
  const frame = useRef<HTMLIFrameElement>(null);
  const home = useRef(onHome);
  const [page] = useState(() => buildPage(hash, songId));
  const send = (json: string) => frame.current?.contentWindow?.postMessage(json, '*');

  useImperativeHandle(ref, () => ({ command: (name) => send(JSON.stringify({ t: 'cmd', name })) }));
  useEffect(() => {
    home.current = onHome;
  });
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.source === frame.current?.contentWindow && typeof e.data === 'string')
        handleMessage(e.data, send, () => home.current?.());
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  return (
    <iframe ref={frame} title="Songbuch" srcDoc={page} allow="microphone; autoplay" style={{ flex: 1, border: 0, width: '100%' }} />
  );
});
