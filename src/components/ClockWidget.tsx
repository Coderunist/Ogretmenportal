import { useEffect, useState } from 'react';

const MONTHS_TR = [
  'Ocak',
  'Şubat',
  'Mart',
  'Nisan',
  'Mayıs',
  'Haziran',
  'Temmuz',
  'Ağustos',
  'Eylül',
  'Ekim',
  'Kasım',
  'Aralık',
];

const DAYS_TR = [
  'Pazar',
  'Pazartesi',
  'Salı',
  'Çarşamba',
  'Perşembe',
  'Cuma',
  'Cumartesi',
];

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export default function ClockWidget() {
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const hours = now.getHours();
  const minutes = now.getMinutes();
  const seconds = now.getSeconds();

  const secondAngle = seconds * 6;
  const minuteAngle = minutes * 6 + seconds * 0.1;
  const hourAngle = (hours % 12) * 30 + minutes * 0.5;

  const formattedDate = `${now.getDate()} ${MONTHS_TR[now.getMonth()]} ${now.getFullYear()}`;
  const dayName = DAYS_TR[now.getDay()];

  return (
    <section
      aria-label="Saat ve Tarih"
      className="bg-white border border-blue-200/80 rounded-xl p-5"
    >
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-sm font-semibold text-[#0F294A] font-sans tracking-tight">
          Saat ve Tarih
        </h2>
        <span className="text-xs font-medium text-[#2563EB]">{dayName}</span>
      </div>

      <div className="flex flex-col items-center">
        {/* Crisp Architectural SVG Analog Clock */}
        <svg
          viewBox="0 0 160 160"
          className="w-36 h-36 mb-4"
          role="img"
          aria-label={`Saat ${pad2(hours)}:${pad2(minutes)}`}
        >
          {/* Outer bezel */}
          <circle
            cx="80"
            cy="80"
            r="74"
            fill="#EFF6FF"
            stroke="#93C5FD"
            strokeWidth="2"
          />
          <circle
            cx="80"
            cy="80"
            r="68"
            fill="#FFFFFF"
            stroke="#DBEAFE"
            strokeWidth="1"
          />

          {/* 60 minute/hour ticks */}
          {Array.from({ length: 60 }).map((_, idx) => {
            const isMajor = idx % 5 === 0;
            const isCardinal = idx % 15 === 0;
            const angleRad = ((idx * 6 - 90) * Math.PI) / 180;
            const outerR = 63;
            const innerR = isCardinal ? 53 : isMajor ? 56 : 60;
            const x1 = 80 + Math.cos(angleRad) * innerR;
            const y1 = 80 + Math.sin(angleRad) * innerR;
            const x2 = 80 + Math.cos(angleRad) * outerR;
            const y2 = 80 + Math.sin(angleRad) * outerR;
            return (
              <line
                key={idx}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={isCardinal ? '#1E3A8A' : isMajor ? '#3B82F6' : '#BFDBFE'}
                strokeWidth={isCardinal ? 2.2 : isMajor ? 1.5 : 0.9}
                strokeLinecap="round"
              />
            );
          })}

          {/* Cardinal numerals */}
          <text
            x="80"
            y="43"
            textAnchor="middle"
            className="fill-[#1E3A8A] text-[10px] font-semibold font-mono"
          >
            12
          </text>
          <text
            x="120"
            y="83.5"
            textAnchor="middle"
            className="fill-[#1E3A8A] text-[10px] font-semibold font-mono"
          >
            3
          </text>
          <text
            x="80"
            y="125"
            textAnchor="middle"
            className="fill-[#1E3A8A] text-[10px] font-semibold font-mono"
          >
            6
          </text>
          <text
            x="40"
            y="83.5"
            textAnchor="middle"
            className="fill-[#1E3A8A] text-[10px] font-semibold font-mono"
          >
            9
          </text>

          {/* Hour Hand */}
          <line
            x1="80"
            y1="80"
            x2="80"
            y2="46"
            stroke="#0F294A"
            strokeWidth="3.2"
            strokeLinecap="round"
            transform={`rotate(${hourAngle} 80 80)`}
          />

          {/* Minute Hand */}
          <line
            x1="80"
            y1="80"
            x2="80"
            y2="32"
            stroke="#1D4ED8"
            strokeWidth="2.2"
            strokeLinecap="round"
            transform={`rotate(${minuteAngle} 80 80)`}
          />

          {/* Second Hand */}
          <line
            x1="80"
            y1="92"
            x2="80"
            y2="27"
            stroke="#0284C7"
            strokeWidth="1.2"
            strokeLinecap="round"
            transform={`rotate(${secondAngle} 80 80)`}
          />

          {/* Center Pin */}
          <circle cx="80" cy="80" r="3.6" fill="#1E3A8A" />
          <circle cx="80" cy="80" r="1.4" fill="#FFFFFF" />
        </svg>

        {/* Tabular Digital Time Readout */}
        <div className="font-mono tabular-nums text-2xl font-semibold tracking-tight text-[#0F294A]">
          {pad2(hours)}:{pad2(minutes)}
          <span className="text-base text-blue-400 font-medium">:{pad2(seconds)}</span>
        </div>
        <p className="mt-1 text-xs text-slate-500 tabular-nums">{formattedDate}</p>
      </div>
    </section>
  );
}
