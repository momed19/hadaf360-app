// Hadaf 360 — safety net: a render error or an uncaught JS error shows a small message screen
// (with the error text, so it can be reported) instead of closing the app
import React from 'react';
import { View, ScrollView, Pressable, Text as RNText } from 'react-native';

const bus = { fn: null };
try {
  const EU = global.ErrorUtils;
  if (EU && EU.getGlobalHandler) {
    const prev = EU.getGlobalHandler();
    EU.setGlobalHandler((e, fatal) => {
      if (bus.fn) { try { bus.fn(e); return; } catch (x) { /* fall through */ } }
      prev(e, fatal);
    });
  }
} catch (e) { /* ignore */ }

export default class Guard extends React.Component {
  constructor(p) { super(p); this.state = { err: null }; }
  static getDerivedStateFromError(err) { return { err }; }
  componentDidMount() { if (!this.props.quiet) bus.fn = (e) => this.setState({ err: e }); }
  componentWillUnmount() { if (bus.fn && !this.props.quiet) bus.fn = null; }
  componentDidCatch(err) { if (this.props.onError) this.props.onError(err); }
  render() {
    const { err } = this.state;
    if (!err) return this.props.children;
    if (this.props.quiet) return null; // e.g. the intro: just skip it
    const msg = String((err && err.message) || err) + '\n\n' + String((err && err.stack) || '').split('\n').slice(0, 8).join('\n');
    return (
      <View style={{ flex: 1, backgroundColor: '#001E28', padding: 22, paddingTop: 70 }}>
        <RNText style={{ color: '#fff', fontSize: 20, fontWeight: 'bold', textAlign: 'center' }}>Hadaf 360</RNText>
        <RNText style={{ color: '#FFB400', fontSize: 15, textAlign: 'center', marginTop: 8 }}>حدث خطأ — صوّر هذه الشاشة وأرسلها لنا</RNText>
        <ScrollView style={{ marginTop: 16, backgroundColor: 'rgba(255,255,255,.08)', borderRadius: 12 }} contentContainerStyle={{ padding: 12 }}>
          <RNText selectable style={{ color: '#ffb3c6', fontSize: 12 }}>{msg}</RNText>
        </ScrollView>
        <Pressable onPress={() => this.setState({ err: null })} style={{ marginTop: 16, backgroundColor: '#FF0046', borderRadius: 12, padding: 13, alignItems: 'center' }}>
          <RNText style={{ color: '#fff', fontWeight: 'bold', fontSize: 15 }}>إعادة المحاولة</RNText>
        </Pressable>
      </View>
    );
  }
}
