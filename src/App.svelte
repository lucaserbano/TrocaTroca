<script>
  import { onMount } from 'svelte'
  import { app, abrir, nome, outro, mudarAba, escolherQuem, recarregar } from './lib/estado.svelte.js'
  import * as spotify from './lib/spotify.js'
  import { preparar, encerrar } from './lib/tocador.svelte.js'
  import Porta from './components/Porta.svelte'
  import Aba from './components/Aba.svelte'
  import Numeros from './components/Numeros.svelte'
  import BarraSelecao from './components/BarraSelecao.svelte'
  import Player from './components/Player.svelte'
  import Icone from './components/Icone.svelte'

  onMount(() => {
    abrir().then(() => preparar().catch(() => {}))
    // Ao voltar para a aba do navegador, traz o que o outro fez
    const aoVoltar = () => {
      if (document.visibilityState === 'visible' && app.fase === 'pronto') recarregar().catch(() => {})
    }
    document.addEventListener('visibilitychange', aoVoltar)
    return () => document.removeEventListener('visibilitychange', aoVoltar)
  })

  let conectadoSpotify = $state(spotify.conectado())

  $effect(() => {
    if (!app.aviso) return
    const id = app.aviso.id
    const t = setTimeout(() => { if (app.aviso?.id === id) app.aviso = null }, app.aviso.link ? 12000 : 5000)
    return () => clearTimeout(t)
  })

  const abas = [
    { id: 'lucas', nome: 'Lucas' },
    { id: 'rodrigo', nome: 'Rodrigo' },
  ]
</script>

{#if app.fase !== 'pronto'}
  <Porta />
{:else}
  <div class="pagina">
    <header class="topo">
      <h1>Troca troca de músicas</h1>
      <div class="quem">
        <span>Você é o {nome(app.quem)}.</span>
        <button class="texto-acao" onclick={() => escolherQuem(outro(app.quem))}>Trocar</button>
        {#if conectadoSpotify}
          <button class="texto-acao" onclick={() => { spotify.desconectar(); encerrar(); conectadoSpotify = false }}>Desconectar Spotify</button>
        {/if}
      </div>
    </header>

    <nav class="abas">
      {#each abas as a (a.id)}
        <button class:ativa={app.aba === a.id} onclick={() => mudarAba(a.id)}><span class="longo">Seleção do</span> {a.nome}</button>
      {/each}
      <button class="numeros" class:ativa={app.aba === 'numeros'} onclick={() => mudarAba('numeros')}>Números</button>
    </nav>

    <main>
      {#if app.aba === 'numeros'}
        <Numeros />
      {:else}
        {#key app.aba}
          <Aba dono={app.aba} />
        {/key}
      {/if}
    </main>
  </div>

  <div class="rodape">
    {#if app.aviso}
      <div class="aviso" role="status">
        <span>{app.aviso.texto}</span>
        {#if app.aviso.link}
          <a href={app.aviso.link} target="_blank" rel="noopener">Abrir <Icone nome="externo" tamanho={14} /></a>
        {/if}
        <button onclick={() => (app.aviso = null)} aria-label="Fechar aviso"><Icone nome="fechar" tamanho={16} /></button>
      </div>
    {/if}
    <BarraSelecao />
    <Player />
  </div>
{/if}

<style>
  .pagina {
    max-width: var(--largura);
    margin: 0 auto;
    padding: 40px var(--gutter) 240px;
  }
  .topo {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: baseline;
    gap: 8px 24px;
  }
  h1 { font-size: 1.2rem; font-weight: 600; margin: 0; }
  .quem { display: flex; flex-wrap: wrap; gap: 14px; color: var(--suave); font-size: 0.92rem; }

  .abas {
    display: flex;
    gap: 24px;
    margin: 36px 0 32px;
    border-bottom: 1px solid var(--linha);
    overflow-x: auto;
  }
  .abas button {
    padding: 0 0 12px;
    font-size: 1.05rem;
    color: var(--suave);
    border-bottom: 2px solid transparent;
    margin-bottom: -1px;
    white-space: nowrap;
  }
  .abas button:hover { color: var(--texto); }
  .abas button.ativa { color: var(--texto); border-bottom-color: var(--texto); }
  .abas .numeros { margin-left: auto; }
  @media (max-width: 480px) {
    .longo { display: none; }
  }

  .rodape {
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: 10;
  }
  .aviso {
    max-width: calc(var(--largura) - 2 * var(--gutter));
    margin: 0 auto 12px;
    width: calc(100% - 2 * var(--gutter));
    box-shadow: 0 4px 16px rgb(0 0 0 / 0.12);
    display: flex;
    align-items: center;
    gap: 14px;
    padding: 12px 12px 12px 16px;
    background: var(--texto);
    color: var(--fundo);
    border-radius: 12px;
    font-size: 0.95rem;
  }
  .aviso span { flex: 1; }
  .aviso a { color: inherit; display: inline-flex; align-items: center; gap: 4px; }
  .aviso button { color: inherit; display: grid; opacity: 0.7; }
</style>
