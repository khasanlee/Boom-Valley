// Настройки сборки.
// base: './' — пути к файлам в собранной игре относительные, поэтому она работает
// и в корне сайта, и в подпапке (GitHub Pages открывает её по адресу /Boom-Valley/).

import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
});
