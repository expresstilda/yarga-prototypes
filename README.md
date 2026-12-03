# ЯРГА — сайт и прототип

- [Версия с дизайном](https://expresstilda.github.io/yarga-prototypes/)
- [Версия с плейсхолдерами](https://expresstilda.github.io/yarga-prototypes/v2proto/)
- [Заключение по сайту и продвижению](https://expresstilda.github.io/yarga-prototypes/marketing-conclusion/)
- [Карта пути клиента](https://expresstilda.github.io/yarga-prototypes/cjm/)
- [Маркетинговое исследование](https://expresstilda.github.io/yarga-prototypes/market-research/)

Сайт работает на обычном HTTP-сервере. После изменения данных или шаблона каталога запустите `node tools/build-catalog.mjs` и добавьте сгенерированные HTML-файлы в Git. GitHub Pages публикует корень `main`. Страницы предпросмотра помечены `noindex`.

Архив для `yarga.gallery` собирает `python tools/build-release.py ПУТЬ_К_АРХИВУ.zip`. В нём страницы без метки предпросмотра, карта сайта и robots.txt. Служебные материалы и прототип в архив не входят.

Пока `lead-config.js` пуст, формы только проверяют данные в браузере. После проверки серверного обработчика в этом файле задаются его адрес на том же домене и утверждённая версия согласия.
