<script>
  import { untrack } from 'svelte'
  import { app } from '../lib/estado.svelte.js'
  import { tocador, tocarCompleto, motivoSemCompleto, alternar, buscar, pausar } from '../lib/tocador.svelte.js'
  import * as spotify from '../lib/spotify.js'
  import { tempo } from '../lib/util.js'
  import Icone from './Icone.svelte'

  const musica = $derived(
    app.tocando ? app.musicas.find((m) => m.spotify_id === app.tocando.spotify_id) ?? null : null,
  )
  const linkSpotify = $derived(app.tocando ? `https://open.spotify.com/track/${app.tocando.spotify_id}` : '')

  // ---- Player embutido (alternativa) ----
  let caixa = $state()
  let controle = null
  let pendente = null
  let carregandoApi = false
  let previa = $state(false)
  let motivo = $state(null)

  function carregarApi() {
    if (window.SpotifyIframeApi) return Promise.resolve(window.SpotifyIframeApi)
    return new Promise((resolve) => {
      window.onSpotifyIframeApiReady = (api) => {
        window.SpotifyIframeApi = api
        resolve(api)
      }
      if (!carregandoApi) {
        carregandoApi = true
        const s = document.createElement('script')
        s.src = 'https://open.spotify.com/embed/iframe-api/v1'
        s.async = true
        document.body.appendChild(s)
      }
    })
  }

  function abrirEmbed(t) {
    const uri = `spotify:track:${t.spotify_id}`
    if (controle) {
      controle.loadUri(uri, false, t.inicio || 0)
      controle.play()
      return
    }
    pendente = t
    carregarApi().then((api) => {
      const alvo = document.createElement('div')
      caixa.replaceChildren(alvo)
      api.createController(alvo, { uri, width: '100%', height: 80 }, (c) => {
        controle = c
        c.addListener('ready', () => {
          if (!pendente) return
          const p = pendente
          pendente = null
          if (p.inicio) c.seek(p.inicio)
          c.play()
        })
        // Sem login no Spotify, o embutido toca só 30 segundos do meio da música
        c.addListener('playback_update', (e) => {
          const d = e?.data?.duration
          const real = musica?.duracao_ms
          if (d > 0 && real) previa = d < 32000 && real > 40000
        })
      })
    })
  }

  // ---- Escolha do player ----
  async function abrir(t) {
    previa = false
    motivo = motivoSemCompleto()
    if (!motivo) {
      const ok = await tocarCompleto(t.spotify_id, t.inicio || 0)
      if (app.tocando?.chave !== t.chave) return
      if (ok) {
        controle?.pause?.()
        return
      }
      motivo = motivoSemCompleto() ?? 'erro'
    }
    abrirEmbed(t)
  }

  $effect(() => {
    const t = app.tocando
    if (t && caixa) untrack(() => abrir(t))
  })

  function fechar() {
    pausar()
    controle?.pause?.()
    app.tocando = null
  }

  // ---- Barra de progresso do player completo ----
  let agora = $state(performance.now())
  $effect(() => {
    const id = setInterval(() => (agora = performance.now()), 250)
    return () => clearInterval(id)
  })
  const duracao = $derived(tocador.duracao || musica?.duracao_ms || 0)
  const posicao = $derived(
    tocador.pausado
      ? tocador.posicao
      : Math.min(duracao || Infinity, tocador.posicao + (agora - tocador.marcadoEm)),
  )

  function clicarBarra(e) {
    if (!duracao) return
    const r = e.currentTarget.getBoundingClientRect()
    buscar(Math.round(((e.clientX - r.left) / r.width) * duracao))
  }

  function teclaBarra(e) {
    if (e.key === 'ArrowRight') buscar(Math.min(duracao, posicao + 5000))
    if (e.key === 'ArrowLeft') buscar(Math.max(0, posicao - 5000))
  }

  const avisos = {
    desconectado: 'Isto é uma prévia de 30 segundos. Conecte o Spotify para ouvir a música inteira, do começo.',
    reconectar: 'Isto é uma prévia de 30 segundos. Conecte o Spotify de novo para liberar a música inteira, do começo.',
    celular: 'No celular, o Spotify só libera uma prévia aqui no site. No app ela toca inteira.',
    premium: 'Isto é uma prévia de 30 segundos. Para tocar a música inteira aqui no site, o Spotify exige conta Premium.',
    erro: 'O Spotify só liberou uma prévia de 30 segundos aqui.',
  }
</script>

<div class="player" class:visivel={app.tocando}>
  <div class="dentro">
    {#if app.tocando && tocador.modo === 'completo' && !tocador.carregando}
      <div class="completo">
        <div class="linha">
          {#if musica?.capa}<img src={musica.capa} alt="" />{/if}
          <div class="titulo">
            <strong>{musica?.nome ?? ''}</strong>
            <span>{musica?.artistas.join(', ') ?? ''}</span>
          </div>
          <button class="tocar" onclick={alternar} aria-label={tocador.pausado ? 'Tocar' : 'Pausar'}>
            <Icone nome={tocador.pausado ? 'play' : 'pausa'} tamanho={20} />
          </button>
        </div>
        <div class="progresso">
          <span>{tempo(posicao / 1000)}</span>
          <div
            class="trilho"
            role="slider"
            tabindex="0"
            aria-label="Posição na música"
            aria-valuemin="0"
            aria-valuemax={Math.round(duracao / 1000)}
            aria-valuenow={Math.round(posicao / 1000)}
            onclick={clicarBarra}
            onkeydown={teclaBarra}
          >
            <span style="width: {duracao ? (posicao / duracao) * 100 : 0}%"></span>
          </div>
          <span>{tempo(duracao / 1000)}</span>
        </div>
      </div>
    {:else if tocador.carregando}
      <p class="carregando">Abrindo no Spotify</p>
    {/if}

    <div class="embed" class:oculto={tocador.modo === 'completo' || tocador.carregando} bind:this={caixa}></div>

    {#if previa && tocador.modo === 'embed' && !tocador.carregando}
      <p class="aviso">
        {avisos[motivo] ?? avisos.erro}
        <span class="links">
          {#if motivo === 'desconectado' || motivo === 'reconectar'}
            <button class="texto-acao" onclick={() => spotify.conectar({ aba: app.aba })}>Conectar o Spotify</button>
          {/if}
          <a class="texto-acao" href={linkSpotify} target="_blank" rel="noopener">{motivo === 'celular' ? 'Abrir no app' : 'Abrir no Spotify'}</a>
        </span>
      </p>
    {/if}
  </div>
  <button class="fechar" onclick={fechar} aria-label="Fechar player">
    <Icone nome="fechar" />
  </button>
</div>

<style>
  .player {
    display: none;
    position: relative;
    padding: 10px var(--gutter);
    background: var(--fundo);
    border-top: 1px solid var(--linha);
  }
  .visivel { display: block; }
  .dentro {
    max-width: calc(var(--largura) - 2 * var(--gutter));
    margin: 0 auto;
    padding-right: 44px;
  }
  .embed { height: 80px; }
  .embed.oculto {
    height: 0;
    overflow: hidden;
  }
  .embed :global(iframe) {
    border: 0;
    border-radius: 12px;
    display: block;
  }
  .fechar {
    position: absolute;
    top: 12px;
    right: calc(var(--gutter) - 8px);
    color: var(--suave);
    padding: 8px;
  }
  @media (min-width: 900px) {
    .dentro { padding-right: 0; }
  }

  .completo { padding: 2px 0; }
  .linha {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  .linha img {
    width: 44px;
    height: 44px;
    border-radius: 6px;
    object-fit: cover;
    flex: none;
  }
  .titulo { flex: 1; min-width: 0; display: flex; flex-direction: column; }
  .titulo strong, .titulo span {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .titulo strong { font-weight: 600; }
  .titulo span { color: var(--suave); font-size: 0.9rem; }
  .tocar {
    width: 44px;
    height: 44px;
    flex: none;
    border-radius: 999px;
    background: var(--destaque);
    color: var(--sobre-destaque);
    display: grid;
    place-items: center;
  }

  .progresso {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-top: 8px;
    font-size: 0.8rem;
    color: var(--suave);
    font-variant-numeric: tabular-nums;
  }
  .trilho {
    flex: 1;
    height: 16px;
    display: flex;
    align-items: center;
    cursor: pointer;
    position: relative;
  }
  .trilho::before {
    content: '';
    position: absolute;
    left: 0;
    right: 0;
    height: 4px;
    border-radius: 2px;
    background: var(--linha);
  }
  .trilho span {
    position: relative;
    height: 4px;
    border-radius: 2px;
    background: var(--destaque);
  }

  .carregando {
    margin: 0;
    padding: 14px 0;
    color: var(--suave);
  }
  .aviso {
    margin: 8px 0 0;
    font-size: 0.88rem;
    color: var(--suave);
    line-height: 1.5;
  }
  .links { display: flex; flex-wrap: wrap; gap: 16px; margin-top: 4px; }
  .links .texto-acao { font-size: inherit; }
</style>
