// Вариант оформления главного экрана. Пока выбираем: обычный вид — «classic»,
// новые варианты открываются ссылкой с ?look=day («Ясный день») или ?look=dusk («Закат»).
// Вид ставится классом на <body> (look-day, look-dusk); стили — styles/looks.css, фон — ui/art/menuScene.js.

export const LOOKS = ['classic', 'day', 'dusk'];

const asked = new URLSearchParams(window.location.search).get('look');
export const LOOK = LOOKS.includes(asked) ? asked : 'classic';

/** Новые варианты — с другой раскладкой главного меню. */
export const isNewLook = LOOK !== 'classic';

document.body.classList.add(`look-${LOOK}`);
