# Exzoc Mesh Gradient Generator

Плагин Figma, который генерирует современные органические *energy*-градиенты —
те самые мягкие светящиеся пятна за hero-секциями Apple, Linear и Stripe — и
добавляет их на холст **нативными редактируемыми нодами**, а не картинкой.

[![License: MIT](https://img.shields.io/badge/License-MIT-F0047F.svg)](LICENSE)
![Figma plugin](https://img.shields.io/badge/Figma-plugin-1FC8FF.svg)
![Без сети](https://img.shields.io/badge/network-offline-2E7BFF.svg)

![Обложка](promo/cover.png)

### → [Установить из Figma Community](https://www.figma.com/community/plugin/1664227095767982495)

Работает полностью офлайн — в манифесте указан `networkAccess: none`, поэтому
ничего из сгенерированного не покидает ваш компьютер.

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

## Библиотека палитр

28 кураторских палитр в семи группах. Фирменная magenta-серия (`#F0047F`) идёт
первой и остаётся первой — это айдентика, — за ней Warm, Cool, Vivid, Soft,
Refined и Harmony.

Каждая палитра подобрана так, чтобы работать именно **в градиенте**, а это
строже, чем «красиво рядом»: градиент отрисовывает и все промежуточные смеси, и
два цвета с противоположных сторон круга могут отлично смотреться свотчами и
превратиться в грязь на середине. Таких сочетаний здесь намеренно нет.

Есть и бесконечный генератор (**Generate**): он берёт непрерывную дугу
hue-упорядоченного кольца, поэтому результат всегда смешивается чисто.
Предпочтение 2–4 цветам, часто двухцветные композиции.

## Возможности

| | |
|---|---|
| **Randomize** (`R`) | Новая композиция одной кнопкой |
| **Surprise me** (`S`) | Новый стиль, палитра, seed и вид разом |
| **Previous / Next** (`←` / `→`) | История генераций, undo/redo — удачную не потерять |
| **Favorites** (★) | Сохранение композиций с миниатюрами, между сессиями |
| **Look presets** | Soft / Balanced / Punchy / Film — семь слайдеров вида одним кликом |
| **Seed-чип** | Hex-seed в шапке: клик — скопировать, shift-клик — вставить |
| **Keep on randomize** | Composition / Colors / Shapes / Position — рандомайз уважает зафиксированное |

Контролы: **Palette** (строка фирменных + полная библиотека под *All palettes*),
**Colors** (2–4), **Composition** — плитки-схемы Auto / Single / Spectrum / Stack /
Duo / Orbit / Scatter — далее **Blur**, **Intensity**, **Size**, **Cluster**
(0% — разнесены с воздухом, 100% — сжаты к центру в единый energy-объект, размер
фигур не меняется). В **Texture & detail** — **Warp**, **Scale** и **Grain**;
размер экспорта и избранное — в своих раскрывающихся блоках. Двойной клик по
слайдеру сбрасывает его.

Экспорт: **PNG** · **SVG** · **Add to Figma**.

## Скриншоты

| Stack · Aurora | Duo · Electric |
|---|---|
| ![Stack · Aurora](promo/screenshot-1-stack.png) | ![Duo · Electric](promo/screenshot-2-duo.png) |

| Scatter · Signature | Stack · Magenta Neon |
|---|---|
| ![Scatter · Signature](promo/screenshot-3-scatter.png) | ![Stack · Magenta Neon](promo/screenshot-4-stack-neon.png) |

![Duo · Ocean](promo/screenshot-5-duo-ocean.png)

Интерфейс плагина:

![UI плагина](promo/plugin-ui.png)

## Горячие клавиши

| Клавиша | Действие |
|---------|----------|
| `R` | Новая случайная композиция |
| `S` | Surprise me |
| `←` / `→` | Предыдущая / следующая генерация |
| `Enter` | Добавить в Figma |

## Участие в разработке

Issues и pull requests приветствуются. Инструкции по сборке, структура проекта и
дев-стенды — в [CONTRIBUTING.md](CONTRIBUTING.md).

## Лицензия

[MIT](LICENSE) © 2026 Nikita Kornilov
