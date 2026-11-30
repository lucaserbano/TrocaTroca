<script>
  import { app, nomeSugerido, criarPlaylist } from '../lib/estado.svelte.js'

  let nomePlaylist = $state('')
  let criando = $state(false)

  $effect(() => {
    if (!app.selecao.length) criando = false
  })

  function abrir() {
    nomePlaylist = nomeSugerido()
    criando = true
  }

  function criar(e) {
    e.preventDefault()
    if (nomePlaylist.trim()) criarPlaylist(nomePlaylist.trim())
  }
</script>

{#if app.selecao.length}
  <div class="barra">
    <div class="dentro">
      {#if criando}
        <form onsubmit={criar}>
          <input bind:value={nomePlaylist} aria-label="Nome da playlist" />
          <button class="botao" disabled={!!app.ocupado}>{app.ocupado === 'Criando playlist' ? 'Criando' : 'Criar no Spotify'}</button>
          <button type="button" class="texto-acao" onclick={() => (criando = false)}>Voltar</button>
        </form>
      {:else}
        <span>{app.selecao.length} {app.selecao.length === 1 ? 'música selecionada' : 'músicas selecionadas'}</span>
        <button class="texto-acao" onclick={() => (app.selecao = [])}>Limpar</button>
        <button class="botao" onclick={abrir}>Criar playlist</button>
      {/if}
    </div>
  </div>
{/if}

<style>
  .barra {
    padding: 12px var(--gutter);
    background: var(--fundo);
    border-top: 1px solid var(--linha);
  }
  .dentro {
    max-width: calc(var(--largura) - 2 * var(--gutter));
    margin: 0 auto;
    display: flex;
    align-items: center;
    gap: 16px;
  }
  .dentro > span { flex: 1; }
  form { display: flex; gap: 8px; flex: 1; align-items: center; }
  input {
    flex: 1;
    min-width: 0;
    padding: 9px 12px;
    border: 1px solid var(--linha-forte);
    border-radius: 10px;
    background: var(--fundo);
  }
  @media (max-width: 560px) {
    form { flex-wrap: wrap; }
    input { flex-basis: 100%; }
  }
</style>
