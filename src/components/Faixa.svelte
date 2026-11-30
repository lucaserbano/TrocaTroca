<script>
  import { app, nome, outro, reacao, editarMusica, reagir, tocar, alternarSelecao } from '../lib/estado.svelte.js'
  import { LABELS } from '../lib/labels.js'
  import { duracao, tempo, lerTempo, linkLetra } from '../lib/util.js'
  import Icone from './Icone.svelte'

  let { musica, dono } = $props()

  const meu = $derived(app.quem === dono)
  const minha = $derived(reacao(musica.id, app.quem))
  const dele = $derived(reacao(musica.id, outro(dono)))
  const selecionada = $derived(app.selecao.includes(musica.id))
  const tocando = $derived(app.tocando?.spotify_id === musica.spotify_id)

  let editandoLabels = $state(false)
  let descricao = $state('')
  let destaque = $state('')
  let comentario = $state('')

  $effect.pre(() => { descricao = musica.descricao })
  $effect.pre(() => { destaque = tempo(musica.destaque_s) })
  $effect.pre(() => { comentario = minha?.comentario ?? '' })

  function salvarDescricao() {
    if (descricao !== musica.descricao) editarMusica(musica.id, { descricao })
  }

  function salvarDestaque() {
    const s = lerTempo(destaque)
    if (s === undefined) {
      destaque = tempo(musica.destaque_s)
      return
    }
    if (s !== musica.destaque_s) editarMusica(musica.id, { destaque_s: s })
    destaque = tempo(s)
  }

  function alternarLabel(l) {
    const labels = musica.labels.includes(l) ? musica.labels.filter((x) => x !== l) : [...musica.labels, l]
    editarMusica(musica.id, { labels: LABELS.filter((x) => labels.includes(x)) })
  }

  function salvarComentario() {
    if (comentario !== (minha?.comentario ?? '')) reagir(musica.id, { comentario })
  }

  function alternarReacao(r) {
    reagir(musica.id, { reacao: minha?.reacao === r ? null : r, ouvida: true })
  }

  function crescer(el) {
    const ajustar = () => {
      el.style.height = 'auto'
      el.style.height = el.scrollHeight + 'px'
    }
    ajustar()
    el.addEventListener('input', ajustar)
    return { destroy: () => el.removeEventListener('input', ajustar) }
  }
</script>

<article class="faixa" class:tocando>
  <div class="topo">
    <label class="marcar" title="Selecionar para playlist">
      <input type="checkbox" checked={selecionada} onchange={() => alternarSelecao(musica.id)} />
      <span class="caixa" class:ligada={selecionada}>
        {#if selecionada}<Icone nome="check" tamanho={14} />{/if}
      </span>
    </label>

    <button class="capa" onclick={() => tocar(musica)} aria-label="Tocar {musica.nome}">
      {#if musica.capa}<img src={musica.capa} alt="" loading="lazy" />{/if}
      <span class="play"><Icone nome="play" tamanho={20} /></span>
    </button>

    <div class="titulo">
      <h3>{musica.nome}</h3>
      <p>{musica.artistas.join(', ')}</p>
    </div>

    <span class="duracao">{duracao(musica.duracao_ms)}</span>
  </div>

  <div class="corpo">
    {#if meu}
      <textarea
        class="descricao-edicao"
        rows="1"
        placeholder="Por que essa música?"
        bind:value={descricao}
        onblur={salvarDescricao}
        use:crescer
      ></textarea>
    {:else if musica.descricao}
      <p class="descricao">{musica.descricao}</p>
    {/if}

    <div class="labels">
      {#each meu && editandoLabels ? LABELS : musica.labels as l (l)}
        {#if meu}
          <button class="label" class:ativa={musica.labels.includes(l)} onclick={() => alternarLabel(l)}>{l}</button>
        {:else}
          <span class="label ativa">{l}</span>
        {/if}
      {/each}
      {#if meu}
        <button class="texto-acao" onclick={() => (editandoLabels = !editandoLabels)}>
          {editandoLabels ? 'Pronto' : musica.labels.length ? 'Editar labels' : 'Adicionar labels'}
        </button>
      {/if}
    </div>

    <div class="extras">
      {#if meu}
        <label class="destaque-edicao">
          Presta atenção em
          <input
            type="text"
            inputmode="numeric"
            placeholder="0:00"
            bind:value={destaque}
            onblur={salvarDestaque}
            onkeydown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
          />
        </label>
      {:else if musica.destaque_s != null}
        <button class="texto-acao destaque" onclick={() => tocar(musica, musica.destaque_s)}>
          Presta atenção em {tempo(musica.destaque_s)}
        </button>
      {/if}
      {#if musica.labels.includes('veja a letra')}
        <a class="texto-acao" href={linkLetra(musica.nome, musica.artistas)} target="_blank" rel="noopener">Ver a letra</a>
      {/if}
    </div>

    {#if meu}
      {#if dele && (dele.ouvida || dele.reacao || dele.comentario)}
        <div class="resposta">
          <span class="quem-respondeu">
            {nome(outro(dono))}
            {#if dele.reacao === 'amei'}amou{:else if dele.reacao === 'fogo'}achou fogo{:else if dele.ouvida}ouviu{/if}
            {#if dele.reacao}<Icone nome={dele.reacao === 'amei' ? 'coracao' : 'fogo'} tamanho={15} cheio />{/if}
          </span>
          {#if dele.comentario}<p>{dele.comentario}</p>{/if}
        </div>
      {/if}
    {:else}
      <div class="reagir">
        <button class="pilula" class:ativa={minha?.ouvida} onclick={() => reagir(musica.id, { ouvida: !minha?.ouvida })}>
          <Icone nome="check" tamanho={15} /> Ouvi
        </button>
        <button class="icone-botao" class:amei={minha?.reacao === 'amei'} onclick={() => alternarReacao('amei')} aria-label="Amei">
          <Icone nome="coracao" cheio={minha?.reacao === 'amei'} />
        </button>
        <button class="icone-botao" class:fogo={minha?.reacao === 'fogo'} onclick={() => alternarReacao('fogo')} aria-label="Fogo">
          <Icone nome="fogo" cheio={minha?.reacao === 'fogo'} />
        </button>
        <input
          class="comentario"
          type="text"
          placeholder="Responder"
          bind:value={comentario}
          onblur={salvarComentario}
          onkeydown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
        />
      </div>
    {/if}
  </div>
</article>

<style>
  .faixa {
    padding: 20px 0;
    border-bottom: 1px solid var(--linha);
  }
  .topo {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  .marcar input { position: absolute; opacity: 0; pointer-events: none; }
  .marcar { cursor: pointer; display: flex; padding: 4px; margin: -4px; }
  .caixa {
    width: 18px;
    height: 18px;
    border: 1.5px solid var(--linha-forte);
    border-radius: 5px;
    display: grid;
    place-items: center;
    color: var(--fundo);
  }
  .caixa.ligada { background: var(--destaque); border-color: var(--destaque); color: var(--sobre-destaque); }
  .marcar input:focus-visible + .caixa { outline: 2px solid var(--texto); outline-offset: 2px; }

  .capa {
    position: relative;
    width: 52px;
    height: 52px;
    flex: none;
    border-radius: 6px;
    overflow: hidden;
    background: var(--linha);
  }
  .capa img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .play {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    color: #fff;
    background: rgb(0 0 0 / 0.35);
    opacity: 0;
    transition: opacity 0.15s;
  }
  .capa:hover .play, .capa:focus-visible .play, .tocando .play { opacity: 1; }

  .titulo { flex: 1; min-width: 0; }
  h3 {
    font-size: 1rem;
    font-weight: 600;
    margin: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .tocando h3 { color: var(--destaque-texto); }
  .tocando .capa { box-shadow: 0 0 0 2px var(--destaque); }
  .titulo p {
    margin: 2px 0 0;
    color: var(--suave);
    font-size: 0.9rem;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .duracao { color: var(--suave); font-size: 0.85rem; font-variant-numeric: tabular-nums; }

  .corpo { padding-left: 94px; }
  @media (max-width: 560px) {
    .corpo { padding-left: 0; }
  }

  .descricao, .descricao-edicao {
    margin: 12px 0 0;
    font-size: 0.98rem;
    line-height: 1.55;
    white-space: pre-wrap;
  }
  .descricao-edicao {
    width: 100%;
    resize: none;
    border: 0;
    border-bottom: 1px solid transparent;
    padding: 0 0 4px;
    background: none;
    overflow: hidden;
  }
  .descricao-edicao:hover { border-bottom-color: var(--linha); }
  .descricao-edicao:focus { outline: none; border-bottom-color: var(--linha-forte); }

  .labels {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-top: 10px;
    align-items: center;
  }
  .label {
    font-size: 0.85rem;
    padding: 3px 10px;
    border-radius: 999px;
    border: 1px solid var(--linha);
    color: var(--suave);
  }
  .label.ativa {
    border-color: transparent;
    background: var(--chip);
    color: var(--texto);
  }
  button.label:hover { border-color: var(--linha-forte); }

  .extras {
    display: flex;
    flex-wrap: wrap;
    gap: 16px;
    margin-top: 10px;
    align-items: center;
  }
  .extras:empty { display: none; }
  .destaque-edicao { color: var(--suave); font-size: 0.9rem; display: flex; align-items: center; gap: 6px; }
  .destaque-edicao input {
    width: 52px;
    padding: 2px 6px;
    border: 1px solid var(--linha);
    border-radius: 6px;
    background: none;
    font-variant-numeric: tabular-nums;
  }
  .destaque { color: var(--destaque-texto); text-decoration-color: var(--destaque); text-decoration-thickness: 2px; }

  .resposta {
    margin-top: 14px;
    padding-left: 12px;
    border-left: 2px solid var(--destaque);
    font-size: 0.95rem;
  }
  .quem-respondeu { color: var(--suave); display: inline-flex; gap: 6px; align-items: center; }
  .quem-respondeu :global(svg) { color: var(--destaque); }
  .resposta p { margin: 4px 0 0; }

  .reagir {
    display: flex;
    align-items: center;
    gap: 6px;
    margin-top: 14px;
  }
  .pilula {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    font-size: 0.88rem;
    padding: 5px 12px 5px 9px;
    border: 1px solid var(--linha);
    border-radius: 999px;
    color: var(--suave);
  }
  .pilula.ativa { background: var(--destaque); color: var(--sobre-destaque); border-color: var(--destaque); }
  .icone-botao { color: var(--suave); padding: 6px; border-radius: 999px; display: grid; }
  .icone-botao:hover { color: var(--texto); }
  .icone-botao.amei, .icone-botao.fogo { color: var(--destaque); }
  .comentario {
    flex: 1;
    min-width: 0;
    border: 0;
    border-bottom: 1px solid var(--linha);
    background: none;
    padding: 6px 2px;
    margin-left: 6px;
  }
  .comentario:focus { outline: none; border-bottom-color: var(--linha-forte); }
</style>
