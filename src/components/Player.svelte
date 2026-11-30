<script>
  import { app } from '../lib/estado.svelte.js'
  import Icone from './Icone.svelte'

  let caixa = $state()
  let controle = null
  let pendente = null
  let carregando = false

  function carregarApi() {
    if (window.SpotifyIframeApi) return Promise.resolve(window.SpotifyIframeApi)
    return new Promise((resolve) => {
      window.onSpotifyIframeApiReady = (api) => {
        window.SpotifyIframeApi = api
        resolve(api)
      }
      if (!carregando) {
        carregando = true
        const s = document.createElement('script')
        s.src = 'https://open.spotify.com/embed/iframe-api/v1'
        s.async = true
        document.body.appendChild(s)
      }
    })
  }

  function abrir(t) {
    const uri = `spotify:track:${t.spotify_id}`
    if (controle) {
      controle.loadUri(uri, false, t.inicio)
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
      })
    })
  }

  $effect(() => {
    const t = app.tocando
    if (t && caixa) abrir(t)
  })

  function fechar() {
    controle?.pause?.()
    app.tocando = null
  }
</script>

<div class="player" class:visivel={app.tocando}>
  <div class="embed" bind:this={caixa}></div>
  <button class="fechar" onclick={fechar} aria-label="Fechar player">
    <Icone nome="fechar" />
  </button>
</div>

<style>
  .player {
    display: none;
    align-items: center;
    gap: 8px;
    padding: 8px var(--gutter);
    background: var(--fundo);
    border-top: 1px solid var(--linha);
  }
  .visivel { display: flex; }
  .embed {
    flex: 1;
    min-width: 0;
    height: 80px;
    max-width: calc(var(--largura) - 2 * var(--gutter));
    margin: 0 auto;
  }
  .embed :global(iframe) {
    border: 0;
    border-radius: 12px;
    display: block;
  }
  .fechar {
    color: var(--suave);
    padding: 8px;
  }
</style>
