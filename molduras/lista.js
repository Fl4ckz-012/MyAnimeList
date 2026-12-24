// Molduras de avatar, organizadas por categoria.
// 1) Coloque os arquivos PNG (fundo transparente, quadrados, ex.: 512x512) nesta pasta.
// 2) Escreva o nome de cada arquivo dentro da categoria certa, entre aspas e separado por vírgula.
//    O nome precisa ser igual ao do arquivo, com as mesmas letras maiúsculas e minúsculas.
// 3) Para criar uma categoria nova, copie uma linha, troque o nome entre aspas e pronto:
//    ela aparece sozinha como filtro no perfil. O nome da categoria é o que aparece no botão.
window.MOLDURAS = {
  'Animes': [
    'shenlong.png',
    'shenlong1.png',
    'goku.png',
    'zoro.png',
    'nami.png',
    'deku-dark.png',
    'frieren-a.webp',
    'touka-a.webp',
    'mashle.png',
    'issei.png',
    'kokushibo.png',
    'yoriichi.png',
    'mitsuri-a.webp',
    'miku-a.webp',
    'albedo-a.webp',
  ],
  'Jogos': [
    'gta6.png',
    'fnaf.png',
    'spring-a.webp',
    'doutor-destino.webp',
  ],
  'Marcas': [
    'ferrari.png',
    'redbull-a.webp',
    'formula1.png',
    'monster.png',
  ],
  'Heróis': [
    'miranha.png',
    'spiderman.png',
    'ghost-spider.png',
    'venom.png',
    'homem-de-ferro.png',
    'gwen-a.webp',
    'miguel-a.webp',
    'miles-a.webp',
    'deadpool.png',
  ],
  'Originais': [
    // suas molduras feitas por você entram aqui
  ],
};

// Conquistas que desbloqueiam molduras (opcional).
// Formato: 'arquivo.png': 'conquista'. As molduras que não estão aqui ficam livres desde o início.
// Conquistas possíveis (o número é a meta):
//   itens-10, itens-50, itens-150            itens na lista
//   concluidos-5, -25, -50, -100             animes concluídos
//   eps-100, eps-500, eps-1000               episódios assistidos
//   fav-10                                   favoritos
//   notas-10, notas-30                       itens avaliados
//   tarefas-10, tarefas-25, tarefas-100      tarefas concluídas
//   dias-7, dias-30, dias-100                dias de uso
// Para liberar tudo, apague as linhas abaixo (ou marque "Liberar todas as molduras" em Ajustes).
window.DESBLOQUEIO = {
  'yoriichi.png': 'concluidos-25',
  'kokushibo.png': 'concluidos-50',
  'shenlong.png': 'concluidos-100',
  'springtrap.png': 'itens-50',
  'gta6.png': 'eps-500',
  'venom.png': 'fav-10',
  'homem-de-ferro.png': 'tarefas-25',
  'touka.png': 'notas-10',
};
