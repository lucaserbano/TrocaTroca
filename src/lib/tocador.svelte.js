import * as spotify from './spotify.js'

// Player da música inteira, usando o Web Playback SDK do Spotify.
// Funciona no computador, com o Spotify conectado e conta Premium.
// Quando não dá, o site usa o player embutido (que pode tocar só uma prévia).

export const tocador = $state({
  modo: 'embed', // 'embed' | 'completo'
  carregando: false,
  pausado: true,
  posicao: 0,
  duracao: 0,
  marcadoEm: 0,
})

let player = null
let dispositivo = null
let preparo = null
let indisponivel = null // 'premium' | 'reconectar' | 'erro'

export function celular() {
  return (
    /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  )
}

// null quando dá para tocar a música inteira; senão, o motivo
export function motivoSemCompleto() {
  if (celular()) return 'celular'
  if (!spotify.conectado()) return 'desconectado'
  if (!spotify.temEscopo('streaming')) return 'reconectar'
  return indisponivel
}

function carregarSDK() {
  if (window.Spotify?.Player) return Promise.resolve()
  return new Promise((resolve, reject) => {
    window.onSpotifyWebPlaybackSDKReady = resolve
    const s = document.createElement('script')
    s.src = 'https://sdk.scdn.co/spotify-player.js'
    s.async = true
    s.onerror = () => reject(new Error('Não deu para carregar o player do Spotify.'))
    document.body.appendChild(s)
  })
}

function descartar() {
  player?.disconnect()
  player = null
  dispositivo = null
  preparo = null
}

export function preparar() {
  if (motivoSemCompleto()) return Promise.reject(new Error('indisponível'))
  if (preparo) return preparo
  preparo = (async () => {
    await carregarSDK()
    const p = new window.Spotify.Player({
      name: 'Troca troca de músicas',
      getOAuthToken: (cb) => spotify.token().then(cb).catch(() => cb('')),
      volume: 0.8,
    })
    player = p

    p.addListener('player_state_changed', (estado) => {
      if (!estado) return
      tocador.pausado = estado.paused
      tocador.posicao = estado.position
      tocador.duracao = estado.duration
      tocador.marcadoEm = performance.now()
    })
    p.addListener('not_ready', () => {
      if (player === p) descartar()
    })

    dispositivo = await new Promise((resolve, reject) => {
      const falha = (motivo) => ({ message }) => {
        indisponivel = motivo
        reject(new Error(message))
      }
      p.addListener('ready', ({ device_id }) => resolve(device_id))
      p.addListener('account_error', falha('premium'))
      p.addListener('authentication_error', falha('reconectar'))
      p.addListener('initialization_error', falha('erro'))
      p.connect().then((ok) => ok || reject(new Error('O player do Spotify não conectou.')))
      setTimeout(() => reject(new Error('O player do Spotify demorou demais.')), 12000)
    })
  })()
  preparo.catch(descartar)
  return preparo
}

// Chamar direto no clique: o navegador só deixa tocar som depois de um gesto
export function ativar() {
  player?.activateElement?.()
}

export async function tocarCompleto(spotifyId, inicioS = 0) {
  tocador.carregando = true
  try {
    await preparar()
    await spotify.tocarEm(dispositivo, spotifyId, Math.round(inicioS * 1000))
    tocador.modo = 'completo'
    tocador.posicao = Math.round(inicioS * 1000)
    tocador.pausado = false
    tocador.marcadoEm = performance.now()
    return true
  } catch (e) {
    if (e instanceof spotify.SemConexao) indisponivel = null
    else if (!indisponivel) indisponivel = e.status === 403 ? 'premium' : 'erro'
    tocador.modo = 'embed'
    return false
  } finally {
    tocador.carregando = false
  }
}

export function alternar() {
  player?.togglePlay()
}

export function buscar(ms) {
  tocador.posicao = ms
  tocador.marcadoEm = performance.now()
  player?.seek(ms)
}

export function pausar() {
  player?.pause()
}

export function encerrar() {
  descartar()
  indisponivel = null
  tocador.modo = 'embed'
}
