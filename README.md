# Troca troca de músicas

Site do Lucas e do Rodrigo para trocar playlists do Spotify, com descrição, labels e reações em cada música.

Endereço: https://lucaserbano.github.io/TrocaTroca/

## Como funciona

- Cada um cola o link de uma playlist que fez no Spotify. Ela vira uma "troca" na sua aba.
- Quem mandou escreve por que escolheu cada música, coloca labels e pode marcar um minuto para prestar atenção.
- Quem recebe ouve no player do site, marca como ouvida, reage e responde.
- Com o Spotify conectado e conta Premium, a música toca inteira e do começo, no computador. Sem isso (ou no celular), o site usa o player embutido do Spotify, que pode tocar só uma prévia de 30 segundos.
- Dá para selecionar músicas (das duas abas) e criar uma playlist nova no seu Spotify.
- A aba Números mostra labels mais usadas, artistas em comum e quanto cada um acertou.

## Configuração (uma vez só)

### 1. Spotify

1. Em developer.spotify.com/dashboard, crie um app (a conta do dono precisa ser Premium).
2. Redirect URIs: `https://lucaserbano.github.io/TrocaTroca/` e `http://127.0.0.1:5173/`.
3. Marque Web API.
4. Em User Management, adicione o e-mail da conta Spotify do Rodrigo.
5. Copie o Client ID para `src/config.js`. O Client Secret não é usado.

### 2. Supabase

1. Crie um projeto em supabase.com (região São Paulo).
2. Abra o SQL Editor, cole o conteúdo de `supabase/schema.sql` e clique em Run.
3. O resultado mostra a chave do site. Guarde.
4. Em Project Settings, API, copie a Project URL e a chave publishable (ou anon) para `src/config.js`.

### 3. GitHub Pages

Em Settings, Pages, escolha "GitHub Actions" como fonte. Cada alteração na branch `main` publica o site.

### 4. O link de vocês

```
https://lucaserbano.github.io/TrocaTroca/#chave=A_CHAVE_DO_PASSO_2
```

Abra uma vez por esse link em cada aparelho. O navegador memoriza a chave e quem você é. Sem a chave, o banco não mostra nem aceita nada.

Para trocar a chave: no SQL Editor, rode `update privado.config set chave = 'nova-chave';`.

## Rodar no computador

```
npm install
npm run dev
```

Abre em http://127.0.0.1:5173/.

## Estrutura

```
src/
  config.js              chaves públicas do Spotify e do Supabase
  App.svelte             cabeçalho, abas e rodapé
  lib/spotify.js         login com Spotify, importar e criar playlist
  lib/db.js              leitura e gravação no Supabase
  lib/estado.svelte.js   estado do site e ações
  lib/labels.js          as 7 labels
  components/            aba, música, player, números, seleção, entrada
supabase/schema.sql      tabelas e regras de acesso
```
