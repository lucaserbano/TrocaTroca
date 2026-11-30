<script>
  import { app, nome, outro, reacao } from '../lib/estado.svelte.js'
  import { LABELS } from '../lib/labels.js'

  const pessoas = ['lucas', 'rodrigo']

  function musicasDe(p) {
    const ids = new Set(app.rodadas.filter((r) => r.dono === p).map((r) => r.id))
    return app.musicas.filter((m) => ids.has(m.rodada_id))
  }

  function artistasDe(p) {
    const contagem = new Map()
    for (const m of musicasDe(p)) for (const a of m.artistas) contagem.set(a, (contagem.get(a) ?? 0) + 1)
    return contagem
  }

  const dados = $derived(
    pessoas.map((p) => {
      const ms = musicasDe(p)
      const o = outro(p)
      const ouvidas = ms.filter((m) => reacao(m.id, o)?.ouvida).length
      const curtidas = ms.filter((m) => reacao(m.id, o)?.reacao).length
      const labels = LABELS.map((l) => ({ l, n: ms.filter((m) => m.labels.includes(l)).length }))
        .filter((x) => x.n)
        .sort((a, b) => b.n - a.n)
      const artistas = [...artistasDe(p)].sort((a, b) => b[1] - a[1]).slice(0, 5)
      return {
        p,
        total: ms.length,
        trocas: app.rodadas.filter((r) => r.dono === p).length,
        ouvidas,
        curtidas,
        taxa: ouvidas ? Math.round((curtidas / ouvidas) * 100) : 0,
        labels,
        maxLabel: Math.max(1, ...labels.map((x) => x.n)),
        artistas,
      }
    }),
  )

  const emComum = $derived.by(() => {
    const a = artistasDe('lucas')
    const b = artistasDe('rodrigo')
    return [...a.keys()].filter((x) => b.has(x)).sort((x, y) => x.localeCompare(y, 'pt'))
  })

  function lista(itens) {
    if (itens.length <= 1) return itens.join('')
    return itens.slice(0, -1).join(', ') + ' e ' + itens.at(-1)
  }
</script>

<section class="numeros">
  <div class="colunas">
    {#each dados as d (d.p)}
      <div class="coluna">
        <h2>{nome(d.p)} mandou</h2>
        <p class="grande">{d.total} <span>{d.total === 1 ? 'música' : 'músicas'} em {d.trocas} {d.trocas === 1 ? 'troca' : 'trocas'}</span></p>
        <p>
          O {nome(outro(d.p))} ouviu {d.ouvidas} e curtiu {d.curtidas}.
          {#if d.ouvidas}Isso dá {d.taxa}% de acerto entre as ouvidas.{/if}
        </p>

        {#if d.labels.length}
          <h3>Labels mais usadas</h3>
          <ul class="barras">
            {#each d.labels as x (x.l)}
              <li>
                <span class="nome">{x.l}</span>
                <span class="trilho"><span style="width: {(x.n / d.maxLabel) * 100}%"></span></span>
                <span class="n">{x.n}</span>
              </li>
            {/each}
          </ul>
        {/if}

        {#if d.artistas.length}
          <h3>Artistas que mais aparecem</h3>
          <p>{lista(d.artistas.map(([a, n]) => (n > 1 ? `${a} (${n})` : a)))}</p>
        {/if}
      </div>
    {/each}
  </div>

  <div class="comum">
    <h3>Artistas que os dois mandaram</h3>
    {#if emComum.length}
      <p>{lista(emComum)}</p>
    {:else}
      <p class="suave">Nenhum ainda.</p>
    {/if}
  </div>
</section>

<style>
  .colunas {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 48px;
  }
  @media (max-width: 640px) {
    .colunas { grid-template-columns: 1fr; gap: 40px; }
  }
  h2 { font-size: 1.25rem; font-weight: 600; margin: 0; }
  h3 { font-size: 1rem; font-weight: 600; margin: 28px 0 10px; }
  p { margin: 8px 0 0; line-height: 1.55; }
  .grande { font-size: 2.5rem; font-weight: 600; line-height: 1.1; margin-top: 12px; }
  .grande span { font-size: 1rem; font-weight: 400; color: var(--suave); }
  .barras { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; }
  .barras li {
    display: grid;
    grid-template-columns: 9.5em 1fr 2em;
    align-items: center;
    gap: 10px;
    font-size: 0.92rem;
  }
  .trilho { height: 6px; background: var(--linha); border-radius: 3px; overflow: hidden; }
  .trilho span { display: block; height: 100%; background: var(--destaque); border-radius: 3px; }
  .n { color: var(--suave); text-align: right; font-variant-numeric: tabular-nums; }
  .comum { margin-top: 48px; padding-top: 8px; border-top: 1px solid var(--linha); }
  .suave { color: var(--suave); }
</style>
