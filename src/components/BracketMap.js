// Hadaf 360 — TV-style knockout map: two sides, flags/badges only, trophy in the middle, champion in gold
// teams: 16 {id,n,l} in bracket order; w: [[8 ids],[4],[2],[1]] winners; onPick(round, match, id) makes it tappable
import React from 'react';
import { View, Image, Pressable } from 'react-native';
import Svg, { Path, Circle } from 'react-native-svg';
import Text from './Text';
import { useApp } from '../i18n';
import { teamName } from '../data/names';
import { GOLD } from '../theme';

const BX = [[70, 190, 310, 418], [930, 810, 690, 582]];
const bmY = (r, i) => (r === 0 ? 70 + i * 108 : (bmY(r - 1, 2 * i) + bmY(r - 1, 2 * i + 1)) / 2);
const RL = ['r16', 'rQF', 'rSF'];

export default function BracketMap({ teams, w, onPick, title, width }) {
  const { t, lang } = useApp();
  const W = width, H = W * 0.9, sx = W / 1000, sy = H / 900;
  const byId = (id) => teams.find((x) => x && x.id === id) || null;
  const nodes = [], labels = [];
  let d = '';
  for (let side = 0; side < 2; side++) {
    for (let r = 0; r < 4; r++) {
      const per = 8 >> r;
      for (let i = 0; i < per; i++) {
        const k = side * per + i, j = Math.floor(k / 2), x = BX[side][r], y = bmY(r, i);
        const tm = r === 0 ? teams[k] || null : (w[r - 1] && w[r - 1][k] ? byId(w[r - 1][k]) : null);
        const dec = w[r] && w[r][j], win = !!tm && dec === tm.id, lose = !!tm && !!dec && !win;
        if (r < 3 && i % 2 === 0) { const y2 = bmY(r, i + 1), xn = BX[side][r + 1], xm = (x + xn) / 2; d += 'M' + x + ' ' + y + 'H' + xm + 'V' + y2 + 'H' + x + 'M' + xm + ' ' + ((y + y2) / 2) + 'H' + xn; }
        const size = W * (r === 3 ? 0.105 : 0.086);
        nodes.push(
          <Pressable key={'n' + side + r + i} disabled={!tm || !onPick} onPress={() => onPick && tm && onPick(r, j, tm.id)}
            style={{ position: 'absolute', left: x * sx - size / 2, top: y * sy - size / 2, width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
              backgroundColor: tm ? '#fff' : 'rgba(255,255,255,0.07)', borderWidth: win ? 3 : 1.5, borderStyle: tm ? 'solid' : 'dashed',
              borderColor: win ? GOLD : tm ? 'rgba(255,255,255,0.75)' : 'rgba(255,255,255,0.35)', opacity: lose ? 0.42 : 1 }}>
            {tm ? <Image source={{ uri: tm.l }} style={{ width: size * 0.74, height: size * 0.74 }} resizeMode="contain" /> : <Text style={{ color: 'rgba(255,255,255,0.55)', fontWeight: '800', fontSize: size * 0.4 }}>?</Text>}
          </Pressable>
        );
      }
      if (r < 3) labels.push(<Lbl key={'l' + side + r} x={BX[side][r] * sx} y={872 * sy} w={W * 0.16} size={Math.max(8, W * 0.022)} color="rgba(255,255,255,0.55)">{t(RL[r])}</Lbl>);
    }
  }
  const ch = w[3] && w[3][0] ? byId(w[3][0]) : null, cs = W * 0.15;
  return (
    <View style={{ width: W, height: H, borderRadius: 18, overflow: 'hidden', backgroundColor: '#04283A', alignSelf: 'center' }}>
      <Svg width={W} height={H} viewBox="0 0 1000 900" preserveAspectRatio="none" style={{ position: 'absolute', left: 0, top: 0 }}>
        <Circle cx="500" cy="430" r="330" fill="#0F5168" fillOpacity="0.45" />
        <Path d={d} stroke="rgba(255,255,255,0.4)" strokeWidth={1.6 / sx} fill="none" />
        <Path d="M418 448H462M582 448H538" stroke={GOLD} strokeWidth={1.6 / sx} fill="none" />
      </Svg>
      {nodes}
      {labels}
      <Lbl x={500 * sx} y={240 * sy} w={W * 0.3} size={W * 0.11}>🏆</Lbl>
      <Lbl x={500 * sx} y={365 * sy} w={W * 0.3} size={Math.max(10, W * 0.032)} color={GOLD}>{title || t('rFinal')}</Lbl>
      <Lbl x={500 * sx} y={448 * sy} w={W * 0.1} size={Math.max(9, W * 0.026)} color="rgba(255,255,255,0.75)">VS</Lbl>
      <View style={{ position: 'absolute', left: 500 * sx - cs / 2, top: 600 * sy - cs / 2, width: cs, height: cs, borderRadius: cs / 2, alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
        backgroundColor: ch ? '#fff' : 'rgba(255,255,255,0.07)', borderWidth: 3, borderColor: GOLD, borderStyle: ch ? 'solid' : 'dashed' }}>
        {ch ? <Image source={{ uri: ch.l }} style={{ width: cs * 0.74, height: cs * 0.74 }} resizeMode="contain" /> : <Text style={{ color: 'rgba(255,255,255,0.6)', fontWeight: '800', fontSize: cs * 0.35 }}>?</Text>}
      </View>
      <Lbl x={500 * sx} y={705 * sy} w={W * 0.34} size={Math.max(11, W * 0.034)} color={GOLD}>{ch ? teamName(ch.n, lang) : t('champion')}</Lbl>
    </View>
  );
}

function Lbl({ x, y, w, size, color = '#fff', children }) {
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: x - w / 2, top: y - size * 0.75, width: w, alignItems: 'center' }}>
      <Text numberOfLines={1} style={{ color, fontSize: size, fontWeight: '800', textAlign: 'center' }}>{children}</Text>
    </View>
  );
}
