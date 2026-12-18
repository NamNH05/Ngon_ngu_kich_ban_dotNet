export function parseFlexibleDate(val: unknown): Date | null {
  if (val === null || val === undefined || val === '' || val === 0 || val === '0') return null

  // If already Date instance
  if (val instanceof Date) {
    return isNaN(val.getTime()) ? null : val
  }

  // If Array format from Jackson: [2026, 10, 11, 7, 15, 0]
  if (Array.isArray(val) && val.length >= 3) {
    const [year, month, day, hour = 0, minute = 0, second = 0] = val.map(Number)
    const d = new Date(year, month - 1, day, hour, minute, second)
    return isNaN(d.getTime()) ? null : d
  }

  // If numeric or numeric string (timestamp)
  if (typeof val === 'number' || (typeof val === 'string' && /^-?\d+(\.\d+)?$/.test(val.trim()))) {
    const num = Number(val)
    if (isNaN(num) || num <= 0) return null

    // If num is in SECONDS (10 digits ~ 1.7e9 for year 2026, < 1e11)
    // Javascript new Date() expects MILLISECONDS. If passed seconds directly,
    // it results in year 1970 (19xx). We multiply by 1000 to get proper year 2026.
    if (Math.abs(num) < 1e11) {
      return new Date(Math.round(num * 1000))
    }
    // If num is in MILLISECONDS (13 digits ~ 1.7e12)
    if (Math.abs(num) < 1e14) {
      return new Date(Math.round(num))
    }
    // If num is in MICROSECONDS (16 digits)
    if (Math.abs(num) < 1e17) {
      return new Date(Math.round(num / 1000))
    }
    // If num is in NANOSECONDS (19 digits)
    return new Date(Math.round(num / 1e6))
  }

  // If ISO string or formatted date string (e.g. "2026-10-11T07:15:00Z", "2026-10-11 07:15:00")
  if (typeof val === 'string') {
    const trimmed = val.trim()
    const d = new Date(trimmed)
    if (!isNaN(d.getTime())) {
      // If parsed year is 1970 due to pure numeric string that Date() parsed as ms
      if (d.getFullYear() === 1970 && /^\d+$/.test(trimmed)) {
        const num = Number(trimmed)
        if (num < 1e11) return new Date(num * 1000)
      }
      return d
    }
  }

  return null
}

export function formatDateTime(value: unknown): string {
  const date = parseFlexibleDate(value)
  if (!date) return '-'
  return date.toLocaleString('vi-VN')
}

export function formatDate(value: unknown): string {
  const date = parseFlexibleDate(value)
  if (!date) return '-'
  return date.toLocaleDateString('vi-VN')
}
