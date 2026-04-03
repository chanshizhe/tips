// ============================================
// Date Utilities
// ============================================

/**
 * Parse YYYY-MM-DD string to Date object (local time)
 */
export function parseDate(dateStr: string): Date {
  if (!dateStr || typeof dateStr !== 'string') {
    console.error('Invalid date string:', dateStr);
    return new Date();
  }
  const parts = dateStr.split('-');
  if (parts.length !== 3) {
    console.error('Invalid date format:', dateStr);
    return new Date();
  }
  const [year, month, day] = parts.map(Number);
  if (isNaN(year) || isNaN(month) || isNaN(day)) {
    console.error('Invalid date components:', dateStr);
    return new Date();
  }
  return new Date(year, month - 1, day);
}

/**
 * Format date to YYYY-MM-DD
 */
export function formatDate(date: Date | string): string {
  try {
    let d: Date;
    if (typeof date === 'string') {
      // Parse date string to avoid timezone issues
      d = parseDate(date);
    } else {
      d = date;
    }
    if (isNaN(d.getTime())) {
      console.error('Invalid date:', date);
      const today = new Date();
      const year = today.getFullYear();
      const month = String(today.getMonth() + 1).padStart(2, '0');
      const day = String(today.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    }
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  } catch (err) {
    console.error('Error formatting date:', date, err);
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
}

/**
 * Get today's date string (YYYY-MM-DD)
 */
export function getToday(): string {
  return formatDate(new Date());
}

/**
 * Get current month info
 */
export function getMonthInfo(year: number, month: number) {
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  const daysInMonth = lastDay.getDate();
  const startDayOfWeek = firstDay.getDay(); // 0 = Sunday

  return {
    year,
    month,
    daysInMonth,
    startDayOfWeek,
    firstDay,
    lastDay,
  };
}

/**
 * Generate calendar grid (6 rows x 7 cols = 42 cells)
 * Returns array of date strings for the current view
 */
export function generateCalendarGrid(year: number, month: number): (string | null)[] {
  const { daysInMonth, startDayOfWeek } = getMonthInfo(year, month);
  const grid: (string | null)[] = [];

  // Previous month padding
  for (let i = 0; i < startDayOfWeek; i++) {
    grid.push(null);
  }

  // Current month days
  for (let day = 1; day <= daysInMonth; day++) {
    grid.push(formatDate(new Date(year, month, day)));
  }

  // Next month padding to fill 42 cells (6 weeks)
  const remainingCells = 42 - grid.length;
  for (let i = 0; i < remainingCells; i++) {
    grid.push(null);
  }

  return grid;
}

/**
 * Check if a date is today
 */
export function isToday(dateStr: string): boolean {
  return dateStr === getToday();
}

/**
 * Check if date is in the past
 */
export function isPast(dateStr: string): boolean {
  return parseDate(dateStr) < parseDate(getToday());
}

/**
 * Check if date is in the future
 */
export function isFuture(dateStr: string): boolean {
  return parseDate(dateStr) > parseDate(getToday());
}

/**
 * Get date range string
 */
export function getDateRange(startDate: string, endDate: string): string {
  if (startDate === endDate) {
    return formatDateDisplay(startDate);
  }
  return `${formatDateDisplay(startDate)} - ${formatDateDisplay(endDate)}`;
}

/**
 * Format date for display (MM月DD日)
 */
export function formatDateDisplay(dateStr: string): string {
  const [year, month, day] = dateStr.split('-').map(Number);
  return `${month}月${day}日`;
}

/**
 * Add days to a date
 */
export function addDays(dateStr: string, days: number): string {
  const date = parseDate(dateStr);
  date.setDate(date.getDate() + days);
  return formatDate(date);
}

/**
 * Check if date is within range (inclusive)
 */
export function isDateInRange(date: string, start: string, end: string): boolean {
  try {
    const d = parseDate(date).getTime();
    const s = parseDate(start).getTime();
    const e = parseDate(end).getTime();
    return d >= s && d <= e;
  } catch (err) {
    console.error('Error in isDateInRange:', { date, start, end, err });
    return false;
  }
}

/**
 * Get month name in Chinese
 */
export function getMonthName(month: number): string {
  const names = ['一月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月'];
  return names[month];
}

/**
 * Get weekday name in Chinese
 */
export function getWeekdayName(day: number): string {
  const names = ['日', '一', '二', '三', '四', '五', '六'];
  return names[day];
}
