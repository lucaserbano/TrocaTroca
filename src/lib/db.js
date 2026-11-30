import { createClient } from '@supabase/supabase-js'
import { SUPABASE_URL, SUPABASE_KEY } from '../config.js'

let cliente = null

export function iniciar(chave) {
  cliente = createClient(SUPABASE_URL, SUPABASE_KEY, {
    global: { headers: { 'x-troca-chave': chave } },
    auth: { persistSession: false, autoRefreshToken: false },
  })
}

function ok({ data, error }) {
  if (error) throw new Error(error.message)
  return data
}

export async function chaveValida() {
  return ok(await cliente.rpc('chave_ok')) === true
}

export async function carregarTudo() {
  const [rodadas, musicas, reacoes] = await Promise.all([
    cliente.from('rodadas').select('*').order('numero'),
    cliente.from('musicas').select('*').order('posicao'),
    cliente.from('reacoes').select('*'),
  ])
  return { rodadas: ok(rodadas), musicas: ok(musicas), reacoes: ok(reacoes) }
}

export async function criarRodada(campos) {
  return ok(await cliente.from('rodadas').insert(campos).select().single())
}

export async function salvarRodada(id, campos) {
  return ok(await cliente.from('rodadas').update(campos).eq('id', id).select().single())
}

export async function excluirRodada(id) {
  ok(await cliente.from('rodadas').delete().eq('id', id))
}

// Só manda os dados que vêm do Spotify: descrição, labels e destaque
// das músicas que já existem continuam como estão.
export async function gravarFaixas(rodadaId, faixas) {
  const linhas = faixas.map((f, i) => ({ ...f, rodada_id: rodadaId, posicao: i }))
  return ok(
    await cliente
      .from('musicas')
      .upsert(linhas, { onConflict: 'rodada_id,spotify_id' })
      .select(),
  )
}

export async function salvarMusica(id, campos) {
  return ok(await cliente.from('musicas').update(campos).eq('id', id).select().single())
}

export async function salvarReacao(musicaId, quem, campos) {
  return ok(
    await cliente
      .from('reacoes')
      .upsert(
        { musica_id: musicaId, quem, ...campos, atualizada_em: new Date().toISOString() },
        { onConflict: 'musica_id,quem' },
      )
      .select()
      .single(),
  )
}
