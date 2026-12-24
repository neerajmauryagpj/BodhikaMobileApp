import { useState } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, G, Line, Polyline, Rect, Text as SvgText } from 'react-native-svg';
import { cardSurface } from '@/design-system/card-style';
import { colors, spacing } from '@/design-system/tokens';
import type { DashboardCharts } from '@/core/api/dashboard-api';

const plot = {
  left: 44,
  right: 308,
  top: 14,
  bottom: 144,
};

const gridFractions = [0, 0.25, 0.5, 0.75, 1];
const seriesColors = {
  present: '#00B95C',
  absent: '#EF4444',
  late: '#F59E0B',
  leave: '#8B5CF6',
  collection: '#2F80ED',
  outstanding: '#F97316',
  inquiries: '#7C5CFC',
  admitted: '#00B95C',
  submitted: '#00B95C',
  pending: '#F5B400',
  overdue: '#EF4444',
};

export function AdminDashboardCharts({
  charts,
  isLoading,
}: {
  charts: DashboardCharts | undefined;
  isLoading: boolean;
}) {
  const { width } = useWindowDimensions();

  if (!charts) {
    return (
      <View style={[cardSurface, styles.chartStateCard]}>
        <Text style={styles.chartStateText}>
          {isLoading ? 'Loading dashboard charts…' : 'Chart data is unavailable'}
        </Text>
      </View>
    );
  }

  const wide = width >= 820;
  const cardStyle = wide ? styles.chartCardWide : styles.chartCard;

  return (
    <View style={[styles.chartsGrid, wide && styles.chartsGridWide]}>
      <ChartCard
        style={cardStyle}
        title="Student Attendance Overview"
        subtitle="Today"
      >
        <ValueBars
          data={[
            { label: 'Present', value: charts.student_attendance.present, color: seriesColors.present },
            { label: 'Absent', value: charts.student_attendance.absent, color: seriesColors.absent },
            { label: 'Late', value: charts.student_attendance.late, color: seriesColors.late },
            { label: 'Leave', value: charts.student_attendance.leave, color: seriesColors.leave },
          ]}
        />
      </ChartCard>

      <ChartCard
        style={cardStyle}
        title="Fee Collection vs Outstanding"
        subtitle="Monthly comparison · Last 6 months"
      >
        <GroupedBarChart
          data={charts.fee_comparison.map((point) => ({
            label: point.label,
            values: [point.collection, point.outstanding],
          }))}
          series={[
            { label: 'Collection', color: seriesColors.collection },
            { label: 'Outstanding', color: seriesColors.outstanding },
          ]}
          formatAxisValue={formatCurrency}
        />
      </ChartCard>

      <ChartCard
        style={cardStyle}
        title="Class-wise Student Distribution"
        subtitle="Active students by class"
      >
        <ValueBars
          data={charts.class_distribution.map((point) => ({
            label: point.label,
            value: point.count,
            color: '#4F7DED',
          }))}
        />
      </ChartCard>

      <ChartCard
        style={cardStyle}
        title="Staff Attendance Trend"
        subtitle="Last 7 days"
      >
        <LineChart
          data={charts.staff_attendance.map((point) => ({
            label: point.label,
            values: [
              point.present,
              point.absent,
              point.late,
            ],
          }))}
          series={[
            { label: 'Present', color: seriesColors.present },
            { label: 'Absent', color: seriesColors.absent },
            { label: 'Late', color: seriesColors.late },
          ]}
        />
      </ChartCard>

      <ChartCard
        style={cardStyle}
        title="Admission Analytics"
        subtitle="Inquiry to admission · Last 6 months"
      >
        <GroupedBarChart
          data={charts.admission_analytics.map((point) => ({
            label: point.label,
            values: [point.inquiries, point.admitted],
          }))}
          series={[
            { label: 'Inquiries', color: seriesColors.inquiries },
            { label: 'Admitted', color: seriesColors.admitted },
          ]}
          formatAxisValue={(value) => String(Math.round(value))}
        />
      </ChartCard>

      <ChartCard
        style={cardStyle}
        title="Homework Completion"
        subtitle="Active assignments across the school"
      >
        <ValueBars
          data={[
            { label: 'Assigned', value: charts.homework_completion.assigned, color: '#4F7DED' },
            { label: 'Submitted', value: charts.homework_completion.submitted, color: seriesColors.submitted },
            { label: 'Pending', value: charts.homework_completion.pending, color: seriesColors.pending },
            { label: 'Overdue', value: charts.homework_completion.overdue, color: seriesColors.overdue },
          ]}
        />
      </ChartCard>
    </View>
  );
}

function ChartCard({
  children,
  style,
  subtitle,
  title,
}: {
  children: React.ReactNode;
  style: object;
  subtitle: string;
  title: string;
}) {
  return (
    <View style={[cardSurface, styles.chartCard, style]}>
      <Text style={styles.chartTitle}>{title}</Text>
      <Text style={styles.chartSubtitle}>{subtitle}</Text>
      <View style={styles.chartBody}>{children}</View>
    </View>
  );
}

function ValueBars({
  data,
}: {
  data: Array<{ label: string; value: number; color: string }>;
}) {
  const maximum = Math.max(1, ...data.map((item) => item.value));
  const [selectedLabel, setSelectedLabel] = useState<string | null>(null);

  if (!data.length) return <EmptyChart />;

  return (
    <View style={styles.valueBars}>
      {data.map((item) => (
        <Pressable
          key={item.label}
          accessibilityRole="button"
          accessibilityLabel={`${item.label}: ${item.value}`}
          onHoverIn={() => setSelectedLabel(item.label)}
          onHoverOut={() => setSelectedLabel(null)}
          onPress={() =>
            setSelectedLabel((current) => current === item.label ? null : item.label)
          }
          style={styles.valueBarRow}
        >
          <Text numberOfLines={1} style={styles.valueBarLabel}>
            {item.label}
          </Text>
          <View style={styles.valueBarTrack}>
            <View
              style={[
                styles.valueBarFill,
                {
                  width: `${(item.value / maximum) * 100}%`,
                  backgroundColor: item.color,
                },
              ]}
            />
          </View>
          <Text style={styles.valueBarValue}>{item.value}</Text>
        </Pressable>
      ))}
      <HoverDetails
        text={
          selectedLabel
            ? `${selectedLabel}: ${data.find((item) => item.label === selectedLabel)?.value ?? 0}`
            : null
        }
      />
    </View>
  );
}

function GroupedBarChart({
  data,
  series,
  formatAxisValue,
}: {
  data: Array<{ label: string; values: number[] }>;
  series: Array<{ label: string; color: string }>;
  formatAxisValue: (value: number) => string;
}) {
  const rawMaximum = Math.max(0, ...data.flatMap((point) => point.values));
  const maximum = roundedMaximum(rawMaximum);
  const plotWidth = plot.right - plot.left;
  const plotHeight = plot.bottom - plot.top;
  const bandWidth = data.length ? plotWidth / data.length : plotWidth;
  const barWidth = Math.min(12, (bandWidth * 0.72) / Math.max(1, series.length));
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const selectedPoint = selectedIndex === null ? null : data[selectedIndex];
  const tooltipText = selectedPoint
    ? `${selectedPoint.label} · ${series
        .map((item, index) => `${item.label}: ${formatAxisValue(selectedPoint.values[index] ?? 0)}`)
        .join(' · ')}`
    : null;

  if (!data.length) return <EmptyChart />;

  return (
    <View>
      <View style={styles.chartPlot}>
        <Svg width="100%" height={180} viewBox="0 0 320 180" preserveAspectRatio="none">
        {gridFractions.map((fraction) => {
          const y = plot.bottom - plotHeight * fraction;

          return (
            <G key={fraction}>
              <Line
                x1={plot.left}
                y1={y}
                x2={plot.right}
                y2={y}
                stroke="#DFE7F0"
                strokeDasharray="4,4"
              />
              <SvgText
                x={plot.left - 7}
                y={y + 3}
                fill={colors.textSecondary}
                fontSize={8}
                textAnchor="end"
              >
                {formatAxisValue(maximum * fraction)}
              </SvgText>
            </G>
          );
        })}
        <Line
          x1={plot.left}
          y1={plot.bottom}
          x2={plot.right}
          y2={plot.bottom}
          stroke="#8090A0"
          strokeWidth={1}
        />
        {data.map((point, index) => {
          const centerX = plot.left + bandWidth * (index + 0.5);
          const groupWidth = barWidth * series.length;
          const startX = centerX - groupWidth / 2;

          return (
            <G key={`${point.label}-${index}`}>
              {series.map((item, seriesIndex) => {
                const value = point.values[seriesIndex] ?? 0;
                const height = (value / maximum) * plotHeight;

                return (
                  <Rect
                    key={item.label}
                    x={startX + seriesIndex * barWidth}
                    y={plot.bottom - height}
                    width={Math.max(3, barWidth - 2)}
                    height={height}
                    rx={2}
                    fill={item.color}
                  />
                );
              })}
              <SvgText
                x={centerX}
                y={plot.bottom + 18}
                fill={colors.textSecondary}
                fontSize={9}
                textAnchor="middle"
              >
                {point.label}
              </SvgText>
            </G>
          );
        })}
        </Svg>
        <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
          {data.map((point, index) => (
            <Pressable
              key={`${point.label}-${index}`}
              accessibilityRole="button"
              accessibilityLabel={`${point.label}: ${series.map((item, seriesIndex) => `${item.label} ${formatAxisValue(point.values[seriesIndex] ?? 0)}`).join(', ')}`}
              onHoverIn={() => setSelectedIndex(index)}
              onHoverOut={() => setSelectedIndex(null)}
              onPress={() =>
                setSelectedIndex((current) => current === index ? null : index)
              }
              style={[
                styles.chartHitArea,
                {
                  left: `${((plot.left + index * bandWidth) / 320) * 100}%`,
                  width: `${(bandWidth / 320) * 100}%`,
                },
              ]}
            />
          ))}
        </View>
        <HoverTooltip text={tooltipText} />
      </View>
      <Legend series={series} />
    </View>
  );
}

function LineChart({
  data,
  series,
}: {
  data: Array<{ label: string; values: number[] }>;
  series: Array<{ label: string; color: string }>;
}) {
  const highestCount = Math.max(0, ...data.flatMap((point) => point.values));
  const maximum = Math.max(4, Math.ceil(highestCount / 4) * 4);
  const plotWidth = plot.right - plot.left;
  const plotHeight = plot.bottom - plot.top;
  const x = (index: number) =>
    data.length <= 1
      ? plot.left + plotWidth / 2
      : plot.left + (plotWidth * index) / (data.length - 1);
  const y = (value: number) =>
    plot.bottom - (Math.min(value, maximum) / maximum) * plotHeight;
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const selectedPoint = selectedIndex === null ? null : data[selectedIndex];
  const tooltipText = selectedPoint
    ? `${selectedPoint.label} · ${series
        .map((item, index) => `${item.label}: ${selectedPoint.values[index] ?? 0}`)
        .join(' · ')}`
    : null;

  if (!data.length) return <EmptyChart />;

  return (
    <View>
      <View style={styles.chartPlot}>
        <Svg width="100%" height={180} viewBox="0 0 320 180" preserveAspectRatio="none">
        {gridFractions.map((fraction) => {
          const gridY = plot.bottom - plotHeight * fraction;

          return (
            <G key={fraction}>
              <Line
                x1={plot.left}
                y1={gridY}
                x2={plot.right}
                y2={gridY}
                stroke="#DFE7F0"
                strokeDasharray="4,4"
              />
              <SvgText
                x={plot.left - 7}
                y={gridY + 3}
                fill={colors.textSecondary}
                fontSize={8}
                textAnchor="end"
              >
                {Math.round(maximum * fraction)}
              </SvgText>
            </G>
          );
        })}
        {series.map((item, seriesIndex) => {
          const points = data
            .map((point, index) => `${x(index)},${y(point.values[seriesIndex] ?? 0)}`)
            .join(' ');

          return (
            <G key={item.label}>
              {data.length > 1 ? (
                <Polyline
                  points={points}
                  fill="none"
                  stroke={item.color}
                  strokeWidth={2}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
              ) : null}
              {data.map((point, index) => (
                <Circle
                  key={`${point.label}-${index}`}
                  cx={x(index)}
                  cy={y(point.values[seriesIndex] ?? 0)}
                  r={3}
                  fill={colors.white}
                  stroke={item.color}
                  strokeWidth={2}
                />
              ))}
            </G>
          );
        })}
        {data.map((point, index) => (
          <SvgText
            key={`${point.label}-${index}`}
            x={x(index)}
            y={plot.bottom + 18}
            fill={colors.textSecondary}
            fontSize={9}
            textAnchor="middle"
          >
            {point.label}
          </SvgText>
        ))}
        </Svg>
        <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
          {data.map((point, index) => {
            const step = data.length <= 1 ? plotWidth : plotWidth / (data.length - 1);
            const left = index === 0 ? plot.left : x(index) - step / 2;
            const right = index === data.length - 1 ? plot.right : x(index) + step / 2;

            return (
              <Pressable
                key={`${point.label}-${index}`}
                accessibilityRole="button"
                accessibilityLabel={`${point.label}: ${series.map((item, seriesIndex) => `${item.label} ${point.values[seriesIndex] ?? 0}`).join(', ')}`}
                onHoverIn={() => setSelectedIndex(index)}
                onHoverOut={() => setSelectedIndex(null)}
                onPress={() =>
                  setSelectedIndex((current) => current === index ? null : index)
                }
                style={[
                  styles.chartHitArea,
                  {
                    left: `${(left / 320) * 100}%`,
                    width: `${((right - left) / 320) * 100}%`,
                  },
                ]}
              />
            );
          })}
        </View>
        <HoverTooltip text={tooltipText} />
      </View>
      <Legend series={series} />
    </View>
  );
}

function HoverDetails({ text }: { text: string | null }) {
  return (
    <Text accessibilityLiveRegion="polite" style={styles.hoverDetails}>
      {text ?? 'Hover or tap a data point to view stats'}
    </Text>
  );
}

function HoverTooltip({ text }: { text: string | null }) {
  if (!text) return null;

  return (
    <View pointerEvents="none" style={styles.chartTooltip}>
      <Text numberOfLines={1} style={styles.chartTooltipText}>
        {text}
      </Text>
    </View>
  );
}

function Legend({ series }: { series: Array<{ label: string; color: string }> }) {
  return (
    <View style={styles.legend}>
      {series.map((item) => (
        <View key={item.label} style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: item.color }]} />
          <Text style={styles.legendLabel}>{item.label}</Text>
        </View>
      ))}
    </View>
  );
}

function EmptyChart() {
  return <Text style={styles.emptyChart}>No records for this period</Text>;
}

function roundedMaximum(value: number) {
  if (value <= 0) return 1;
  const magnitude = 10 ** Math.floor(Math.log10(value));
  return Math.ceil(value / magnitude) * magnitude;
}

function formatCurrency(value: number) {
  if (value >= 1_000_000) {
    return `₹${(value / 1_000_000).toFixed(1)}m`;
  }
  if (value >= 1_000) {
    return `₹${(value / 1_000).toFixed(1)}k`;
  }
  return `₹${Math.round(value)}`;
}

const styles = StyleSheet.create({
  chartsGrid: {
    flexDirection: 'column',
    gap: spacing.md,
    marginTop: spacing.lg,
  },
  chartsGridWide: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  chartCard: {
    padding: spacing.md,
  },
  chartCardWide: {
    width: '48.5%',
  },
  chartTitle: {
    color: colors.textPrimary,
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '700',
  },
  chartSubtitle: {
    color: colors.textSecondary,
    fontSize: 11,
    marginTop: 2,
  },
  chartBody: {
    marginTop: spacing.sm,
  },
  chartPlot: {
    position: 'relative',
  },
  chartHitArea: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    backgroundColor: 'transparent',
  },
  chartTooltip: {
    position: 'absolute',
    top: spacing.xs,
    left: '16%',
    right: spacing.sm,
    zIndex: 2,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: 6,
    backgroundColor: 'rgba(15, 23, 42, 0.92)',
  },
  chartTooltipText: {
    color: colors.white,
    fontSize: 10,
    lineHeight: 14,
    textAlign: 'center',
  },
  hoverDetails: {
    minHeight: 18,
    color: colors.textPrimary,
    fontSize: 10,
    fontWeight: '600',
    textAlign: 'center',
    marginTop: spacing.xs,
  },
  chartStateCard: {
    minHeight: 76,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.md,
  },
  chartStateText: {
    color: colors.textSecondary,
    fontSize: 12,
    textAlign: 'center',
  },
  valueBars: {
    gap: spacing.sm,
  },
  valueBarRow: {
    minHeight: 24,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  valueBarLabel: {
    width: 82,
    color: colors.textSecondary,
    fontSize: 11,
  },
  valueBarTrack: {
    flex: 1,
    height: 9,
    overflow: 'hidden',
    borderRadius: 5,
    backgroundColor: '#EDF1F5',
  },
  valueBarFill: {
    height: '100%',
    borderRadius: 5,
  },
  valueBarValue: {
    width: 34,
    color: colors.textPrimary,
    fontSize: 11,
    fontWeight: '700',
    textAlign: 'right',
  },
  legend: {
    flexDirection: 'row',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: spacing.md,
    marginTop: -spacing.xs,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendLabel: {
    color: colors.textSecondary,
    fontSize: 10,
  },
  emptyChart: {
    color: colors.textSecondary,
    fontSize: 11,
    paddingVertical: spacing.lg,
    textAlign: 'center',
  },
});
