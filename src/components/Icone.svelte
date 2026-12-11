<script>
  let { nome, tamanho = 18, cheio = false } = $props()
</script>

<svg width={tamanho} height={tamanho} viewBox="0 0 24 24" aria-hidden="true"
  fill={cheio ? 'currentColor' : 'none'} stroke="currentColor" stroke-width="1.6"
  stroke-linecap="round" stroke-linejoin="round">
  {#if nome === 'play'}
    <path d="M8 5.5v13l10.5-6.5z" fill="currentColor" stroke="none" />
  {:else if nome === 'pausa'}
    <path d="M8 5.5h2.6v13H8zM13.4 5.5H16v13h-2.6z" fill="currentColor" stroke="none" />
  {:else if nome === 'coracao'}
    <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7z" />
  {:else if nome === 'fogo'}
    <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.07-2.14-.22-4.05 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.15.43-2.29 1-3a2.5 2.5 0 0 0 2.5 2.5z" />
  {:else if nome === 'check'}
    <path d="M5 12.5l4.5 4.5L19 7.5" fill="none" />
  {:else if nome === 'fechar'}
    <path d="M6 6l12 12M18 6L6 18" fill="none" />
  {:else if nome === 'externo'}
    <path d="M14 5h5v5M19 5l-8 8M17 14v5H5V7h5" fill="none" />
  {/if}
</svg>
