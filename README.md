# Mundinho Terra

Simulador do planeta Terra em um mapa contínuo, do globo até a rua.

Endereços diretos: `#leve` abre a versão leve e `#completa` abre a versão completa.

Outros formatos da Terra: `#plana`, `#oca`, `#concava`, `#geo` e `#rosca`. São simulações do que cada teoria diz. A Terra real é um globo.

Outros formatos da Terra: `#plana`, `#oca`, `#concava`, `#geo` e `#rosca`. São simulações do que cada teoria diz. A Terra real é um globo.

Outros formatos da Terra: `#plana`, `#oca`, `#concava`, `#geo` e `#rosca`. São simulações do que cada teoria diz. A Terra real é um globo.

Outros formatos da Terra: `#plana`, `#oca`, `#concava`, `#geo` e `#rosca`. São simulações do que cada teoria diz. A Terra real é um globo.

Outros formatos da Terra: `#plana`, `#oca`, `#concava`, `#geo` e `#rosca`. São simulações do que cada teoria diz. A Terra real é um globo.

Outros formatos da Terra: `#plana`, `#oca`, `#concava`, `#geo` e `#rosca`. São simulações do que cada teoria diz. A Terra real é um globo.

Outros formatos da Terra: `#plana`, `#oca`, `#concava`, `#geo` e `#rosca`. São simulações do que cada teoria diz. A Terra real é um globo.

Outros formatos da Terra: `#plana`, `#oca`, `#concava`, `#geo` e `#rosca`. São simulações do que cada teoria diz. A Terra real é um globo.

Outros formatos da Terra: `#plana`, `#oca`, `#concava`, `#geo` e `#rosca`. São simulações do que cada teoria diz. A Terra real é um globo.

Outros formatos da Terra: `#plana`, `#oca`, `#concava`, `#geo` e `#rosca`. São simulações do que cada teoria diz. A Terra real é um globo.

Outros formatos da Terra: `#plana`, `#oca`, `#concava`, `#geo` e `#rosca`. São simulações do que cada teoria diz. A Terra real é um globo.

Outros formatos da Terra: `#plana`, `#oca`, `#concava`, `#geo` e `#rosca`. São simulações do que cada teoria diz. A Terra real é um globo.

Outros formatos da Terra: `#plana`, `#oca`, `#concava`, `#geo` e `#rosca`. São simulações do que cada teoria diz. A Terra real é um globo.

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

## Texturas

Os arquivos `tx*.webp`, `sp*.webp` e `nuvens.webp` são as texturas e os recortes, em tamanho leve e completo. O `imagens.js` diz onde fica cada figura. O endereço `#semtextura` abre o mapa com o desenho simples, para aparelhos fracos.

## Terra real

O endereço `#real` abre a Terra com a forma verdadeira: achatada, com montanhas e com os calombos do nível do mar. O `geoide.js` traz os dados do modelo EGM96 (NASA e NIMA), tirados do pacote egm96-universal, licença MIT, de Nicolas Vanhoren.

## Brincar

O botão Brincar abre o modo de ser um morador, lugares famosos, festas, governo, epidemia, catástrofes, máquina do tempo, "E se...?", céu visto do chão e maluquices. As contas de meteoro seguem Collins, Melosh e Marcus (2005). São simulações simples, com resultados aproximados.

## Formatos reais e mundos alternativos

O `municipios.bin` guarda os limites dos municípios do Brasil (IBGE, via github.com/tbrugz/geodata-br). O `povos.bin` diz a que estado pertence cada ponto do planeta e serve para os mundos alternativos. Países, estados e manchas urbanas vêm do Natural Earth.

## Código

Os arquivos `.js` estão compactados para abrir mais rápido. Os `base_*` são o relevo, o clima, os países e as luzes da noite.
