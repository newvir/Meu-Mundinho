# Mundinho Terra

Simulador do planeta Terra em um mapa contínuo, do globo até a rua.

Endereços diretos: `#leve` abre a versão leve e `#completa` abre a versão completa.

## Arquivos

- `index.html`: a página
- `mundo.js`: o jogo (as tabelas de climas e regras ficam no começo)
- `nucleo.wasm` e `nucleo.c`: parte pesada em WebAssembly e o código-fonte dela
- `cidade.html`: simulação detalhada de uma cidade
- `data.js`, `estados.bin`, `cidades.bin`, `mapa_*.bin`: dados do mapa

Todos os arquivos precisam ficar na mesma pasta. A página não abre com dois cliques no computador, só por um servidor, como o GitHub Pages.

## Dados

- Países, estados, estradas, rios e manchas urbanas: Natural Earth (domínio público)
- Cidades e população: GeoNames (CC BY 4.0), com os municípios do Brasil de kelvins/municipios-brasileiros
- Climas: mapa de Köppen-Geiger de Beck e outros (CC BY 4.0)
- Relevo e luzes noturnas: NASA

Ruas pequenas, prédios, pessoas, fazendas e ocorrências são gerados pelo jogo e não representam a realidade.
