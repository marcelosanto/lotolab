# LotoLab — Gerador Estatístico e Conferidor de Loterias

Aplicação web client-side para análise estatística de loterias (**Lotofácil**, **Mega-Sena** e **Quina**), geração de combinações com filtros combinatórios, conferência de acertos contra concursos importados e armazenamento anti-repetição no `localStorage`.

## Pasta de Planilhas Excel

As planilhas iniciais de cada modalidade estão organizadas na pasta `public/planilhas/`:

- `public/planilhas/lotofacil.xlsx`
- `public/planilhas/megasena.xlsx`
- `public/planilhas/quina.xlsx`

Ao alternar entre **Lotofácil** (tema roxo), **Mega-Sena** (tema verde) e **Quina** (tema azul), toda a interface adapta seu tema visual e carrega automaticamente a planilha correspondente da pasta, podendo também importar qualquer arquivo `.xlsx`, `.xls` ou `.csv` atualizado (como os do portal `asloterias.com.br`).

## Funcionalidades

- **Leitura local de Excel e CSV (SheetJS)**: localiza o cabeçalho `Concurso` e identifica automaticamente a modalidade pela quantidade de bolas e maior dezena sorteada.
- **Motor Estatístico**: frequência total, recorrência nos últimos 30 concursos e atraso atual por dezena.
- **Estratégias e Filtros Combinatórios**: Híbrido Ponderado (`40%` total + `35%` recente + `25%` atraso), Números Quentes, Números Atrasados e Aleatório com Filtros, além de dezenas fixas/excluídas no volante interativo.
- **Jogos Salvos e Conferidor**:
  - Memória local separada por modalidade (`loteria_salvos_lotofacil`, `loteria_salvos_megasena`, `loteria_salvos_quina`) com bloqueio de combinações repetidas.
  - Conferência automática contra o último concurso importado (ou qualquer concurso da planilha), destacando visualmente as dezenas sorteadas, contagem de acertos e faixa de premiação.
  - Exportação e importação de backup em `.json` e listagem em `.txt`.

## Execução Local

```bash
npm install
npm run dev
```

## Publicação no GitHub Pages

Em **Settings → Pages → Build and deployment**, selecione **GitHub Actions** como fonte. Com o workflow na branch `main`, cada push nessa branch valida os tipos, gera `dist/` e publica o site. Também é possível disparar **Publicar no GitHub Pages** manualmente pela aba **Actions**, selecionando a branch `main`.

O endereço padrão é [marcelosanto.github.io/lotolab/](https://marcelosanto.github.io/lotolab/). O Vite gera links relativos para os assets, e as planilhas de `public/planilhas/` acompanham o build.
