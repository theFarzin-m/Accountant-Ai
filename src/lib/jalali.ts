import { todayJalali } from './format';

export type JalaliCalendarDay = { date: string; day: number; weekday: number };

function partsOf(date: Date) {
  const parts = new Intl.DateTimeFormat('en-US-u-ca-persian', {
    year: 'numeric', month: '2-digit', day: '2-digit', timeZone: 'UTC',
  }).formatToParts(date);
  const get = (type: string) => parts.find(part => part.type === type)?.value ?? '';
  return { year: get('year'), month: get('month'), day: get('day') };
}

export function jalaliMonthDays(year: number, month: number): JalaliCalendarDay[] {
  const days: JalaliCalendarDay[] = [];
  const start = new Date(Date.UTC(year + 621, 2, 20 + (month - 1) * 30));
  for (let offset = -8; offset < 45; offset += 1) {
    const date = new Date(start);
    date.setUTCDate(start.getUTCDate() + offset);
    const parts = partsOf(date);
    if (Number(parts.year) === year && Number(parts.month) === month) {
      days.push({
        date: `${parts.year}/${parts.month}/${parts.day}`,
        day: Number(parts.day),
        weekday: (date.getUTCDay() + 1) % 7,
      });
    }
  }
  return days;
}

export function currentJalaliMonth() {
  const [year, month] = todayJalali().split('/').map(Number);
  return { year, month };
}

export function shiftJalaliMonth(year: number, month: number, amount: number) {
  const value = year * 12 + month - 1 + amount;
  return { year: Math.floor(value / 12), month: ((value % 12) + 12) % 12 + 1 };
}

export function jalaliMonthLabel(year: number, month: number) {
  const names = ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'];
  return `${names[month - 1]} ${year}`;
}
