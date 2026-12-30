# Roda Braba

Jogo interativo para live. Cada espectador vira uma bolinha com a própria foto e disputa a arena.

## Abrir

1. Instale o [Node.js](https://nodejs.org) 20 ou mais novo.
2. Dê dois cliques em `iniciar.bat`. No VS Code, abra esta pasta, rode `npm install` uma vez e depois `npm start` no terminal.
3. Use o painel em `http://localhost:3210/painel.html`. O jogo fica em `http://localhost:3210/`.

No painel, clique em **Simular uma live** para ver tudo funcionando sem estar ao vivo.

## Usar na live

1. No OBS, crie uma fonte **Navegador** com o endereço do jogo, 1080 de largura e 1920 de altura. Outra opção é capturar a janela do jogo.
2. Inicie a live.
3. No painel, digite o seu usuário e clique em **Conectar**.

Para capturar a janela, abra o jogo por `abrir-jogo.bat`: essa janela continua animando mesmo coberta por outras. Só não a minimize. Mantenha só uma tela do jogo aberta, porque cada tela roda a própria partida.

## Arquivos

| Arquivo | Função |
|---|---|
| `public/motor.js` | Regras, física e armas |
| `public/jogo.js` | Desenho, sons e efeitos |
| `public/temas.js` | Arenas: cores e desenho do chão |
| `public/config-padrao.js` | Valores iniciais |
| `public/painel.*` | Painel de controle |
| `tiktok.js` | Conexão com a live |
| `servidor.js` | Servidor local e simulador |

## Desenhos dos presentes

Ao conectar a uma live, o jogo pega do TikTok a lista de presentes com os desenhos oficiais e guarda os endereços em `presentes.json`. Depois disso eles aparecem também na simulação. No painel dá para escolher qual presente ilustra cada faixa de preço.

As regras salvas no painel ficam em `config.json`. Para rodar os testes: `npm test`.

## Conexão com o TikTok

Usa a biblioteca não oficial `tiktok-live-connector` (licença AGPL modificada), que depende do serviço Euler Stream e tem limite gratuito de conexões. Ela pode parar quando o TikTok mudar algo. Se atingir o limite, crie uma chave em eulerstream.com e defina a variável de ambiente `EULER_API_KEY`.
Confira a licença antes de vender ou distribuir o jogo.
