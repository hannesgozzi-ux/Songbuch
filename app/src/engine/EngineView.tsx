import * as WebBrowser from 'expo-web-browser';
import { forwardRef, useImperativeHandle, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { WebView } from 'react-native-webview';

import { C } from '../theme';
import { buildPage, handleMessage, type EngineHandle, type EngineProps } from './protocol';

// Sichere Herkunft (https), damit Mikrofon und eingebettete Player erlaubt sind.
const BASE_URL = 'https://hannesgozzi-ux.github.io/Songbuch/';

const openOutside = (url: string) => {
  if (/^https:\/\//.test(url)) WebBrowser.openBrowserAsync(url).catch(() => {});
};

export const EngineView = forwardRef<EngineHandle, EngineProps>(function EngineView({ hash, songId, onHome }, ref) {
  const web = useRef<WebView<object>>(null);
  const [page, setPage] = useState(() => buildPage(hash, songId));
  const send = (json: string) => web.current?.injectJavaScript(`window.__host&&window.__host.recv(${json});true;`);

  useImperativeHandle(ref, () => ({ command: (name) => send(JSON.stringify({ t: 'cmd', name })) }));

  // Das System beendet Webseiten bei wenig Speicher: mit aktuellen Daten neu aufbauen
  const rebuild = () => setPage(`${buildPage(hash, songId)}<!-- ${Date.now()} -->`);

  return (
    <WebView<object>
      ref={web}
      style={styles.fill}
      containerStyle={styles.fill}
      source={{ html: page, baseUrl: BASE_URL }}
      originWhitelist={['*']}
      onMessage={(e) => handleMessage(e.nativeEvent.data, send, onHome)}
      onShouldStartLoadWithRequest={(r) => {
        const inPage = r.url.startsWith(BASE_URL) || r.url.startsWith('about:') || r.isTopFrame === false;
        if (!inPage) openOutside(r.url);
        return inPage;
      }}
      onOpenWindow={(e) => openOutside(e.nativeEvent.targetUrl)}
      onContentProcessDidTerminate={rebuild}
      onRenderProcessGone={rebuild}
      mediaPlaybackRequiresUserAction={false}
      allowsInlineMediaPlayback
      mediaCapturePermissionGrantType="grant"
      hideKeyboardAccessoryView
      contentInsetAdjustmentBehavior="never"
      decelerationRate="normal"
      startInLoadingState
      renderLoading={() => (
        <View style={[StyleSheet.absoluteFill, styles.loading]}>
          <ActivityIndicator color={C.lamp} />
        </View>
      )}
    />
  );
});

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: C.bg },
  loading: { alignItems: 'center', justifyContent: 'center', backgroundColor: C.bg },
});
