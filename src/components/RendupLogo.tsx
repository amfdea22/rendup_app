import React from 'react';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';

interface RendupLogoProps {
  size?: number;
}

export function RendupLogo({ size = 38 }: RendupLogoProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64">
      <Defs>
        <LinearGradient id="ruArch" x1="0.1" y1="0.1" x2="0.95" y2="0.9">
          <Stop offset="0" stopColor="#2563EB" />
          <Stop offset="0.45" stopColor="#0EA5E9" />
          <Stop offset="0.72" stopColor="#7DD3FC" />
          <Stop offset="1" stopColor="#1D4ED8" />
        </LinearGradient>
        <LinearGradient id="ruLeg" x1="0.2" y1="0" x2="0.9" y2="1">
          <Stop offset="0" stopColor="#0284C7" />
          <Stop offset="0.55" stopColor="#2563EB" />
          <Stop offset="1" stopColor="#38BDF8" />
        </LinearGradient>
        <LinearGradient id="ruArrow" x1="0.05" y1="0.95" x2="0.95" y2="0.1">
          <Stop offset="0" stopColor="#1E40AF" />
          <Stop offset="0.45" stopColor="#2563EB" />
          <Stop offset="0.82" stopColor="#38BDF8" />
          <Stop offset="1" stopColor="#BAE6FD" />
        </LinearGradient>
        <LinearGradient id="ruEdge" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#BAE6FD" stopOpacity="0.85" />
          <Stop offset="1" stopColor="#38BDF8" stopOpacity="0.15" />
        </LinearGradient>
      </Defs>
      <Path
        fill="url(#ruArch)"
        d="M13 22.8 16.4 14.6C17.9 11.2 21.1 9.5 25.5 9.5H41.6C52 9.5 58.6 15.5 58.6 24.3C58.6 31.5 53.7 36.9 45.9 38.5L56.6 53.5H42.8L29.2 38.1L36.8 29.5H41.3C45.3 29.5 47.8 27.4 47.8 24.2C47.8 21 45.3 19 41.3 19H21.4C17.7 19 14.8 20.4 13 22.8Z"
      />
      <Path
        fill="url(#ruLeg)"
        opacity={0.85}
        d="M29.2 38.1 36.8 29.5 45.9 38.5 56.6 53.5H42.8Z"
      />
      <Path
        fill="none"
        stroke="url(#ruEdge)"
        strokeWidth={1.2}
        strokeLinecap="round"
        d="M18.5 11.2H41.4C50.6 11.2 56.8 16.4 57.2 24"
      />
      <Path
        fill="url(#ruArrow)"
        d="M4.2 56.2 13.8 32.4C15.6 27.9 19.4 25.5 24.8 25.5H37.2L28.4 37.2L27.5 32.4L4.2 56.2Z"
      />
    </Svg>
  );
}
