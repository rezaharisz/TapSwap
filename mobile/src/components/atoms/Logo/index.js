import React from 'react';
import Svg, { Circle, Path } from 'react-native-svg';
import mark from '../../../assets/app-icons/logo-mark';

// The app mark (same shapes as the launcher icon).
// Default is for light screens: violet arrows. On the violet splash pass arrowColor="#fff".
const Logo = ({ size = 64, arrowColor = mark.colors.coinRing, coinColor = mark.colors.coin }) => {
  const { x, y } = mark.center;
  const { extent, coin } = mark;
  return (
    <Svg width={size} height={size} viewBox={`${extent.x} ${extent.y} ${extent.size} ${extent.size}`}>
      {mark.arrows.map(a => (
        <React.Fragment key={a.arc}>
          <Path d={a.arc} fill="none" stroke={arrowColor} strokeWidth={mark.arrowWidth} strokeLinecap="round" />
          <Path d={a.head} fill={arrowColor} stroke={arrowColor} strokeWidth={16} strokeLinejoin="round" />
        </React.Fragment>
      ))}
      <Circle cx={x} cy={y} r={coin.r} fill={coinColor} />
      <Circle cx={x} cy={y} r={coin.ringR} fill="none" stroke={mark.colors.coinRing} strokeWidth={coin.ringWidth} />
    </Svg>
  );
};

export { Logo };
