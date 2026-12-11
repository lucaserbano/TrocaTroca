import * as db from './db.js'
import * as spotify from './spotify.js'
import { PESSOAS } from '../config.js'
import { mesCurto } from './util.js'
import { ativar } from './tocador.svelte.js'

const K_CHAVE = 'troca.chave'
const K_QUEM = 'troca.quem'
const K_ABA = 'troca.aba'

function lerLocal(k) {
  try { return localStorage.getItem(k) } catch { return null }
}
function gravarLocal(k, v) {
  try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v) } catch {}
}

export const app = $state({
  fase: 'abrindo', // abrindo | sem-chave | chave-errada | quem | pronto | erro
  chave: null,
  quem: lerLocal(K_QUEM),
  aba: lerLocal(K_ABA) || 'lucas',
  rodadas: [],
  musicas: [],
  reacoes: [],
  selecao: [],
  aviso: null,
  ocupado: null,
  tocando: null, // { spotify_id, inicio }
})

export const outro = (p) => (p === 'lucas' ? 'rodrigo' : 'lucas')
export const nome = (p) => PESSOAS[p] ?? p

export function reacao(musicaId, quem) {
  return app.reacoes.find((r) => r.musica_id === musicaId && r.quem === quem) ?? null
}

export function rodadaDe(musica) {
  return app.rodadas.find((r) => r.id === musica.rodada_id)
}

export function avisar(texto, link = null) {
  app.aviso = { texto, link, id: Math.random() }
}

export function mudarAba(aba) {
  app.aba = aba
  gravarLocal(K_ABA, aba)
}

export function escolherQuem(p) {
  app.quem = p
  gravarLocal(K_QUEM, p)
  if (app.fase === 'quem') app.fase = 'pronto'
}

export async function abrir() {
  const hash = new URLSearchParams(location.hash.slice(1))
  const daUrl = hash.get('chave')
  if (daUrl) {
    gravarLocal(K_CHAVE, daUrl)
    history.replaceState(null, '', location.pathname + location.search)
  }
  const login = await spotify.concluirLogin().catch(() => ({ erro: 'Falha ao conectar o Spotify.' }))
  await entrar(lerLocal(K_CHAVE))
  if (login?.erro) avisar(login.erro)
  if (login?.ok && login.volta && app.fase === 'pronto') retomar(login.volta)
}

export async function entrar(chave) {
  if (!chave) {
    app.fase = 'sem-chave'
    return
  }
  try {
    db.iniciar(chave)
    if (!(await db.chaveValida())) {
      app.fase = 'chave-errada'
      return
    }
    gravarLocal(K_CHAVE, chave)
    app.chave = chave
    await recarregar()
    app.fase = app.quem ? 'pronto' : 'quem'
  } catch (e) {
    app.erro = e.message
    app.fase = 'erro'
  }
}

export async function recarregar() {
  const dados = await db.carregarTudo()
  app.rodadas = dados.rodadas
  app.musicas = dados.musicas
  app.reacoes = dados.reacoes
}

function retomar(volta) {
  if (volta.aba) mudarAba(volta.aba)
  if (volta.acao === 'importar') importar(volta.dono, volta.playlistId)
  if (volta.acao === 'atualizar') atualizar(volta.rodadaId)
  if (volta.acao === 'criar') {
    app.selecao = volta.ids
    criarPlaylist(volta.nome)
  }
}

async function comSpotify(volta, tarefa, rotulo) {
  app.ocupado = rotulo
  try {
    return await tarefa()
  } catch (e) {
    if (e instanceof spotify.SemConexao) {
      spotify.conectar({ ...volta, aba: app.aba })
      return
    }
    avisar(e.message)
  } finally {
    app.ocupado = null
  }
}

export async function importar(dono, playlistId) {
  return comSpotify({ acao: 'importar', dono, playlistId }, async () => {
    const pl = await spotify.lerPlaylist(playlistId)
    if (!pl.faixas.length) throw new Error('Essa playlist não tem músicas que eu consiga importar.')
    const numero = Math.max(0, ...app.rodadas.filter((r) => r.dono === dono).map((r) => r.numero)) + 1
    const rodada = await db.criarRodada({
      dono,
      numero,
      titulo: pl.nome || `Troca ${numero}`,
      spotify_playlist_id: playlistId,
      capa: pl.capa,
    })
    await db.gravarFaixas(rodada.id, pl.faixas)
    await recarregar()
    avisar(`${pl.faixas.length} músicas importadas.`)
    return rodada
  }, 'Importando do Spotify')
}

export async function atualizar(rodadaId) {
  const rodada = app.rodadas.find((r) => r.id === rodadaId)
  if (!rodada) return
  return comSpotify({ acao: 'atualizar', rodadaId }, async () => {
    const antes = app.musicas.filter((m) => m.rodada_id === rodadaId).length
    const pl = await spotify.lerPlaylist(rodada.spotify_playlist_id)
    await db.gravarFaixas(rodadaId, pl.faixas)
    await db.salvarRodada(rodadaId, { capa: pl.capa, atualizada_em: new Date().toISOString() })
    await recarregar()
    const depois = app.musicas.filter((m) => m.rodada_id === rodadaId).length
    const novas = depois - antes
    avisar(novas > 0 ? `${novas} ${novas === 1 ? 'música nova' : 'músicas novas'}.` : 'Nada de novo na playlist.')
  }, 'Atualizando')
}

export async function excluirRodada(id) {
  await db.excluirRodada(id)
  await recarregar()
}

export async function renomearRodada(id, titulo) {
  const r = await db.salvarRodada(id, { titulo })
  Object.assign(app.rodadas.find((x) => x.id === id), r)
}

export async function editarMusica(id, campos) {
  const m = app.musicas.find((x) => x.id === id)
  const antes = { ...m }
  Object.assign(m, campos)
  try {
    await db.salvarMusica(id, campos)
  } catch (e) {
    Object.assign(m, antes)
    avisar('Não consegui salvar. ' + e.message)
  }
}

export async function reagir(musicaId, campos) {
  const quem = app.quem
  let r = reacao(musicaId, quem)
  const antes = r ? { ...r } : null
  if (r) Object.assign(r, campos)
  else app.reacoes.push({ musica_id: musicaId, quem, reacao: null, comentario: '', ouvida: false, ...campos })
  try {
    const salvo = await db.salvarReacao(musicaId, quem, campos)
    Object.assign(reacao(musicaId, quem), salvo)
  } catch (e) {
    if (antes) Object.assign(reacao(musicaId, quem), antes)
    else app.reacoes = app.reacoes.filter((x) => !(x.musica_id === musicaId && x.quem === quem))
    avisar('Não consegui salvar. ' + e.message)
  }
}

export function tocar(musica, inicio = 0) {
  ativar()
  app.tocando = { spotify_id: musica.spotify_id, inicio: inicio || 0, chave: Math.random() }
  if (!app.quem || musica.rodada_id == null) return
  const dono = rodadaDe(musica)?.dono
  const r = reacao(musica.id, app.quem)
  if (dono && dono !== app.quem && !r?.ouvida) reagir(musica.id, { ouvida: true })
}

// Seleção para criar playlist
export function alternarSelecao(id) {
  app.selecao = app.selecao.includes(id) ? app.selecao.filter((x) => x !== id) : [...app.selecao, id]
}

export function selecionar(ids) {
  app.selecao = [...new Set([...app.selecao, ...ids])]
}

export function nomeSugerido() {
  const donos = new Set(
    app.selecao.map((id) => rodadaDe(app.musicas.find((m) => m.id === id) ?? {})?.dono).filter(Boolean),
  )
  const quem = donos.size === 1 ? `seleção do ${nome([...donos][0])}` : 'seleção dos dois'
  return `Troca troca: ${quem}, ${mesCurto()}`
}

export async function criarPlaylist(nomePlaylist) {
  const ids = app.selecao
  const musicas = ids.map((id) => app.musicas.find((m) => m.id === id)).filter(Boolean)
  if (!musicas.length) return
  return comSpotify({ acao: 'criar', ids, nome: nomePlaylist }, async () => {
    const url = await spotify.criarPlaylist(
      nomePlaylist,
      'Feita no Troca troca de músicas.',
      musicas.map((m) => m.spotify_id),
    )
    app.selecao = []
    avisar('Playlist criada no seu Spotify.', url)
  }, 'Criando playlist')
}
