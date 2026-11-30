export function tempo(segundos) {
  if (segundos == null || isNaN(segundos)) return ''
  const s = Math.max(0, Math.round(segundos))
  const m = Math.floor(s / 60)
  return `${m}:${String(s % 60).padStart(2, '0')}`
}

export function duracao(ms) {
  return ms ? tempo(ms / 1000) : ''
}

// Aceita "2:13", "213" (segundos) ou vazio
export function lerTempo(texto) {
  const t = (texto || '').trim()
  if (!t) return null
  const partes = t.split(':').map((p) => parseInt(p, 10))
  if (partes.some((p) => isNaN(p) || p < 0)) return undefined
  if (partes.length === 1) return partes[0]
  if (partes.length === 2) return partes[0] * 60 + partes[1]
  return undefined
}

const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']

export function mesAno(data = new Date()) {
  const d = new Date(data)
  return `${MESES[d.getMonth()]} de ${d.getFullYear()}`
}

export function mesCurto(data = new Date()) {
  const d = new Date(data)
  return `${MESES[d.getMonth()].slice(0, 3)}/${String(d.getFullYear()).slice(2)}`
}

export function linkLetra(nome, artistas) {
  const q = `${nome} ${artistas?.[0] ?? ''} letra`
  return `https://www.google.com/search?q=${encodeURIComponent(q)}`
}

export function idDaPlaylist(texto) {
  const t = (texto || '').trim()
  const url = t.match(/playlist[/:]([A-Za-z0-9]{10,})/)
  if (url) return url[1]
  if (/^[A-Za-z0-9]{10,}$/.test(t)) return t
  return null
}
