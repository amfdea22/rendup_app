import React, { useMemo, useState } from 'react';
import { LayoutChangeEvent, StyleSheet, Text, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  G,
  Line,
  LinearGradient,
  Path,
  Rect,
  Stop,
  Text as SvgText,
} from 'react-native-svg';
import { ThemeColors } from '../theme/colors';
import { useTheme } from '../theme/ThemeContext';
import { fonts } from '../theme/typography';

export const CHART_PALETTE = [
  '#4169e1',
  '#22c55e',
  '#facc15',
  '#a855f7',
  '#06b6d4',
  '#f97316',
];

/* ==================== 1. DONUT CHART ==================== */
export interface DonutSlice {
  label: string;
  value: number;
  pct: number;
  formattedValue: string;
}

interface AllocationDonutChartProps {
  slices: DonutSlice[];
  centerTitle: string;
  centerSubtitle: string;
}

export function AllocationDonutChart({
  slices,
  centerTitle,
  centerSubtitle,
}: AllocationDonutChartProps) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const size = 152;
  const strokeWidth = 20;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  const validSlices = slices.filter((s) => s.pct > 0);
  let cumulativePct = 0;

  return (
    <View style={styles.donutWrap}>
      <View style={styles.donutSvgBox}>
        <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={colors.bgElevated}
            strokeWidth={strokeWidth}
            fill="none"
          />
          <G transform={`rotate(-90 ${size / 2} ${size / 2})`}>
            {validSlices.map((slice, i) => {
              const segLen = (Math.min(100, slice.pct) / 100) * circumference;
              const offset = -(cumulativePct / 100) * circumference;
              cumulativePct += slice.pct;
              return (
                <Circle
                  key={slice.label}
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  stroke={CHART_PALETTE[i % CHART_PALETTE.length]}
                  strokeWidth={strokeWidth}
                  strokeDasharray={`${Math.max(2, segLen - 1.5)} ${circumference}`}
                  strokeDashoffset={offset}
                  strokeLinecap="butt"
                  fill="none"
                />
              );
            })}
          </G>
        </Svg>
        <View style={styles.donutCenter}>
          <Text style={styles.donutCenterSub}>{centerSubtitle}</Text>
          <Text style={styles.donutCenterVal} numberOfLines={1} adjustsFontSizeToFit>
            {centerTitle}
          </Text>
        </View>
      </View>

      <View style={styles.donutLegend}>
        {validSlices.map((slice, i) => (
          <View key={slice.label} style={styles.legendRow}>
            <View style={styles.legendLeft}>
              <View
                style={[
                  styles.legendDot,
                  { backgroundColor: CHART_PALETTE[i % CHART_PALETTE.length] },
                ]}
              />
              <Text style={styles.legendLabel} numberOfLines={1}>
                {slice.label}
              </Text>
            </View>
            <View style={styles.legendRight}>
              <Text style={styles.legendVal}>{slice.formattedValue}</Text>
              <Text style={styles.legendPct}>
                {slice.pct.toLocaleString('pt-BR', {
                  minimumFractionDigits: 1,
                  maximumFractionDigits: 1,
                })}
                %
              </Text>
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

/* ==================== 2. DUAL AREA / LINE CHART ==================== */
export interface LinePoint {
  label: string;
  primary: number;
  secondary?: number;
}

interface DualAreaLineChartProps {
  points: LinePoint[];
  primaryLabel: string;
  secondaryLabel?: string;
  primaryColor?: string;
  secondaryColor?: string;
  formatValue: (v: number) => string;
  gradientId: string;
}

export function DualAreaLineChart({
  points,
  primaryLabel,
  secondaryLabel,
  primaryColor,
  secondaryColor,
  formatValue,
  gradientId,
}: DualAreaLineChartProps) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [chartWidth, setChartWidth] = useState(320);

  const pColor = primaryColor || colors.royal;
  const sColor = secondaryColor || colors.textMuted;

  const handleLayout = (e: LayoutChangeEvent) => {
    const w = Math.floor(e.nativeEvent.layout.width);
    if (w > 120 && Math.abs(w - chartWidth) > 4) {
      setChartWidth(w);
    }
  };

  if (!points.length) return null;

  const height = 185;
  const padTop = 18;
  const padBottom = 28;
  const padLeft = 10;
  const padRight = 10;
  const plotW = Math.max(100, chartWidth - padLeft - padRight);
  const plotH = height - padTop - padBottom;

  const allVals: number[] = [];
  points.forEach((p) => {
    allVals.push(p.primary);
    if (typeof p.secondary === 'number') allVals.push(p.secondary);
  });
  const rawMin = Math.min(0, ...allVals);
  const rawMax = Math.max(...allVals);
  const span = rawMax - rawMin || 1;
  const maxVal = rawMax + span * 0.1;
  const minVal = rawMin;
  const range = maxVal - minVal || 1;

  const xFor = (idx: number) =>
    points.length === 1
      ? padLeft + plotW / 2
      : padLeft + (idx / (points.length - 1)) * plotW;
  const yFor = (val: number) => padTop + plotH - ((val - minVal) / range) * plotH;

  const primaryCoords = points.map((p, i) => ({ x: xFor(i), y: yFor(p.primary) }));
  const primaryLine = primaryCoords
    .map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(' ');
  const areaPath =
    primaryCoords.length > 0
      ? `${primaryLine} L ${primaryCoords[primaryCoords.length - 1].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} L ${primaryCoords[0].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} Z`
      : '';

  const hasSecondary = points.some((p) => typeof p.secondary === 'number');
  const secondaryCoords = hasSecondary
    ? points.map((p, i) => ({ x: xFor(i), y: yFor(p.secondary ?? 0) }))
    : [];
  const secondaryLine = secondaryCoords
    .map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(' ');

  const latest = points[points.length - 1];

  return (
    <View onLayout={handleLayout}>
      <View style={styles.lineLegendRow}>
        <View style={styles.lineLegendItem}>
          <View style={[styles.legendDot, { backgroundColor: pColor }]} />
          <Text style={styles.lineLegendText}>
            {primaryLabel}:{' '}
            <Text style={{ color: pColor, fontFamily: fonts.bold }}>
              {formatValue(latest.primary)}
            </Text>
          </Text>
        </View>
        {hasSecondary && secondaryLabel && (
          <View style={styles.lineLegendItem}>
            <View style={[styles.legendDash, { backgroundColor: sColor }]} />
            <Text style={styles.lineLegendText}>
              {secondaryLabel}:{' '}
              <Text style={{ color: colors.textPrimary, fontFamily: fonts.bold }}>
                {formatValue(latest.secondary ?? 0)}
              </Text>
            </Text>
          </View>
        )}
      </View>

      <Svg width={chartWidth} height={height}>
        <Defs>
          <LinearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor={pColor} stopOpacity={0.32} />
            <Stop offset="100%" stopColor={pColor} stopOpacity={0.02} />
          </LinearGradient>
        </Defs>

        {/* Horizontal gridlines */}
        {[0, 0.5, 1].map((t) => {
          const y = padTop + plotH * t;
          return (
            <Line
              key={`grid-${t}`}
              x1={padLeft}
              y1={y}
              x2={chartWidth - padRight}
              y2={y}
              stroke={colors.borderSubtle}
              strokeWidth={1}
            />
          );
        })}

        {/* Area fill */}
        {areaPath !== '' && <Path d={areaPath} fill={`url(#${gradientId})`} />}

        {/* Secondary dashed line */}
        {secondaryLine !== '' && (
          <Path
            d={secondaryLine}
            fill="none"
            stroke={sColor}
            strokeWidth={2}
            strokeDasharray="5,4"
          />
        )}

        {/* Primary line */}
        {primaryLine !== '' && (
          <Path
            d={primaryLine}
            fill="none"
            stroke={pColor}
            strokeWidth={2.6}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        )}

        {/* Dots */}
        {primaryCoords.map((c, idx) => (
          <Circle
            key={`pt-${idx}`}
            cx={c.x}
            cy={c.y}
            r={4}
            fill={colors.bgSurface}
            stroke={pColor}
            strokeWidth={2.2}
          />
        ))}

        {/* X-axis labels */}
        {points.map((p, idx) => {
          const step = points.length > 6 ? Math.ceil(points.length / 5) : 1;
          if (idx % step !== 0 && idx !== points.length - 1) return null;
          return (
            <SvgText
              key={`xlbl-${idx}`}
              x={xFor(idx)}
              y={height - 6}
              fontSize={10}
              fill={colors.textMuted}
              textAnchor={
                idx === 0 ? 'start' : idx === points.length - 1 ? 'end' : 'middle'
              }
            >
              {p.label}
            </SvgText>
          );
        })}
      </Svg>
    </View>
  );
}

/* ==================== 3. VERTICAL BAR CHART ==================== */
export interface BarDatum {
  label: string;
  value: number;
  formattedValue: string;
}

interface VerticalBarChartProps {
  bars: BarDatum[];
  barColor?: string;
}

export function VerticalBarChart({ bars, barColor }: VerticalBarChartProps) {
  const { colors } = useTheme();
  const [chartWidth, setChartWidth] = useState(320);
  const fill = barColor || colors.emerald;

  const handleLayout = (e: LayoutChangeEvent) => {
    const w = Math.floor(e.nativeEvent.layout.width);
    if (w > 120 && Math.abs(w - chartWidth) > 4) {
      setChartWidth(w);
    }
  };

  if (!bars.length) return null;

  const height = 172;
  const padTop = 22;
  const padBottom = 26;
  const padX = 12;
  const plotW = Math.max(100, chartWidth - padX * 2);
  const plotH = height - padTop - padBottom;
  const maxVal = Math.max(0.01, ...bars.map((b) => b.value));

  const slotW = plotW / bars.length;
  const barW = Math.min(40, Math.max(14, slotW * 0.52));

  return (
    <View onLayout={handleLayout}>
      <Svg width={chartWidth} height={height}>
        <Line
          x1={padX}
          y1={padTop + plotH}
          x2={chartWidth - padX}
          y2={padTop + plotH}
          stroke={colors.borderStrong}
          strokeWidth={1}
        />

        {bars.map((bar, idx) => {
          const barH = Math.max(4, (bar.value / maxVal) * plotH);
          const x = padX + idx * slotW + (slotW - barW) / 2;
          const y = padTop + plotH - barH;
          const centerX = x + barW / 2;
          return (
            <G key={`${bar.label}-${idx}`}>
              <Rect
                x={x}
                y={y}
                width={barW}
                height={barH}
                rx={6}
                ry={6}
                fill={fill}
              />
              <SvgText
                x={centerX}
                y={Math.max(12, y - 6)}
                fontSize={10}
                fontWeight="700"
                fill={colors.textPrimary}
                textAnchor="middle"
              >
                {bar.formattedValue}
              </SvgText>
              <SvgText
                x={centerX}
                y={height - 6}
                fontSize={10}
                fill={colors.textMuted}
                textAnchor="middle"
              >
                {bar.label}
              </SvgText>
            </G>
          );
        })}
      </Svg>
    </View>
  );
}

/* ==================== 4. SCORE GAUGE CHART ==================== */
interface ScoreGaugeChartProps {
  score: number;
}

export function ScoreGaugeChart({ score }: ScoreGaugeChartProps) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const clamped = Math.max(0, Math.min(100, score));
  const size = 128;
  const strokeWidth = 13;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashLen = (clamped / 100) * circumference;

  const ringColor =
    clamped >= 75 ? colors.emerald : clamped >= 50 ? colors.gold : colors.red;

  return (
    <View style={styles.gaugeBox}>
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={colors.bgElevated}
          strokeWidth={strokeWidth}
          fill="none"
        />
        <G transform={`rotate(-90 ${size / 2} ${size / 2})`}>
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={ringColor}
            strokeWidth={strokeWidth}
            strokeDasharray={`${dashLen} ${circumference}`}
            strokeLinecap="round"
            fill="none"
          />
        </G>
      </Svg>
      <View style={styles.gaugeCenter}>
        <Text style={[styles.gaugeVal, { color: ringColor }]}>{clamped}</Text>
        <Text style={styles.gaugeSub}>de 100</Text>
      </View>
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    donutWrap: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 16,
      flexWrap: 'wrap',
    },
    donutSvgBox: {
      width: 152,
      height: 152,
      alignItems: 'center',
      justifyContent: 'center',
      alignSelf: 'center',
    },
    donutCenter: {
      position: 'absolute',
      alignItems: 'center',
      justifyContent: 'center',
      width: 98,
    },
    donutCenterSub: {
      fontFamily: fonts.semiBold,
      fontSize: 10,
      color: colors.textMuted,
      textTransform: 'uppercase',
    },
    donutCenterVal: {
      fontFamily: fonts.titleExtraBold,
      fontSize: 14,
      color: colors.textPrimary,
      marginTop: 2,
    },
    donutLegend: {
      flex: 1,
      minWidth: 140,
      gap: 10,
    },
    legendRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 8,
    },
    legendLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      flex: 1,
    },
    legendDot: {
      width: 10,
      height: 10,
      borderRadius: 5,
    },
    legendDash: {
      width: 12,
      height: 3,
      borderRadius: 2,
    },
    legendLabel: {
      fontFamily: fonts.bold,
      fontSize: 13,
      color: colors.textPrimary,
      flex: 1,
    },
    legendRight: {
      alignItems: 'flex-end',
    },
    legendVal: {
      fontFamily: fonts.bold,
      fontSize: 12,
      color: colors.textPrimary,
    },
    legendPct: {
      fontFamily: fonts.semiBold,
      fontSize: 11,
      color: colors.textMuted,
    },
    lineLegendRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 14,
      marginBottom: 8,
    },
    lineLegendItem: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    lineLegendText: {
      fontFamily: fonts.regular,
      fontSize: 12,
      color: colors.textSecondary,
    },
    gaugeBox: {
      width: 128,
      height: 128,
      alignItems: 'center',
      justifyContent: 'center',
    },
    gaugeCenter: {
      position: 'absolute',
      alignItems: 'center',
      justifyContent: 'center',
    },
    gaugeVal: {
      fontFamily: fonts.titleExtraBold,
      fontSize: 30,
      lineHeight: 34,
    },
    gaugeSub: {
      fontFamily: fonts.semiBold,
      fontSize: 11,
      color: colors.textMuted,
    },
  });
