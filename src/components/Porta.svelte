<script>
  import { app, entrar, escolherQuem } from '../lib/estado.svelte.js'
  import { PESSOAS } from '../config.js'

  let chave = $state('')

  function enviar(e) {
    e.preventDefault()
    const t = chave.trim()
    const daUrl = t.match(/chave=([^&\s]+)/)
    entrar(daUrl ? daUrl[1] : t)
  }
</script>

<main class="porta">
  <h1>Troca troca de músicas</h1>

  {#if app.fase === 'abrindo'}
    <p class="suave">Abrindo</p>
  {:else if app.fase === 'quem'}
    <p>Quem está ouvindo?</p>
    <div class="pessoas">
      {#each Object.entries(PESSOAS) as [id, n] (id)}
        <button class="botao" onclick={() => escolherQuem(id)}>Sou o {n}</button>
      {/each}
    </div>
    <p class="suave">Fica guardado neste navegador.</p>
  {:else if app.fase === 'erro'}
    <p>Não consegui falar com o banco de dados.</p>
    <p class="suave">{app.erro}</p>
  {:else}
    <p>
      {app.fase === 'chave-errada'
        ? 'Essa chave não abre o site. Confira o link que vocês combinaram.'
        : 'Esse site é só do Lucas e do Rodrigo. Abra pelo link com a chave ou cole a chave aqui.'}
    </p>
    <form onsubmit={enviar}>
      <input type="password" bind:value={chave} placeholder="Chave" aria-label="Chave" />
      <button class="botao">Entrar</button>
    </form>
  {/if}
</main>

<style>
  .porta {
    max-width: 420px;
    margin: 0 auto;
    padding: 18vh var(--gutter) 64px;
  }
  h1 { font-size: 1.75rem; font-weight: 600; margin: 0 0 24px; }
  p { margin: 0 0 16px; line-height: 1.55; }
  .suave { color: var(--suave); }
  .pessoas { display: flex; gap: 8px; margin-bottom: 16px; }
  form { display: flex; gap: 8px; }
  input {
    flex: 1;
    min-width: 0;
    padding: 10px 12px;
    border: 1px solid var(--linha-forte);
    border-radius: 10px;
    background: var(--fundo);
  }
</style>
