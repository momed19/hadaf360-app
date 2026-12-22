// YouTube / Blogger-hosted videos: played in a WebView (they have no direct file).
import React from 'react';
import { WebView } from 'react-native-webview';
import { useApp } from './data';

export default function Embed({ uri, style, autoplay }) {
  const { feed } = useApp();
  const site = (feed && feed.page && feed.page.blog) || 'https://www.blogger.com';
  const src = uri + (uri.includes('?') ? '&' : '?') + 'playsinline=1' + (autoplay ? '&autoplay=1' : '');
  return <WebView source={{ uri: src, headers: { Referer: site } }} style={[{ backgroundColor: '#000' }, style]} allowsInlineMediaPlayback mediaPlaybackRequiresUserAction={!autoplay} allowsFullscreenVideo javaScriptEnabled domStorageEnabled />;
}
