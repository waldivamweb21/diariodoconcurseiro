# Diário do Concurseiro

Um diário de estudos para anotar o que você fez em cada dia e analisar, no fim do dia, como os estudos estão fluindo. Funciona como aplicativo no celular (PWA) e também como programa no computador (Electron).

**Abrir o app:** https://waldivamweb21.github.io/diariodoconcurseiro/

## O que o app faz

- **Calendário colorido**, para ver o mês inteiro de relance:

  | Cor | Símbolo | Significado |
  |---|---|---|
  | Verde | ✓ | Dia fechado com o botão "Fechar o dia" |
  | Amarelo | … | Tem anotação, mas o dia ainda não foi fechado |
  | Vermelho | × | Dia passado sem nenhuma anotação, a partir do primeiro dia em que você usou o app |
  | Cinza | – | Dia de descanso (não quebra a sequência) |

  Dias futuros ficam sem cor. Dias passados podem ser preenchidos a qualquer momento.
- **Folha do dia:** campo livre para "o que fiz hoje", tempo estudado e fluxo do dia (travado, fraco, ok, bom ou ótimo). Salva automaticamente enquanto você escreve.
- **Análise do fim do dia:** três campos, "o que rendeu", "o que travou" e "amanhã".
- **Resumo do mês:** quantidade de dias de cada cor, fluxo médio e sequência de dias seguidos.
- **Últimos 7 dias:** lista com o que foi feito, o fluxo e a análise de cada dia.
- **Dashboard:** tela com gráficos de tempo estudado por dia, fluxo por dia, situação dos dias (feito, em andamento, não fez, descanso), média por dia da semana e os últimos pontos em que você travou. Dá para ver os últimos 7 ou 30 dias.
- **Menu:** no celular, o botão de três linhas (hambúrguer) abre o menu com Diário, Dashboard, modo escuro, Backup e Restaurar. No computador, as abas ficam no topo.
- **Backup e restauração:** baixa e carrega um arquivo `.json` com todas as anotações.
- **Tema claro ou escuro:** botão no topo para alternar. Sem escolha sua, segue o tema do aparelho.
- **Funciona offline** depois da primeira abertura.

## Instalar no Android

1. Abra o endereço do app no **Chrome** do celular. Na primeira vez precisa de internet.
2. Toque nos três pontos do Chrome e em **Instalar app** (ou **Adicionar à tela inicial**).
3. O ícone "Concurseiro" aparece na tela inicial, e o app abre em tela cheia.

## Seus dados

As anotações ficam **somente no aparelho** em que você escreveu (no navegador, em IndexedDB). Nada é enviado para a internet.

- O celular e o computador **não sincronizam** entre si. Para levar as anotações de um para o outro, use **Backup** em um e **Restaurar** no outro.
- Se você limpar os dados do Chrome ou desinstalar o app, as anotações somem. Baixe um backup de vez em quando.

## Publicar sua própria cópia no GitHub Pages

1. Crie um repositório público e envie o conteúdo da pasta do app para a **raiz** (o `index.html` precisa ficar na primeira tela do repositório).
2. Vá em **Settings > Pages**, escolha **Deploy from a branch**, branch `main` e pasta `/ (root)`.
3. Aguarde um ou dois minutos. O endereço será `https://SEU-USUARIO.github.io/NOME-DO-REPOSITORIO/`.

### Atualizar depois

Ao mudar qualquer arquivo, troque o nome da versão na primeira linha do `sw.js` (por exemplo, de `diariodoconcurseiro-mobile-v1-6` para `diariodoconcurseiro-mobile-v1-7`). Sem isso, o celular continua mostrando a versão antiga guardada no cache.

## Arquivos do projeto

```
index.html              página do app
manifest.json           nome, cores e ícones para instalar no Android
sw.js                   service worker: guarda os arquivos para uso offline
icon-192.png            ícone do app
icon-512.png            ícone do app, tamanho grande
icon-maskable-512.png   ícone para o formato redondo do Android
css/style.css           estilos (cores do calendário, tema escuro)
js/db.js                armazenamento no navegador (IndexedDB)
js/app.js               calendário, folha do dia, resumo, backup
.nojekyll               evita o processamento do Jekyll no GitHub Pages
```

## Tecnologias

HTML5, Bootstrap 5, CSS3, JavaScript, IndexedDB, PWA (manifest e service worker). A versão para computador usa Electron.

## Versão para computador (Electron)

É uma entrega separada (`diariodoconcurseiro-desktop`). Com o Node.js instalado:

```
npm install
npm start
```

Para gerar o instalador: `npm run dist`.
