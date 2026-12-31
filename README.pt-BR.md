<div align="center">

<img src="docs/images/logo.png" width="128" alt="Logo do Shaft Elevator">

# Shaft Elevator

**Um elevador de verdade para o Minecraft Bedrock: monte uma cabine em cada andar, toque no Painel e leve todo mundo junto.**

[![CurseForge](https://img.shields.io/badge/CurseForge-baixar-F16436)](https://www.curseforge.com/minecraft-bedrock/addons/shaft-elevator)
[![Minecraft Bedrock](https://img.shields.io/badge/Minecraft%20Bedrock-26.50%2B-3C8527)](#requisitos)
[![Idiomas](https://img.shields.io/badge/Idiomas-EN%20|%20PT--BR-E0A800)](#guia-dentro-do-jogo)
[![Licença](https://img.shields.io/badge/Licença-Todos%20os%20direitos%20reservados-lightgrey)](LICENSE)

[English](README.md) · **Português**

<img src="docs/images/cover.webp" alt="Capa do Shaft Elevator: uma cabine com o piso amarelo e preto e o Painel na parede" width="100%">

</div>

## Baixar

**[Baixe no CurseForge](https://www.curseforge.com/minecraft-bedrock/addons/shaft-elevator)**, abra o arquivo `.mcaddon` e o Minecraft importa os dois pacotes. Depois ligue o pacote de comportamento e o de recursos nas configurações do mundo.

### Requisitos

- Minecraft Bedrock 26.50 ou mais novo.
- Sem cheats, comandos nem opções experimentais.
- Funciona em mundo de um jogador e em servidor dedicado.

## O que ele faz

- **Qualquer distância, quantos andares quiser.** Cabines na mesma coluna formam um elevador só: uma mina no Y -40, a base no Y 64 e um laboratório no Y 180.
- **Qualquer formato.** O chão da cabine tem de 1 a 64 Pisos do Elevador, com um Painel na parede e 3 blocos de altura livre.
- **Subir, descer ou ir direto.** Setas para o próximo andar e um menu para escolher o andar ou dar nome a ele.
- **Leva todo mundo.** Até 12 de uma vez: jogadores, montarias, bichos, barcos, carrinhos e itens no chão.
- **Seguro.** Confere o destino antes, então ninguém chega dentro de um bloco ou na lava.
- **Redstone.** O Painel dá sinal por 3 segundos na chegada.
- **Leve no servidor.** Nada roda enquanto ninguém usa.

<table>
  <tr>
    <td width="50%"><img src="docs/images/build.webp" alt="Como montar uma cabine"></td>
    <td width="50%"><img src="docs/images/panel.webp" alt="O Painel com as setas e o visor"></td>
  </tr>
  <tr>
    <td align="center"><sub>Monte a cabine</sub></td>
    <td align="center"><sub>O Painel</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/images/floor-menu.webp" alt="O menu de andares"></td>
    <td width="50%"><img src="docs/images/many-floors.webp" alt="Várias cabines na mesma coluna"></td>
  </tr>
  <tr>
    <td align="center"><sub>Escolha o andar ou dê um nome</sub></td>
    <td align="center"><sub>Quantos andares quiser</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/images/everyone.webp" alt="Jogadores e bichos viajando juntos"></td>
    <td width="50%"><img src="docs/images/redstone.webp" alt="O Painel ligando redstone na chegada"></td>
  </tr>
  <tr>
    <td align="center"><sub>Até 12 de uma vez</sub></td>
    <td align="center"><sub>Redstone na chegada</sub></td>
  </tr>
</table>

## Receitas

<img src="docs/images/recipes.webp" alt="Receitas do Painel e do Piso na mesa de trabalho" width="100%">

- **Painel do Elevador** (×2): 6 barras de ferro, 2 redstones e 1 pérola do End.
- **Piso do Elevador** (×6): 2 placas de pressão de pedra, 1 carvão e 3 barras de ferro.

## Guia dentro do jogo

<img src="docs/images/guide.webp" alt="O livro-guia aberto (em inglês), com abas à esquerda e uma página com imagens" width="100%">

Todo jogador ganha um livro-guia na primeira entrada, em português ou inglês, conforme o idioma do jogo. Perdeu? Faça outro: livro + Piso do Elevador, ou `/elev:manual`.

## Desenvolvimento

Precisa de Node 22 ou mais novo. Os scripts que desenham as texturas usam Python 3 com Pillow.

```sh
npm test                  # sem dependências para instalar
bash tools/build.sh       # testa e empacota em dist/
```

O build gera `dist/shaft-elevator-<versão>.mcaddon`, para importar no Minecraft, e `dist/shaft-elevator-server.tgz`, com as duas pastas para um servidor dedicado.

### Refazer texturas e modelos

```sh
python3 tools/make_textures.py   # texturas dos blocos, itens e pacotes
python3 tools/make_sounds.py     # sons; precisa do oggenc (vorbis-tools)
```

### Como é feito

- **Pacote de comportamento** (`packs/elevador_bp`): os dois blocos e a viagem, com a Script API. As regras (formato da cabine, quem vai, chegada segura) são funções simples em `scripts/lib`, cobertas pelos testes.
- **Pacote de recursos** (`packs/elevador_rp`): texturas, sons, textos e o guia.
- A janela do guia (`ui/server_form.json`) é igual nos nossos quatro add-ons, para cada guia abrir certo quando estão juntos. Mude nos quatro ou em nenhum.
- Os textos que o jogador vê ficam nos arquivos `.lang`, nos dois idiomas.

## Licença

© 2026 Adriano Rodrigues. [Todos os direitos reservados](LICENSE): não republique nem reaproveite o código, a arte ou os sons sem permissão por escrito.

Não é um produto oficial do Minecraft. Não é aprovado pela Mojang ou pela Microsoft nem tem ligação com elas.
