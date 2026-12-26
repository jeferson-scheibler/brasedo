<p align="center">
  <img src="marca/capa.svg" alt="Brasedo" width="100%">
</p>

<p align="center">
  <strong>Cada livro lido mantém o fogo aceso.</strong><br>
  Um app para criar o hábito da leitura, em que os teus livros constroem uma cidade.
</p>

---

## A ideia

Brasedo é o monte de brasas que fica depois do fogo: sem chama alta, mas vivo. Basta um pouco de lenha para acender de novo.

Com a leitura é parecido. O difícil não é ler muito num dia, é não deixar o fogo apagar. O Brasedo transforma cada leitura em lenha e cada livro terminado em um pedaço de uma cidade que só existe porque tu leste.

O projeto começa com um leitor só, para resolver um problema real: ler com constância durante o ano.

## Como vai funcionar

- **Registro rápido:** anotar a leitura do dia em até 10 segundos.
- **Cidade viva:** cada livro ergue uma construção, e o conjunto mostra a tua personalidade de leitura.
- **Ritmo semanal:** a meta é ler em 4 dias da semana. Falhar um dia não derruba nada.
- **Cartas:** escrever para outros leitores sobre o que se está lendo.
- **Selos:** marcas de conquistas, com espaço para parcerias com editoras e institutos.

## O mundo

A cidade tem quatro bairros, um para cada tipo de livro: **Candeeiro** (romances e contos), **Minuano** (fantasia e ficção científica), **Querência** (história e biografias) e **Oficina** (ciência, ideias e estudo).

| Quem                     | Papel                                                                                |
| ------------------------ | ------------------------------------------------------------------------------------ |
| **Wardens**              | Os leitores. Cada um cuida do próprio fogo.                                          |
| **Aragano**              | Cavalo arisco, difícil de domar. É o hábito da leitura, que se conquista aos poucos. |
| **Pavio**                | O lampiãozinho que acompanha o Warden.                                               |
| **O gato da biblioteca** | Caça Morda pelos cantos da cidade.                                                   |
| **A coruja**             | Leva e traz as cartas.                                                               |
| **Morda**                | A rainha das traças. Rói a cidade de quem abandona os livros.                        |

O que Morda estraga sempre pode ser reconstruído. O jogo incentiva a voltar, nunca pune quem parou.

## Princípios

- Funciona sem internet, e os dados sincronizam depois.
- Coleta só o necessário, e cada pessoa acessa apenas o que é seu.
- Primeiro para adultos. A versão infantil vem por último, com proteção própria para crianças.

## Roteiro

- [x] Nome e marca
- [x] Protótipo web: registro de leitura, cidade com 4 bairros e ritmo semanal
- [ ] 30 dias de uso pessoal, em janeiro de 2027
- [ ] Aplicativo para celular
- [ ] Cartas e selos
- [ ] Versões para jovens e crianças

## Tecnologia

O protótipo web usa React, TypeScript e Vite, funciona sem internet e guarda tudo no próprio aparelho. Para o aplicativo, o plano é Expo, com SQLite no aparelho e Supabase na sincronização.

## Desenvolvimento

Requer Node 22.13 ou mais novo.

```sh
npm install
npm run dev        # abre o app em modo de desenvolvimento
npm run verificar  # roda todas as verificações
```

O `npm install` ativa os ganchos do git: o commit confere dados sensíveis, formato e lint; o push confere tipos e testes. O GitHub repete tudo, procura credenciais no histórico e vulnerabilidades nas dependências. Veja também [SECURITY.md](SECURITY.md).

## Marca

No logotipo, a abertura do B se enche de luz: a própria letra vira o lampião.

| Cor   | Hex       | Uso             |
| ----- | --------- | --------------- |
| Noite | `#09050B` | Fundo           |
| Creme | `#F3DABD` | Letras          |
| Brasa | `#EE5F1C` | Luz e destaques |

Os arquivos estão em [`marca/logo`](marca/logo). Em tamanhos de até 32 px, use o [ícone pequeno](marca/logo/brasedo-icone-pequeno.svg), que tem mais folga entre a letra e a luz.
