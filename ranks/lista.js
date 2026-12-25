// Ranks do perfil. Cada rank começa em um nível e vale até o nível do próximo.
// 1) Crie a pasta "ranks" e ponha nela as imagens PNG (quadradas, com fundo transparente, ex.: 256x256).
// 2) O nome do arquivo precisa ser igual ao de "img", com as mesmas letras maiúsculas e minúsculas.
//    Enquanto a imagem não existir, aparece um círculo com a letra inicial do rank.
// 3) Para mudar em que nível cada rank começa, troque o número de "nivel".
window.RANKS = [
  { nome: 'Bronze',          nivel: 1,   img: 'Bronze.webp' },
  { nome: 'Prata',          nivel: 5,   img: 'Prata.webp' },
  { nome: 'Ouro',              nivel: 10,  img: 'Ouro.webp' },
  { nome: 'Platina',   nivel: 20,  img: 'Platina.webp' },
  { nome: 'Diamante',         nivel: 30,  img: 'Diamante.webp' },
  { nome: 'Ametista',    nivel: 40,  img: 'Ametista.webp' },
  { nome: 'Rubi',            nivel: 55,  img: 'Rubi.webp' },
  { nome: 'Supremo',         nivel: 70,  img: 'Supremo.webp' },
  { nome: 'Celeste',         nivel: 85,  img: 'Celeste.webp' },
  { nome: 'Divino',          nivel: 95,  img: 'Divino.webp' },
  { nome: 'Mestre Absoluto', nivel: 100, img: 'Mestre-Absoluto.webp' },
  { nome: 'Protagonista',    nivel: 150, img: 'Protagonista.webp' },
];

// Quanto XP cada coisa vale e como o nível sobe.
//   ep / concluido / tarefa: XP por episódio assistido, anime concluído e tarefa feita.
//   nivelMax: nível máximo.
//   base e expo: o XP total para o nível N é base x (N-1) elevado a expo. Aumente para subir mais devagar.
window.XP_CFG = { ep: 10, concluido: 100, tarefa: 25, nivelMax: 200, base: 40, expo: 1.7 };

// Área de testes de XP em Ajustes. Mude para false quando terminar os testes.
window.XP_TESTE = true;

// Dica: para uma moldura ser liberada por nível, use em molduras/lista.js (dentro de window.DESBLOQUEIO):
//   'arquivo.png': 'nivel-10',