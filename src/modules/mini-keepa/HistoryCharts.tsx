/** 価格と順位・出品者数を、同じ日付軸で表示する。 */
import { useLayoutEffect, useRef } from 'react';
import type { HistoryPoint } from '../../core/demo-data';
import { formatNumber, formatYen } from '../../core/ui/ProductDetails';

interface Series {
  label: string;
  color: string;
  values: number[];
  dashed?: boolean;
  rightAxis?: boolean;
}

export function HistoryCharts({ points, target }: { points: readonly HistoryPoint[]; target: number }) {
  const dates = points.map(({ date }) => date.slice(5).replace('-', '/'));
  return (
    <div className="chart-stack">
      <Chart title="価格（円）" dates={dates} series={[
        { label: 'カート価格', color: '--chart-buy-box', values: points.map(({ buyBox }) => buyBox) },
        { label: '新品最安', color: '--chart-new-low', values: points.map(({ newLow }) => newLow) },
        { label: '目標価格', color: '--chart-target', values: points.map(() => target), dashed: true },
      ]} />
      <Chart title="売れ筋順位（左軸）と出品者数（右軸）" dates={dates} reverseLeft series={[
        { label: '売れ筋順位', color: '--chart-rank', values: points.map(({ salesRank }) => salesRank) },
        { label: '出品者数', color: '--chart-sellers', values: points.map(({ sellers }) => sellers), rightAxis: true },
      ]} />
    </div>
  );
}

function Chart({ title, dates, series, reverseLeft = false }: {
  title: string;
  dates: string[];
  series: Series[];
  reverseLeft?: boolean;
}) {
  const element = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const canvas = element.current;
    if (!canvas) return;
    const redraw = () => drawChart(canvas, dates, series, reverseLeft);
    const resize = new ResizeObserver(redraw);
    const theme = new MutationObserver(redraw);
    resize.observe(canvas);
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    redraw();
    return () => { resize.disconnect(); theme.disconnect(); };
  }, [dates, series, reverseLeft]);

  const lastValues = series.map(({ label, values, color, dashed }) => ({
    label, value: values.at(-1), color, dashed,
  }));

  return (
    <figure className="chart">
      <figcaption className="chart-caption">{title}</figcaption>
      <div className="chart-legend">
        {lastValues.map(({ label, value, color, dashed }) => (
          <span key={label}>
            <i style={{ borderColor: `var(${color})`, borderTopStyle: dashed ? 'dashed' : 'solid' }} aria-hidden="true" />
            {label} {value === undefined ? '—' : (reverseLeft ? formatNumber(value) : formatYen(value))}
          </span>
        ))}
      </div>
      <canvas ref={element} className="chart-canvas" role="img"
        aria-label={`${dates[0]}から${dates.at(-1)}までの${title}の推移`} />
    </figure>
  );
}

function scale(values: number[]) {
  const min = Math.min(...values);
  const max = Math.max(...values);
  const margin = Math.max(1, Math.ceil((max - min) * 0.08));
  return { min: Math.max(0, min - margin), max: max + margin };
}

function drawChart(canvas: HTMLCanvasElement, dates: string[], series: Series[], reverseLeft: boolean) {
  const context = canvas.getContext('2d');
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  if (!context || width < 120 || !dates.length) return;
  const ratio = window.devicePixelRatio || 1;
  const styles = getComputedStyle(canvas);
  const color = (token: string) => styles.getPropertyValue(token).trim();
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  context.font = '11px system-ui';
  context.textBaseline = 'middle';

  const leftScale = scale(series.filter((line) => !line.rightAxis).flatMap(({ values }) => values));
  const rightValues = series.filter((line) => line.rightAxis).flatMap(({ values }) => values);
  const rightScale = rightValues.length ? scale(rightValues) : null;
  const left = Math.max(54, context.measureText(formatNumber(leftScale.max)).width + 10);
  const right = width - (rightScale ? Math.max(34, context.measureText(formatNumber(rightScale.max)).width + 10) : 21);
  const top = 12;
  const bottom = height - 25;
  const x = (index: number) => left + index / Math.max(1, dates.length - 1) * (right - left);

  context.strokeStyle = color('--border');
  context.fillStyle = color('--muted');
  for (let tick = 0; tick <= 4; tick++) {
    const fraction = tick / 4;
    const y = top + fraction * (bottom - top);
    context.beginPath();
    context.moveTo(left, y);
    context.lineTo(right, y);
    context.stroke();
    context.textAlign = 'right';
    const leftFraction = reverseLeft ? fraction : 1 - fraction;
    context.fillText(formatNumber(Math.round(leftScale.min + leftFraction * (leftScale.max - leftScale.min))), left - 7, y);
    if (rightScale) {
      context.textAlign = 'left';
      context.fillText(formatNumber(Math.round(rightScale.max - fraction * (rightScale.max - rightScale.min))), right + 7, y);
    }
  }

  context.textAlign = 'center';
  const tickCount = width < 440 ? 3 : 5;
  for (let tick = 0; tick < tickCount; tick++) {
    const index = Math.round(tick / (tickCount - 1) * (dates.length - 1));
    context.fillText(dates[index], x(index), bottom + 15);
  }

  for (const line of series) {
    const axis = line.rightAxis ? rightScale ?? leftScale : leftScale;
    context.beginPath();
    context.strokeStyle = color(line.color);
    context.lineWidth = 2;
    context.setLineDash(line.dashed ? [5, 4] : []);
    line.values.forEach((value, index) => {
      const fraction = (value - axis.min) / (axis.max - axis.min);
      const y = reverseLeft && !line.rightAxis ? top + fraction * (bottom - top) : bottom - fraction * (bottom - top);
      if (index === 0) context.moveTo(x(index), y);
      else context.lineTo(x(index), y);
    });
    context.stroke();
  }
}
