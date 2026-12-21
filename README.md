# Sudoku

Sudoku online, somente frontend, feito com **Phaser** e **TypeScript**.

**Jogar:** https://welyngton.github.io/sudoku/

## Recursos

- 5 níveis, de muito fácil a muito difícil, todos com solução única
- Randomizador de fases (o número da fase reproduz o mesmo tabuleiro)
- Caixinhas de anotação em cada casa
- Tutorial interativo em 10 passos e linha do tempo da história do Sudoku
- Português, inglês, japonês, mandarim (chinês simplificado), espanhol e francês
- Música e efeitos sintetizados com Web Audio (sem arquivos de áudio)
- Layout para celulares, telas quadradas, tablets e computadores
- Erros apontados só quando o tabuleiro está completo
- Desfazer, apagar, dica, pausa, recordes e partida salva no navegador

## Níveis

A dificuldade é definida pelas técnicas lógicas exigidas, não só pela quantidade de pistas.

| Nível | Pistas (aprox.) | Técnicas necessárias |
|---|---|---|
| Muito fácil | 46 | candidatos únicos |
| Fácil | 38 | candidatos únicos |
| Médio | 30 | único oculto |
| Difícil | 24–25 | candidatos travados e pares |
| Muito difícil | 22–27 | trios, X-Wing ou além |

## Teclado

`1`–`9` preenche · `N` anota · `Z` desfaz · `H` dica · `0`/`Delete` apaga · setas movem · `P`/`Esc` pausa

## Desenvolvimento

```bash
npm install
npm run dev        # servidor local
npm test           # testes
npm run build      # verifica tipos e gera dist/
npm run deploy     # publica dist/ no branch gh-pages
```

## Estrutura

```
src/
  core/      regras: tabuleiro, resolvedor, técnicas, gerador, partida
  services/  áudio e armazenamento local
  i18n/      traduções (pt.ts define o formato das demais)
  content/   roteiro do tutorial
  ui/        layout, botões, tabuleiro, teclado, textos
  scenes/    menu, níveis, jogo, tutorial, história
tests/       testes da lógica, conteúdo e layout
```
