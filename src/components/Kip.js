import React from 'react';
import { Image, View } from 'react-native';
import { Reveal } from '../training/ui';
const sheets = [
  require('../../assets/atelier/k1.png'),
  require('../../assets/atelier/k2.png'),
  require('../../assets/atelier/k3.png'),
  require('../../assets/atelier/k4.png'),
];
export default function Kip({ pose = 0, size = 96 }) {
  const n = pose < 4 ? 2 : 3;
  const index = pose < 4 ? 0 : 1 + Math.floor((pose - 4) / 9);
  const cell = pose < 4 ? pose : (pose - 4) % 9;
  return (
    <Reveal key={pose}>
      <View pointerEvents="none" style={{ width: size, height: size, overflow: 'hidden' }}>
        <Image
          accessible={false}
          source={sheets[index]}
          resizeMode="stretch"
          style={{
            position: 'absolute',
            width: n * size,
            height: n * size,
            left: -(cell % n) * size,
            top: -Math.floor(cell / n) * size,
          }}
        />
      </View>
    </Reveal>
  );
}
