<script>
  import { app, nome, outro, reacao, importar, atualizar, excluirRodada, renomearRodada, selecionar } from '../lib/estado.svelte.js'
  import { LABELS } from '../lib/labels.js'
  import { idDaPlaylist, mesAno } from '../lib/util.js'
  import Faixa from './Faixa.svelte'

  let { dono } = $props()

  const meu = $derived(app.quem === dono)
  const ouvinte = $derived(outro(dono))
  const rodadas = $derived(app.rodadas.filter((r) => r.dono === dono).sort((a, b) => b.numero - a.numero))

  let escolhida = $state(null) // id da rodada, 'todas' ou null (= mais recente)
  const rodadaId = $derived(
    escolhida === 'todas' ? 'todas' : rodadas.find((r) => r.id === escolhida)?.id ?? rodadas[0]?.id ?? null,
  )
  const rodada = $derived(rodadas.find((r) => r.id === rodadaId) ?? null)

  const musicas = $derived(
    rodadaId === 'todas'
      ? rodadas.toReversed().flatMap((r) => app.musicas.filter((m) => m.rodada_id === r.id))
      : app.musicas.filter((m) => m.rodada_id === rodadaId),
  )

  let filtroLabels = $state([])
  let soNaoOuvidas = $state(false)
  let soCurtidas = $state(false)

  const visiveis = $derived(
    musicas.filter((m) => {
      if (filtroLabels.length && !filtroLabels.every((l) => m.labels.includes(l))) return false
      const r = reacao(m.id, ouvinte)
      if (soNaoOuvidas && r?.ouvida) return false
      if (soCurtidas && !r?.reacao) return false
      return true
    }),
  )

  const ouvidas = $derived(musicas.filter((m) => reacao(m.id, ouvinte)?.ouvida).length)
  const curtidas = $derived(musicas.filter((m) => reacao(m.id, ouvinte)?.reacao).length)
  const labelsUsadas = $derived(LABELS.filter((l) => musicas.some((m) => m.labels.includes(l))))

  let importando = $state(false)
  let link = $state('')
  let erroLink = $state('')

  async function enviarImportacao(e) {
    e.preventDefault()
    const id = idDaPlaylist(link)
    if (!id) {
      erroLink = 'Cole o link de uma playlist do Spotify.'
      return
    }
    erroLink = ''
    const nova = await importar(dono, id)
    if (nova) {
      escolhida = nova.id
      importando = false
      link = ''
    }
  }

  let titulo = $state('')
  $effect.pre(() => { titulo = rodada?.titulo ?? '' })

  function salvarTitulo() {
    const t = titulo.trim()
    if (rodada && t && t !== rodada.titulo) renomearRodada(rodada.id, t)
    else titulo = rodada?.titulo ?? ''
  }

  async function confirmarExclusao() {
    if (!rodada) return
    if (!confirm(`Excluir "${rodada.titulo}"? Descrições, labels e reações dessa rodada somem junto.`)) return
    await excluirRodada(rodada.id)
    escolhida = null
  }

  function alternarFiltro(l) {
    filtroLabels = filtroLabels.includes(l) ? filtroLabels.filter((x) => x !== l) : [...filtroLabels, l]
  }

  function selecionarCurtidas() {
    selecionar(musicas.filter((m) => reacao(m.id, app.quem)?.reacao || reacao(m.id, ouvinte)?.reacao).map((m) => m.id))
  }
</script>

<section>
  {#if rodadas.length}
    <div class="rodadas">
      {#each rodadas as r (r.id)}
        <button class:ativa={rodadaId === r.id} onclick={() => (escolhida = r.id)}>Troca {r.numero}</button>
      {/each}
      {#if rodadas.length > 1}
        <button class:ativa={rodadaId === 'todas'} onclick={() => (escolhida = 'todas')}>Todas</button>
      {/if}
      {#if meu}
        <button class="nova" onclick={() => (importando = !importando)}>Nova troca</button>
      {/if}
    </div>
  {/if}

  {#if meu && (importando || !rodadas.length)}
    <form class="importar" onsubmit={enviarImportacao}>
      <p>{rodadas.length ? 'Cole o link da nova playlist.' : `Cole o link da playlist que você fez para o ${nome(ouvinte)}.`}</p>
      <div class="linha">
        <input type="url" placeholder="https://open.spotify.com/playlist/..." bind:value={link} required />
        <button class="botao" disabled={!!app.ocupado}>{app.ocupado === 'Importando do Spotify' ? 'Importando' : 'Importar'}</button>
      </div>
      {#if erroLink}<p class="erro">{erroLink}</p>{/if}
      <p class="nota">Precisa ser uma playlist criada por você. Se o Spotify pedir, autorize a conexão.</p>
    </form>
  {:else if !rodadas.length}
    <p class="vazio">O {nome(dono)} ainda não mandou nenhuma música.</p>
  {/if}

  {#if rodadaId}
    <header class="cabecalho">
      {#if rodada}
        {#if meu}
          <input
            class="titulo-edicao"
            bind:value={titulo}
            onblur={salvarTitulo}
            onkeydown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
            aria-label="Nome da troca"
          />
        {:else}
          <h2>{rodada.titulo}</h2>
        {/if}
        <p class="sub">
          Troca {rodada.numero}, {mesAno(rodada.criada_em)}.
          <a href="https://open.spotify.com/playlist/{rodada.spotify_playlist_id}" target="_blank" rel="noopener">Abrir no Spotify</a>
        </p>
      {:else}
        <h2>Todas as trocas</h2>
      {/if}

      <div class="progresso">
        <div class="barra"><span style="width: {musicas.length ? (ouvidas / musicas.length) * 100 : 0}%"></span></div>
        <p>
          {meu ? `O ${nome(ouvinte)} ouviu` : 'Você ouviu'} {ouvidas} de {musicas.length}
          {#if curtidas}e curtiu {curtidas}{/if}
        </p>
      </div>

      {#if meu && rodada}
        <div class="acoes">
          <button class="texto-acao" disabled={!!app.ocupado} onclick={() => atualizar(rodada.id)}>
            {app.ocupado === 'Atualizando' ? 'Atualizando' : 'Buscar músicas novas da playlist'}
          </button>
          <button class="texto-acao perigo" onclick={confirmarExclusao}>Excluir troca</button>
        </div>
      {/if}
    </header>

    <div class="filtros">
      {#each labelsUsadas as l (l)}
        <button class="filtro" class:ativo={filtroLabels.includes(l)} onclick={() => alternarFiltro(l)}>{l}</button>
      {/each}
      <button class="filtro" class:ativo={soNaoOuvidas} onclick={() => (soNaoOuvidas = !soNaoOuvidas)}>não ouvidas</button>
      <button class="filtro" class:ativo={soCurtidas} onclick={() => (soCurtidas = !soCurtidas)}>curtidas</button>
    </div>

    <div class="selecao-rapida">
      <span>Selecionar para playlist:</span>
      <button class="texto-acao" onclick={() => selecionar(visiveis.map((m) => m.id))}>
        {filtroLabels.length || soNaoOuvidas || soCurtidas ? 'as filtradas' : 'todas'}
      </button>
      <button class="texto-acao" onclick={selecionarCurtidas}>as curtidas</button>
    </div>

    <div class="lista">
      {#each visiveis as m (m.id)}
        <Faixa musica={m} {dono} />
      {:else}
        <p class="vazio">Nenhuma música com esse filtro.</p>
      {/each}
    </div>
  {/if}
</section>

<style>
  .rodadas {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
    margin-bottom: 24px;
  }
  .rodadas button {
    padding: 6px 12px;
    border-radius: 999px;
    color: var(--suave);
    font-size: 0.92rem;
  }
  .rodadas button:hover { color: var(--texto); }
  .rodadas button.ativa { background: var(--texto); color: var(--fundo); }
  .rodadas .nova { margin-left: auto; color: var(--destaque-texto); text-decoration: underline; text-decoration-color: var(--destaque); text-decoration-thickness: 2px; text-underline-offset: 4px; }

  .importar {
    padding: 20px;
    border: 1px solid var(--linha);
    border-radius: 14px;
    margin-bottom: 32px;
  }
  .importar p { margin: 0 0 12px; }
  .importar .linha { display: flex; gap: 8px; }
  .importar input {
    flex: 1;
    min-width: 0;
    padding: 10px 12px;
    border: 1px solid var(--linha-forte);
    border-radius: 10px;
    background: var(--fundo);
  }
  .importar .nota { margin: 12px 0 0; font-size: 0.88rem; color: var(--suave); }
  .erro { color: var(--texto); font-weight: 500; font-size: 0.9rem; margin: 8px 0 0 !important; }

  .cabecalho { margin-bottom: 20px; }
  h2, .titulo-edicao {
    font-size: 1.75rem;
    font-weight: 600;
    line-height: 1.2;
    margin: 0;
  }
  .titulo-edicao {
    width: 100%;
    border: 0;
    border-bottom: 1px solid transparent;
    background: none;
    padding: 0 0 2px;
  }
  .titulo-edicao:hover { border-bottom-color: var(--linha); }
  .titulo-edicao:focus { outline: none; border-bottom-color: var(--linha-forte); }
  .sub { margin: 6px 0 0; color: var(--suave); }
  .sub a { color: inherit; }

  .progresso { margin-top: 20px; }
  .barra {
    height: 4px;
    border-radius: 2px;
    background: var(--linha);
    overflow: hidden;
  }
  .barra span {
    display: block;
    height: 100%;
    background: var(--destaque);
    transition: width 0.3s;
  }
  .progresso p { margin: 8px 0 0; font-size: 0.92rem; color: var(--suave); }

  .acoes { display: flex; flex-wrap: wrap; gap: 20px; margin-top: 14px; }
  .perigo { color: var(--suave); }

  .filtros {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    padding: 20px 0 12px;
    border-top: 1px solid var(--linha);
  }
  .filtro {
    font-size: 0.85rem;
    padding: 4px 11px;
    border-radius: 999px;
    border: 1px solid var(--linha);
    color: var(--suave);
  }
  .filtro:hover { border-color: var(--linha-forte); color: var(--texto); }
  .filtro.ativo { background: var(--texto); border-color: var(--texto); color: var(--fundo); }

  .selecao-rapida {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
    font-size: 0.9rem;
    color: var(--suave);
    padding-bottom: 4px;
    border-bottom: 1px solid var(--linha);
  }
  .selecao-rapida span { padding: 6px 0; }

  .vazio { color: var(--suave); padding: 24px 0; margin: 0; }
</style>
