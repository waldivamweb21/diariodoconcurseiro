# Diário de Estudos, versão mobile 1 (PWA)

Pasta pronta para publicar no GitHub Pages e instalar no Android.

## Publicar no GitHub

1. No GitHub, crie um repositório novo (por exemplo `diario-estudos`), público.
2. Envie para a raiz do repositório o CONTEÚDO desta pasta (index.html, sw.js, manifest.json,
   as pastas css, js e icons, e o arquivo .nojekyll). O `index.html` precisa ficar na raiz.
   Pelo site: "Add file" > "Upload files" e arraste os arquivos e pastas.
3. Vá em Settings > Pages. Em "Build and deployment", escolha "Deploy from a branch",
   branch `main` e pasta `/ (root)`. Salve.
4. Espere um ou dois minutos. O endereço será `https://SEU-USUARIO.github.io/diario-estudos/`.

## Instalar no Android

1. Abra o endereço no Chrome do celular. Na primeira vez precisa de internet.
2. Toque nos três pontos e em "Instalar app" (ou "Adicionar à tela inicial").
3. Depois disso o app abre em tela cheia e funciona sem internet.

## Dados e backup

As anotações ficam só neste aparelho. Use "Backup" de vez em quando para baixar um arquivo .json
e "Restaurar" para levá-lo a outro aparelho, como a versão desktop.
Se limpar os dados do Chrome, as anotações somem: o backup protege contra isso.

## Atualizar o app depois

Ao mudar qualquer arquivo, altere também o número em `CACHE` no início do `sw.js`
(por exemplo, `diario-estudos-mobile-v2`), senão o celular continua mostrando a versão antiga.
