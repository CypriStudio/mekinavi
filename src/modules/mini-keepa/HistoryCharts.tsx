/** 価格と順位・出品者数を、同じ日付軸で表示する。 */
import { useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { Dispatch, KeyboardEvent, PointerEvent, SetStateAction } from 'react';
import type { HistoryPoint } from '../../core/demo-data';
import { formatNumber, formatYen } from '../../core/ui/ProductDetails';

interface Series {
  label: string;
  color: string;
  values: number[];
  dashed?: boolean;
  rightAxis?: boolean;
}

const plot = { left: 65, right: 40, top: 12, bottom: 25 };

export function HistoryCharts({ points, target }: { points: readonly HistoryPoint[]; target: number }) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const descriptionId = useId();
  const dates = useMemo(() => points.map(({ date }) => date.slice(5).replace('-', '/')), [points]);
  const prices = useMemo(() => [
    { label: 'カート価格', color: '--chart-buy-box', values: points.map(({ buyBox }) => buyBox) },
    { label: '新品最安', color: '--chart-new-low', values: points.map(({ newLow }) => newLow) },
    ...(target > 0 ? [{ label: '目標価格', color: '--chart-target', values: points.map(() => target), dashed: true }] : []),
  ], [points, target]);
  const ranking = useMemo(() => [
    { label: '売れ筋順位', color: '--chart-rank', values: points.map(({ salesRank }) => salesRank) },
    { label: '出品者数', color: '--chart-sellers', values: points.map(({ sellers }) => sellers), rightAxis: true },
  ], [points]);
  if (!points.length) return <p className="muted">表示できる価格履歴がありません。価格更新で記録を追加できます。</p>;

  const index = activeIndex === null ? null : Math.min(activeIndex, points.length - 1);
  const point = points[index ?? points.length - 1];
  const readout = [
    ['カート価格', formatYen(point.buyBox)], ['新品最安', point.newLow > 0 ? formatYen(point.newLow) : '—'],
    ['売れ筋順位', point.salesRank > 0 ? `${formatNumber(point.salesRank)}位` : '—'],
    ['出品者数', `${formatNumber(point.sellers)}人`],
  ];
  const interaction = {
    activeIndex: index, setActiveIndex, descriptionId,
    valueText: [point.date, ...readout.map(([label, value]) => `${label} ${value}`)].join('、'),
  };
  return (
    <div className="chart-stack">
      <p id={descriptionId} className="small muted">グラフにカーソルを合わせるか、タップまたは矢印キーで日付を選べます。</p>
      <div className="chart-readout" data-active={index !== null} role="group" aria-label="両チャートの参照値">
        <time dateTime={point.date}>{point.date.replaceAll('-', '/')}</time>
        <dl>
          {readout.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
        </dl>
      </div>
      <Chart title="価格（円）" dates={dates} series={prices} {...interaction} />
      <Chart title="売れ筋順位（左軸）と出品者数（右軸）" dates={dates} reverseLeft series={ranking} {...interaction} />
    </div>
  );
}

function Chart({
  title, dates, series, activeIndex, setActiveIndex, descriptionId, valueText, reverseLeft = false,
}: {
  title: string;
  dates: string[];
  series: Series[];
  reverseLeft?: boolean;
  activeIndex: number | null;
  setActiveIndex: Dispatch<SetStateAction<number | null>>;
  descriptionId: string;
  valueText: string;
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
  const lastIndex = dates.length - 1;
  const constrain = (index: number) => Math.max(0, Math.min(lastIndex, index));

  function selectPointer(event: PointerEvent<HTMLCanvasElement>) {
    const bounds = event.currentTarget.getBoundingClientRect();
    const fraction = (event.clientX - bounds.left - plot.left) / Math.max(1, bounds.width - plot.left - plot.right);
    setActiveIndex(constrain(Math.round(fraction * lastIndex)));
  }

  function selectKey(event: KeyboardEvent<HTMLCanvasElement>) {
    const index = activeIndex ?? lastIndex;
    switch (event.key) {
      case 'ArrowLeft': case 'ArrowDown': setActiveIndex(constrain(index - 1)); break;
      case 'ArrowRight': case 'ArrowUp': setActiveIndex(constrain(index + 1)); break;
      case 'Home': setActiveIndex(0); break;
      case 'End': setActiveIndex(lastIndex); break;
      case 'Escape': setActiveIndex(null); break;
      default: return;
    }
    event.preventDefault();
  }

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
      <div className="chart-surface">
        <canvas ref={element} className="chart-canvas" role="slider" tabIndex={0}
          aria-label={`${title}の参照日`} aria-describedby={descriptionId} aria-valuemin={1}
          aria-valuemax={dates.length} aria-valuenow={(activeIndex ?? lastIndex) + 1} aria-valuetext={valueText}
          onFocus={() => setActiveIndex((previous) => previous ?? lastIndex)} onBlur={() => setActiveIndex(null)}
          onKeyDown={selectKey} onPointerDown={selectPointer}
          onPointerMove={(event) => { if (event.pointerType === 'mouse') selectPointer(event); }}
          onPointerLeave={(event) => {
            if (event.pointerType === 'mouse' && document.activeElement !== event.currentTarget) setActiveIndex(null);
          }} />
        {activeIndex !== null && <div className="chart-crosshair-track" aria-hidden="true"
          style={{ left: plot.left, right: plot.right, top: plot.top, bottom: plot.bottom }}>
          <span className="chart-crosshair" style={{ left: `${lastIndex ? activeIndex / lastIndex * 100 : 50}%` }} />
        </div>}
      </div>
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
  const left = plot.left;
  const right = width - plot.right;
  const top = plot.top;
  const bottom = height - plot.bottom;
  const x = (index: number) => left + (dates.length === 1 ? 0.5 : index / (dates.length - 1)) * (right - left);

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
  const tickCount = Math.min(dates.length, width < 440 ? 3 : 5);
  for (let tick = 0; tick < tickCount; tick++) {
    const index = Math.round(tick / Math.max(1, tickCount - 1) * (dates.length - 1));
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
      if (line.values.length === 1) {
        context.fillStyle = color(line.color);
        context.beginPath();
        context.arc(x(index), y, 2.5, 0, Math.PI * 2);
        context.fill();
      } else if (index === 0) context.moveTo(x(index), y);
      else context.lineTo(x(index), y);
    });
    context.stroke();
  }
}
