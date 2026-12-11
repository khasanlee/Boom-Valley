// Список достижений. Условия проверяет achievements/tracker.js по событиям партии (game.events),
// здесь только описание: группа, картинка 8×8 (как у оружия, см. ui/art/weaponIcons.js) и, если нужно, цель.
// Название и описание — в i18n: achievement.<id> и achievement.<id>.text.

export const GROUPS = ['aim', 'map', 'crate', 'win', 'arcade'];

export const ACHIEVEMENTS = [
  // ─── Меткость ───
  {
    id: 'sniper',
    group: 'aim',
    icon: ['..gggg..', '.g..r.g.', 'g...r..g', 'g.rrrr.g', 'g...r..g', 'g...r..g', '.g....g.', '..gggg..'],
  },
  {
    id: 'firstTry',
    group: 'aim',
    icon: ['..rrrr..', '.rwwwwr.', 'rwrrrrwr', 'rwrwwrwr', 'rwrwwrwr', 'rwrrrrwr', '.rwwwwr.', '..rrrr..'],
  },
  {
    id: 'bigHit',
    group: 'aim',
    icon: ['...y....', '.y.oy.y.', '..yooy..', 'yyorroyy', '..yrroy.', '.yoyyoy.', '.y..y.y.', '....y...'],
  },
  {
    id: 'selfHit',
    group: 'aim',
    icon: ['.y....y.', '..y..y..', '........', '..kkkk..', '.krrrrk.', 'kkkkkkkk', '.kgkgkk.', '........'],
  },
  {
    id: 'nuke',
    group: 'aim',
    icon: ['..oooo..', '.oyyyyo.', 'oyyyyyyo', '.oooooo.', '...yy...', '...yo...', '..oyyo..', '.oooooo.'],
  },
  {
    id: 'lastShot',
    group: 'aim',
    icon: ['...gg...', '..gwgg..', '..gwgg..', '..gggg..', '..gggg..', '..oooo..', '..oyyo..', '..oooo..'],
  },
  {
    id: 'allWeapons',
    group: 'aim',
    goal: 'weapons', // прогресс: сколько видов оружия уже было в деле
    icon: ['........', '.g..g..g', 'gwggwggw', 'gggggggg', 'gggggggg', 'oooooooo', 'oyooyooy', 'oooooooo'],
  },

  // ─── Карты ───
  {
    id: 'splash',
    group: 'map',
    icon: ['...c....', '..ccc...', '..cwc..c', '...c..cc', 'c.....cw', 'cc..c...', 'cccccccc', 'cwcccwcc'],
  },
  {
    id: 'chicken',
    group: 'map',
    icon: ['...kk...', '..kwwk..', '.kwwwwk.', '.kwwwwk.', 'kwwwwwgk', 'kwwwwwgk', '.kwwggk.', '..kkkk..'],
  },
  {
    id: 'volcano',
    group: 'map',
    icon: ['.r..r...', '..r.or..', '...oo...', '..kBBk..', '.kBorBk.', '.kBBBBk.', 'kBBBBBBk', 'kkkkkkkk'],
  },
  {
    id: 'icicle',
    group: 'map',
    icon: ['cccccccc', '.cwccwc.', '.cwc.cc.', '..cc.c..', '..c..c..', '..c.....', '........', '........'],
  },
  {
    id: 'quicksand',
    group: 'map',
    icon: ['........', '..oooo..', '.o.bb.o.', 'o.b..b.o', 'o.b.Bb.o', '.o.bb.o.', '..oooo..', 'bbbbbbbb'],
  },
  {
    id: 'mine',
    group: 'map',
    icon: ['...r....', '...k....', '..kkkk..', '.kggggk.', 'kgwggggk', 'kggggggk', '.kkkkkk.', 'bbbbbbbb'],
  },
  {
    id: 'badTeleport',
    group: 'map',
    icon: ['..pppp..', '.p.yy.p.', 'p.y..y.p', 'p...y..p', 'p..y...p', 'p......p', '.p.y..p.', '..pppp..'],
  },
  {
    id: 'tourist',
    group: 'map',
    goal: 'maps', // прогресс: на скольких картах доиграна партия
    icon: ['g.......', 'grrrrr..', 'grrrrrr.', 'grrrrr..', 'g.......', 'g.......', 'g.......', 'gg......'],
  },

  // ─── Ящики ───
  {
    id: 'crate',
    group: 'crate',
    icon: ['kkkkkkkk', 'kbbybbbk', 'kyyyyyyk', 'kbbybbbk', 'kbbybbbk', 'kbbybbbk', 'kbbybbbk', 'kkkkkkkk'],
  },
  {
    id: 'crateAir',
    group: 'crate',
    icon: ['.rwrwrw.', 'rwrwrwrw', '.g....g.', '..g..g..', '..kkkk..', '..kyyk..', '..kbbk..', '..kkkk..'],
  },
  {
    id: 'crate3',
    group: 'crate',
    icon: ['..kkkk..', '..kbyk..', '..kkkk..', 'kkkkkkkk', 'kbykkbyk', 'kbbkkbbk', 'kkkkkkkk', '........'],
  },
  {
    id: 'shield',
    group: 'crate',
    icon: ['.cccccc.', 'cwwccccc', 'cwcccccc', 'cccccccc', '.cccccc.', '.cccccc.', '..cccc..', '...cc...'],
  },

  // ─── Победы ───
  {
    id: 'win',
    group: 'win',
    icon: ['.yyyyyy.', 'yywyyyyy', 'y.yyyy.y', '.yyyyyy.', '..yyyy..', '...yy...', '..oooo..', '.oooooo.'],
  },
  {
    id: 'winHard',
    group: 'win',
    icon: ['........', 'y..yy..y', 'yy.yy.yy', 'yyyyyyyy', 'yyryyryy', 'yyyyyyyy', 'oooooooo', '........'],
  },
  {
    id: 'flawless',
    group: 'win',
    icon: ['.rr..rr.', 'rwrrrrrr', 'rwrrrrrr', 'rrrrrrrr', '.rrrrrr.', '..rrrr..', '...rr...', '........'],
  },
  {
    id: 'clutch',
    group: 'win',
    icon: ['.rr..rr.', 'rrrkrrrr', 'rrr.krrr', 'rrrk.rrr', '.rrrkrr.', '..rkrr..', '...rr...', '........'],
  },
  {
    id: 'stayPut',
    group: 'win',
    icon: ['...gg...', '..g..g..', '...gg...', 'gggggggg', '...gg...', 'g..gg..g', '.g.gg.g.', '..gggg..'],
  },
  {
    id: 'rout',
    group: 'win',
    icon: ['......y.', '.....yy.', '....yyy.', '...yyyy.', '..yyyyy.', '.yyyyyy.', 'yyyyyyy.', 'oooooooo'],
  },

  // ─── Аркада ───
  {
    id: 'chapterHills',
    group: 'arcade',
    icon: ['....g...', '....grr.', '....grrr', '....g...', '...lll..', '..lllll.', '.lllllll', 'llllllll'],
  },
  {
    id: 'chapterCanyon',
    group: 'arcade',
    icon: ['...l....', '.l.l....', '.lll.l..', '...lll..', '...l....', 'o..l...o', 'oo.l..oo', 'oooooooo'],
  },
  {
    id: 'allStars',
    group: 'arcade',
    icon: ['...y....', '...y....', '..yyy...', 'yyyyyyy.', '.yyyyy..', '.yy.yy..', '.y...y..', '........'],
  },
];

export const ACHIEVEMENT_BY_ID = Object.fromEntries(ACHIEVEMENTS.map((a) => [a.id, a]));

/** Пороги условий — в одном месте, чтобы описания и проверки не расходились. */
export const RULE = {
  sniperDistance: 800, // «Снайпер»: прямое попадание с такого расстояния, px
  bigHit: 50, // «Сокрушитель»: столько урона за один ход
  shieldHit: 30, // «Не пробьёшь»: щит принял удар хотя бы такой силы
  clutchHp: 5, // «На волоске»: победить, когда здоровья не больше
  crates: 3, // «Барахольщик»: ящиков за одну партию
  routMargin: 100, // «Разгром»: «На очки» обойти соперника на столько
};
