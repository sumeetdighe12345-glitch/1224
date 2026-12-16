import {Check, Pencil, X} from 'lucide-react';
import {useState} from 'react';
import type {RideRecord} from '../types';
import {computeShiftStats, formatINR, formatKm, formatRate, isSameLocalDay} from '../utils/screening';

interface DailyGoalCardProps {
  rides: RideRecord[];
  dailyGoal: number;
  onUpdateGoal: (nextGoal: number) => void;
}

export function DailyGoalCard({rides, dailyGoal, onUpdateGoal}: DailyGoalCardProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(String(dailyGoal));

  const todayRides = rides.filter((r) => isSameLocalDay(r.createdAt));
  const stats = computeShiftStats(todayRides);
  const safeGoal = Math.max(100, dailyGoal);
  const ratio = Math.min(1, stats.totalEarnings / safeGoal);
  const percent = Math.round((stats.totalEarnings / safeGoal) * 100);
  const delta = safeGoal - stats.totalEarnings;

  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - ratio);

  const startEdit = () => {
    setDraft(String(dailyGoal));
    setEditing(true);
  };

  const commitEdit = () => {
    const parsed = Number(draft);
    if (Number.isFinite(parsed) && parsed >= 100) {
      onUpdateGoal(Math.round(parsed));
    }
    setEditing(false);
  };

  const cancelEdit = () => {
    setDraft(String(dailyGoal));
    setEditing(false);
  };

  return (
    <section
      aria-labelledby="daily-goal-heading"
      className="rounded-2xl bg-[#11151B] border border-[#222B38] p-5 sm:p-6"
    >
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 id="daily-goal-heading" className="text-lg font-bold text-[#F3F6FA]">
            Daily Earnings Goal
          </h2>
          <p className="text-xs text-[#94A3B8] mt-0.5">Today&apos;s accepted rides</p>
        </div>

        {!editing ? (
          <button
            type="button"
            onClick={startEdit}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-xl text-xs font-semibold text-[#94A3B8] hover:text-[#F3F6FA] hover:bg-[#181E27] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Edit goal</span>
          </button>
        ) : (
          <div className="flex items-center gap-1.5">
            <label htmlFor="goal-edit-input" className="sr-only">
              Daily goal in rupees
            </label>
            <input
              id="goal-edit-input"
              type="number"
              min={100}
              step={50}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') commitEdit();
                if (e.key === 'Escape') cancelEdit();
              }}
              autoFocus
              className="w-24 min-h-[40px] rounded-xl bg-[#181E27] border border-[#222B38] px-3 text-sm font-num text-[#F3F6FA]"
            />
            <button
              type="button"
              onClick={commitEdit}
              aria-label="Save daily goal"
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-[#22E584] text-[#05130B] cursor-pointer"
            >
              <Check className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={cancelEdit}
              aria-label="Cancel goal edit"
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-[#181E27] text-[#94A3B8] hover:text-[#F3F6FA] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      <div className="mt-5 flex items-center gap-5">
        <div className="relative w-32 h-32 shrink-0 flex items-center justify-center">
          <svg
            className="w-32 h-32 -rotate-90"
            viewBox="0 0 128 128"
            role="img"
            aria-label={`${Math.min(percent, 999)} percent of daily goal reached`}
          >
            <circle
              cx="64"
              cy="64"
              r={radius}
              fill="none"
              stroke="#181E27"
              strokeWidth="10"
            />
            <circle
              cx="64"
              cy="64"
              r={radius}
              fill="none"
              stroke="#22E584"
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              className={ratio > 0 ? 'neon-ring-glow transition-[stroke-dashoffset] duration-300' : ''}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="font-num text-2xl font-semibold text-[#F3F6FA] leading-none">
              {Math.min(percent, 999)}%
            </span>
            <span className="text-[11px] text-[#94A3B8] mt-1">of goal</span>
          </div>
        </div>

        <div className="min-w-0 flex-1">
          <p className="font-num text-3xl sm:text-4xl font-semibold text-[#F3F6FA] tracking-tight leading-none truncate">
            {formatINR(stats.totalEarnings)}
          </p>
          <p className="mt-2 text-sm text-[#94A3B8]">
            Target <span className="font-num text-[#F3F6FA]">{formatINR(safeGoal)}</span>
          </p>
          <p
            className={`mt-1 text-xs font-semibold ${
              delta <= 0 ? 'text-[#22E584]' : 'text-[#94A3B8]'
            }`}
          >
            {delta <= 0
              ? `Goal reached (+${formatINR(Math.abs(delta))})`
              : `${formatINR(delta)} remaining today`}
          </p>
        </div>
      </div>

      <div className="mt-5 pt-4 border-t border-[#222B38] grid grid-cols-3 gap-3">
        <div>
          <p className="text-xs text-[#94A3B8]">Accepted</p>
          <p className="font-num text-base font-semibold text-[#F3F6FA] mt-0.5">
            {stats.acceptedCount}
            <span className="text-xs text-[#94A3B8] font-normal">
              {' '}
              / {stats.totalRides}
            </span>
          </p>
        </div>
        <div>
          <p className="text-xs text-[#94A3B8]">Avg rate</p>
          <p className="font-num text-base font-semibold text-[#F3F6FA] mt-0.5">
            {formatRate(stats.avgFarePerKm)}
          </p>
        </div>
        <div>
          <p className="text-xs text-[#94A3B8]">Distance</p>
          <p className="font-num text-base font-semibold text-[#F3F6FA] mt-0.5">
            {formatKm(stats.totalAcceptedKm)}
          </p>
        </div>
      </div>
    </section>
  );
}
