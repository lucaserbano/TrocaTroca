import { SPOTIFY_CLIENT_ID } from '../config.js'

// Login com Spotify feito no navegador (Authorization Code com PKCE).
// Não usa Client Secret.

const API = 'https://api.spotify.com/v1'
const CONTAS = 'https://accounts.spotify.com'
const ESCOPOS = [
  'playlist-read-private',
  'playlist-read-collaborative',
  'playlist-modify-private',
  'playlist-modify-public',
  // para tocar a música inteira dentro do site (Web Playback SDK)
  'streaming',
  'user-read-email',
  'user-read-private',
  'user-modify-playback-state',
].join(' ')

const K_TOKEN = 'troca.spotify.token'
const K_VERIFIER = 'troca.spotify.verifier'
const K_VOLTA = 'troca.spotify.volta'

export const redirectUri = () => location.origin + import.meta.env.BASE_URL

function ler(k) {
  try { return JSON.parse(localStorage.getItem(k)) } catch { return null }
}
function gravar(k, v) {
  try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)) } catch {}
}

function aleatorio(n = 64) {
  const letras = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
  const bytes = crypto.getRandomValues(new Uint8Array(n))
  return Array.from(bytes, (b) => letras[b % letras.length]).join('')
}

async function desafio(verifier) {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))
  return btoa(String.fromCharCode(...new Uint8Array(hash)))
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

export function conectado() {
  return !!ler(K_TOKEN)?.refresh_token || !!ler(K_TOKEN)?.access_token
}

export function temEscopo(escopo) {
  return (ler(K_TOKEN)?.scope || '').split(' ').includes(escopo)
}

export function desconectar() {
  gravar(K_TOKEN, null)
}

// "volta" guarda o que a pessoa estava fazendo, para retomar depois do login
export async function conectar(volta = null) {
  const verifier = aleatorio()
  gravar(K_VERIFIER, verifier)
  gravar(K_VOLTA, volta)
  const params = new URLSearchParams({
    client_id: SPOTIFY_CLIENT_ID,
    response_type: 'code',
    redirect_uri: redirectUri(),
    scope: ESCOPOS,
    code_challenge_method: 'S256',
    code_challenge: await desafio(verifier),
  })
  location.href = `${CONTAS}/authorize?${params}`
}

function salvarToken(dados) {
  const antigo = ler(K_TOKEN) || {}
  gravar(K_TOKEN, {
    access_token: dados.access_token,
    refresh_token: dados.refresh_token || antigo.refresh_token,
    scope: dados.scope || antigo.scope || '',
    expira: Date.now() + (dados.expires_in - 60) * 1000,
  })
}

// Chamado ao abrir o site: se voltamos do Spotify com ?code=, troca pelo token.
export async function concluirLogin() {
  const url = new URL(location.href)
  const code = url.searchParams.get('code')
  const erro = url.searchParams.get('error')
  if (!code && !erro) return null
  url.searchParams.delete('code')
  url.searchParams.delete('state')
  url.searchParams.delete('error')
  history.replaceState(null, '', url.pathname + url.search + url.hash)
  const volta = ler(K_VOLTA)
  gravar(K_VOLTA, null)
  if (erro) return { erro: 'O Spotify não autorizou a conexão.', volta }

  const resp = await fetch(`${CONTAS}/api/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: SPOTIFY_CLIENT_ID,
      grant_type: 'authorization_code',
      code,
      redirect_uri: redirectUri(),
      code_verifier: ler(K_VERIFIER) || '',
    }),
  })
  gravar(K_VERIFIER, null)
  if (!resp.ok) return { erro: 'Não deu para concluir a conexão com o Spotify.', volta }
  salvarToken(await resp.json())
  return { ok: true, volta }
}

export async function token() {
  const t = ler(K_TOKEN)
  if (!t) throw new SemConexao()
  if (t.access_token && Date.now() < t.expira) return t.access_token
  if (!t.refresh_token) throw new SemConexao()
  const resp = await fetch(`${CONTAS}/api/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: SPOTIFY_CLIENT_ID,
      grant_type: 'refresh_token',
      refresh_token: t.refresh_token,
    }),
  })
  if (!resp.ok) {
    desconectar()
    throw new SemConexao()
  }
  salvarToken(await resp.json())
  return ler(K_TOKEN).access_token
}

export class SemConexao extends Error {
  constructor() { super('Conecte o Spotify para continuar.') }
}

async function api(caminho, opcoes = {}) {
  const resp = await fetch(caminho.startsWith('http') ? caminho : API + caminho, {
    ...opcoes,
    headers: {
      Authorization: `Bearer ${await token()}`,
      'Content-Type': 'application/json',
      ...(opcoes.headers || {}),
    },
  })
  if (resp.status === 401) {
    desconectar()
    throw new SemConexao()
  }
  if (!resp.ok) {
    const e = new Error(mensagemDeErro(resp.status))
    e.status = resp.status
    throw e
  }
  const texto = await resp.text()
  return texto ? JSON.parse(texto) : null
}

function mensagemDeErro(status) {
  if (status === 403) return 'O Spotify recusou. Confira se sua conta está autorizada no app do Spotify e se a playlist é sua.'
  if (status === 404) return 'Não encontrei essa playlist. Ela precisa ser uma playlist criada por você.'
  if (status === 429) return 'O Spotify pediu para esperar um pouco. Tente de novo em um minuto.'
  return `O Spotify respondeu com erro ${status}.`
}

// O Spotify renomeou alguns endereços em 2026 (/tracks virou /items).
// Tentamos o novo e, se não existir, o antigo.
async function comAlternativa(novo, antigo, opcoes) {
  try {
    return await api(novo, opcoes)
  } catch (e) {
    if (e.status === 404 || e.status === 410) return api(antigo, opcoes)
    throw e
  }
}

export async function eu() {
  return api('/me')
}

export async function lerPlaylist(id) {
  const info = await api(`/playlists/${id}?fields=name,images,owner(display_name)`)
  const faixas = []
  let proxima = `/playlists/${id}/items?limit=100`
  let alternativa = `/playlists/${id}/tracks?limit=100`
  while (proxima) {
    const pagina = alternativa
      ? await comAlternativa(proxima, alternativa)
      : await api(proxima)
    alternativa = null
    for (const entrada of pagina.items || []) {
      const t = entrada.item || entrada.track
      if (!t || t.type !== 'track' || !t.id) continue
      faixas.push({
        spotify_id: t.id,
        nome: t.name,
        artistas: (t.artists || []).map((a) => a.name),
        album: t.album?.name ?? null,
        capa: menorImagem(t.album?.images),
        duracao_ms: t.duration_ms ?? null,
      })
    }
    proxima = pagina.next
  }
  return {
    nome: info.name,
    capa: info.images?.[0]?.url ?? null,
    faixas,
  }
}

function menorImagem(imagens) {
  if (!imagens?.length) return null
  const boas = imagens.filter((i) => (i.width ?? 300) >= 64)
  return (boas.length ? boas : imagens).reduce((a, b) => ((a.width ?? 999) <= (b.width ?? 999) ? a : b)).url
}

export async function criarPlaylist(nome, descricao, spotifyIds) {
  const corpo = JSON.stringify({ name: nome, description: descricao, public: false })
  let playlist
  try {
    playlist = await api('/me/playlists', { method: 'POST', body: corpo })
  } catch (e) {
    if (e.status !== 404 && e.status !== 405) throw e
    const { id } = await eu()
    playlist = await api(`/users/${id}/playlists`, { method: 'POST', body: corpo })
  }
  const uris = spotifyIds.map((id) => `spotify:track:${id}`)
  for (let i = 0; i < uris.length; i += 100) {
    const lote = JSON.stringify({ uris: uris.slice(i, i + 100) })
    await comAlternativa(
      `/playlists/${playlist.id}/items`,
      `/playlists/${playlist.id}/tracks`,
      { method: 'POST', body: lote },
    )
  }
  return playlist.external_urls?.spotify ?? `https://open.spotify.com/playlist/${playlist.id}`
}

// Toca a música inteira, do ponto pedido, no player do site
export async function tocarEm(dispositivo, spotifyId, posicaoMs = 0) {
  await api(`/me/player/play?device_id=${encodeURIComponent(dispositivo)}`, {
    method: 'PUT',
    body: JSON.stringify({ uris: [`spotify:track:${spotifyId}`], position_ms: posicaoMs }),
  })
}
