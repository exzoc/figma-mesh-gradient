# Exzoc Mesh Gradient Generator

Плагин Figma, который генерирует современные органические *energy*-градиенты —
те самые мягкие светящиеся пятна за hero-секциями Apple, Linear и Stripe — и
добавляет их на холст **нативными редактируемыми нодами**, а не картинкой.

[![License: MIT](https://img.shields.io/badge/License-MIT-F0047F.svg)](LICENSE)
![Figma plugin](https://img.shields.io/badge/Figma-plugin-1FC8FF.svg)
![Без сети](https://img.shields.io/badge/network-offline-2E7BFF.svg)

![Обложка](promo/cover.png)

> 🇬🇧 [English README](README.md)

## Принцип генерации

Вместо «размазанных облаков» плагин работает как дизайнер:

1. **Shape** — генерирует простые фигуры: capsule, ellipse, circle, rounded
   rectangle, organic blob, ribbon, bean.
2. **Composition** — раскладывает их по взвешенным архетипам (`single` /
   `spectrum` / `stack` / `duo` / `orbit` / `scatter`): вращение, наложение,
   масштаб, прозрачность. Всё сгруппировано у центра, с запасом воздуха вокруг.
3. **Turbulence** — до размытия каждый контур смещается шумовым полем (FBM
   simplex, аналог Turbulent Displace из After Effects). Идеальная геометрия
   превращается в «живую» органическую форму.
4. **Bloom** — композиция композитится трижды с разным радиусом размытия
   (широкое гало → средний разлёт → светящееся тело). Многослойный bloom читается
   как свет, тогда как одиночный Gaussian — как размазня.

Порядок именно такой: деформация до блюра, а не после.

Один и тот же `RenderSpec` рисует и live-превью (Canvas2D), и итоговый результат,
поэтому превью совпадает с тем, что попадёт в Figma.

## Вывод в Figma — нативные редактируемые ноды

«Add to Figma» создаёт **настоящие ноды**, без растеризации:

```
Frame (прозрачный, без clip)
 ├ Frame «halo»    [Layer Blur ×2.4, opacity 0.26]
 ├ Frame «spread»  [Layer Blur ×1.3, opacity 0.72]
 └ Frame «body»    [Layer Blur ×1.0, opacity 1.00]
      └ Rectangle / Ellipse / Vector с LINEAR-градиентом
```

Каждый слой свечения содержит один и тот же набор фигур с разным радиусом
размытия — это и есть bloom. Фон фрейма прозрачный и не обрезается, поэтому
свечение естественно выходит за границы на любой поверхности.

Результат остаётся полностью редактируемым, а Figma умеет экспортировать его в
SVG (кнопка **SVG**). **PNG** рендерится прямо в UI на прозрачной альфе и
скачивается.

## Палитра

Построена вокруг фирменного розового `#F0047F`. Гармоничные оттенки берутся из
hue-упорядоченного кольца (lime · cyan · electric blue · violet · **pink** ·
coral · orange · peach), поэтому любая непрерывная дуга смешивается чисто.
Предпочтение 2–4 цветам, часто двухцветные композиции.

Кураторские пресеты: Signature, Punch, Neon, Sunset, Electric, Spectrum, Candy,
Aurora — плюс бесконечный генератор (**Generate**).

## Возможности

| | |
|---|---|
| **Randomize** (`R`) | Новая композиция одной кнопкой |
| **Previous / Next** (`←` / `→`) | История генераций, undo/redo — удачную не потерять |
| **Favorites** (★) | Сохранение композиций с миниатюрами, между сессиями |
| **Seed** | Отображение в hex, **Copy** / **Paste** для воспроизводимости |
| **Locks** | Composition / Colors / Shapes / Position — рандомайз уважает залоченное |

Контролы: **Palette**, **Color Count**, **Shape Style** (Auto / Single / Spectrum /
Stack / Duo / Orbit / Scatter), **Blur**, **Intensity**, **Size**, **Cluster**
(0% — разнесены с воздухом, 100% — сжаты к центру в единый energy-объект, размер
фигур не меняется), **Turbulence** + **Turb. scale**, **Grain**.

Экспорт: **PNG** · **SVG** · **Add to Figma**.

## Скриншоты

| Single | Spectrum |
|---|---|
| ![Single](promo/screenshot-1-single.png) | ![Spectrum](promo/screenshot-2-spectrum.png) |

| Duo | Orbit |
|---|---|
| ![Duo](promo/screenshot-3-duo.png) | ![Orbit](promo/screenshot-4-orbit.png) |

Интерфейс плагина:

![UI плагина](promo/plugin-ui.png)

## Установка

```bash
git clone https://github.com/<ваш-аккаунт>/figma-mesh-gradient.git
cd figma-mesh-gradient
npm install
npm run build      # -> dist/code.js, dist/ui.html
```

Далее в Figma: **Plugins → Development → Import plugin from manifest…** и выбрать
`manifest.json`. Запуск: **Plugins → Development → Exzoc Mesh Gradient Generator**.

`dist/` генерируется и не хранится в репозитории, поэтому сборка после клона
обязательна.

## Разработка

```bash
npm run watch        # пересборка при изменениях
npm run screenshots  # перегенерация ассетов в promo/ через Playwright
npx tsc --noEmit     # проверка типов
```

```
manifest.json          — манифест (main: dist/code.js, ui: dist/ui.html)
build.mjs              — esbuild: сборка code.ts + инлайн UI-бандла в ui.html
scripts/screenshots.mjs— headless-рендер промо-ассетов через Playwright
src/
  code.ts              — поток плагина: нативные ноды, Layer Blur, SVG-экспорт
  shared/
    types.ts           — общие типы (GradientState, ShapeDef, RenderSpec, сообщения)
    glow.ts            — таблица слоёв bloom, общая для превью и нативного вывода
  ui/
    main.ts            — оркестратор: состояние, история, favorites, экспорт
    state.ts           — дефолты + детерминированная перегенерация из seed
    shapes.ts          — словарь фигур + взвешенные архетипы (lock-aware)
    spec.ts            — state -> RenderSpec (геометрия, cluster, турбулентность, blur)
    outline.ts         — сэмплеры контуров + ресэмпл + сглаживание в bezier-path
    noise.ts           — сид-зависимый simplex + fbm (турбулентная деформация)
    renderer.ts        — Canvas2D превью (композиция -> bloom -> grain)
    palettes.ts        — фирменная палитра + гармоничный генератор
    history.ts         — undo/redo стек + favorites (localStorage)
    controls.ts        — построение и синхронизация панели
    rng.ts             — детерминированный PRNG (mulberry32)
    index.html         — шаблон UI (плейсхолдер /*__UI_JS__*/)
  gallery/             — дев-стенды: контактная галерея и одиночный рендер
```

Плагин работает полностью офлайн — `networkAccess` в манифесте выставлен в `none`.

## Горячие клавиши

| Клавиша | Действие |
|---------|----------|
| `R` | Новая случайная композиция |
| `←` / `→` | Предыдущая / следующая генерация |
| `Enter` | Добавить в Figma |

## Участие в разработке

Issues и pull requests приветствуются — см. [CONTRIBUTING.md](CONTRIBUTING.md).

## Лицензия

[MIT](LICENSE) © 2026 Nikita Kornilov
