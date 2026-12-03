import { useState } from 'react';
import type { CurrencyMode } from '../types';
import type { PeriodBucket } from '../utils/commerce';
import { formatMoney } from '../utils/commerce';

interface RevenueExpenseChartProps {
  data: PeriodBucket[];
  currency: CurrencyMode;
  exchangeRate: number;
}

export function RevenueExpenseChart({
  data,
  currency,
  exchangeRate,
}: RevenueExpenseChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const maxValue = Math.max(
    1,
    ...data.map((d) => Math.max(d.revenueKhr, d.expensesKhr))
  );

  const chartHeight = 220;
  const chartWidth = 640;
  const paddingLeft = 56;
  const paddingRight = 16;
  const paddingTop = 18;
  const paddingBottom = 34;
  const plotW = chartWidth - paddingLeft - paddingRight;
  const plotH = chartHeight - paddingTop - paddingBottom;
  const slotW = plotW / Math.max(1, data.length);
  const barW = Math.min(24, Math.max(10, slotW * 0.28));

  const ticks = [0, 0.25, 0.5, 0.75, 1];
  const active = hoveredIdx !== null ? data[hoveredIdx] : null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#57534E]">
        <div className="flex items-center gap-5">
          <span className="inline-flex items-center gap-2">
            <span className="w-3 h-3 rounded-xs bg-[#B4401E]" aria-hidden="true" />
            <span>ចំណូលលក់</span>
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="w-3 h-3 rounded-xs bg-[#D6D0C4]" aria-hidden="true" />
            <span>ចំណាយ</span>
          </span>
        </div>
        {active ? (
          <div className="font-mono tabular-nums text-[#1C1917]">
            {active.label} · លក់ {formatMoney(active.revenueKhr, currency, exchangeRate)} · ចំណាយ{' '}
            {formatMoney(active.expensesKhr, currency, exchangeRate)} ({active.ordersCount} បញ្ជាទិញ)
          </div>
        ) : (
          <div className="text-[#78716C]">ដាក់ព្រួញលើក្រាហ្វិកដើម្បីមើលតួលេខលម្អិត</div>
        )}
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${chartWidth} ${chartHeight}`}
          className="w-full h-auto min-w-[460px]"
          role="img"
          aria-label="ក្រាហ្វិកប្រៀបធៀបចំណូលលក់ និងចំណាយ"
        >
          {/* Horizontal grid lines */}
          {ticks.map((t) => {
            const y = paddingTop + plotH * (1 - t);
            const val = maxValue * t;
            const shortLabel =
              currency === 'USD'
                ? `$${Math.round(val / Math.max(exchangeRate, 1))}`
                : val >= 1000
                ? `${Math.round(val / 1000)}k`
                : `${Math.round(val)}`;
            return (
              <g key={t}>
                <line
                  x1={paddingLeft}
                  x2={chartWidth - paddingRight}
                  y1={y}
                  y2={y}
                  stroke="#E6E2D8"
                  strokeWidth="1"
                />
                <text
                  x={paddingLeft - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-[#78716C] text-[10px] font-mono"
                >
                  {shortLabel}
                </text>
              </g>
            );
          })}

          {/* Grouped bars */}
          {data.map((bucket, idx) => {
            const centerX = paddingLeft + slotW * idx + slotW / 2;
            const revH = (bucket.revenueKhr / maxValue) * plotH;
            const expH = (bucket.expensesKhr / maxValue) * plotH;
            const isHovered = hoveredIdx === idx;

            return (
              <g
                key={bucket.key}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                className="cursor-pointer"
              >
                <rect
                  x={paddingLeft + slotW * idx + 2}
                  y={paddingTop}
                  width={Math.max(1, slotW - 4)}
                  height={plotH}
                  fill={isHovered ? '#F3F1EC' : 'transparent'}
                  rx="4"
                />
                <rect
                  x={centerX - barW - 2}
                  y={paddingTop + plotH - revH}
                  width={barW}
                  height={Math.max(revH, bucket.revenueKhr > 0 ? 2 : 0)}
                  fill={isHovered ? '#963315' : '#B4401E'}
                  rx="3"
                />
                <rect
                  x={centerX + 2}
                  y={paddingTop + plotH - expH}
                  width={barW}
                  height={Math.max(expH, bucket.expensesKhr > 0 ? 2 : 0)}
                  fill={isHovered ? '#A8A29E' : '#D6D0C4'}
                  rx="3"
                />
                <text
                  x={centerX}
                  y={chartHeight - 10}
                  textAnchor="middle"
                  className={`text-[11px] ${
                    isHovered ? 'fill-[#1C1917] font-semibold' : 'fill-[#78716C]'
                  }`}
                >
                  {bucket.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
