// Ranks do perfil. Cada rank começa em um nível e vale até o nível do próximo.
// 1) Crie a pasta "ranks" e ponha nela as imagens (PNG ou WebP, quadradas, com fundo transparente, ex.: 256x256).
// 2) O nome do arquivo precisa ser igual ao de "img", com as mesmas letras maiúsculas e minúsculas.
//    Enquanto a imagem não existir, aparece um círculo com a letra inicial do rank.
// 3) Para mudar em que nível cada rank começa, troque o número de "nivel".
// 4) Para criar um rank novo, copie uma linha, troque os valores e mantenha a lista em ordem de nível.
// 5) "anim" é o vídeo MP4 que toca ao subir para esse rank (e quando você toca em "Ver animação" na aba Ranks).
//    Os vídeos ficam na pasta indicada em RANK_ANIM_PASTA, logo abaixo. Se apagar o "anim" de uma linha, o site
//    procura um vídeo com o mesmo nome da imagem (Ouro.webp -> Ouro.mp4). Para um rank não ter vídeo, escreva anim: false.
//    Sem vídeo (ou se o arquivo não for encontrado), toca uma animação simples com a imagem do rank.
window.RANKS = [
  { nome: 'Bronze',          nivel: 1,   img: 'Bronze.webp', anim: 'Bronze.mp4' },
  { nome: 'Prata',           nivel: 5,   img: 'Prata.webp', anim: 'Prata.mp4' },
  { nome: 'Ouro',            nivel: 10,  img: 'Ouro.webp', anim: 'Ouro.mp4' },
  { nome: 'Platina',         nivel: 20,  img: 'Platina.webp', anim: 'Platina.mp4' },
  { nome: 'Diamante',        nivel: 30,  img: 'Diamante.webp', anim: 'Diamante.mp4' },
  { nome: 'Ametista',        nivel: 40,  img: 'Ametista.webp', anim: 'Ametista.mp4' },
  { nome: 'Rubi',            nivel: 55,  img: 'Rubi.webp', anim: 'Rubi.mp4' },
  { nome: 'Supremo',         nivel: 70,  img: 'Supremo.webp', anim: 'Supremo.mp4' },
  { nome: 'Celeste',         nivel: 85,  img: 'Celeste.webp', anim: 'Celeste.mp4' },
  { nome: 'Divino',          nivel: 95,  img: 'Divino.webp', anim: 'Divino.mp4' },
  { nome: 'Mestre Absoluto', nivel: 100, img: 'Mestre-Absoluto.webp', anim: 'Mestre-Absoluto.mp4' },
  { nome: 'Protagonista',    nivel: 150, img: 'Protagonista.webp', anim: 'Protagonista.mp4' },
];

// ===== NÍVEL MÁXIMO E XP MÁXIMO (é só mudar os números e salvar) =====
//   nivelMax: o nível máximo. Pode ser 200, 500, 1000...
//   xpMax:    quanto XP no total é preciso para chegar ao nível máximo.
//             Os níveis do meio se ajustam sozinhos a esse número.
//   ep / concluido / tarefa: XP por episódio assistido, anime concluído e tarefa feita.
//   expo:     "dureza" da curva. 1 = sobe sempre no mesmo ritmo. Maior = os níveis de cima ficam bem mais difíceis.
// Atenção: mudar nivelMax ou xpMax muda o nível que o seu XP atual alcança (o XP em si não muda).
// Se apagar o xpMax, vale a regra antiga: XP do nível N = base x (N-1) elevado a expo.
window.XP_CFG = { ep: 10, concluido: 100, tarefa: 25, nivelMax: 200, xpMax: 324000, expo: 1.7, base: 40 };

// Pasta dos vídeos de subida de rank (MP4). Dica: 3 a 6 segundos, até 720p e 1 a 3 MB cada.
window.RANK_ANIM_PASTA = 'ranks/animacoes';

// Área de testes de XP em Ajustes. Mude para false quando terminar os testes.
window.XP_TESTE = true;

// Dica: para uma moldura ser liberada por nível, use em molduras/lista.js (dentro de window.DESBLOQUEIO):
//   'arquivo.png': 'nivel-10',