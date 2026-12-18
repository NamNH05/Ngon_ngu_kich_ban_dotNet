const COLORS: Record<string, string> = {
  development: '#0ea5e9',
  staging: '#f59e0b',
  production: '#10b981',
}

export function logEnvBanner() {
  const mode = import.meta.env.MODE
  const target = import.meta.env.VITE_PROXY_TARGET || 'http://localhost:8080'
  const color = COLORS[mode] ?? '#64748b'

  console.log(
      `%c${mode.toUpperCase()}%c  →  ${target}`,
      `color:${color};font-weight:800;font-size:16px;`,
      'color:#64748b;font-size:13px;',
  )
}