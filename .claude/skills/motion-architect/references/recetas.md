# Recetas

Adapta nombres y valores al proyecto. Todas suponen los tokens de `SKILL.md`.

- [Base y movimiento reducido](#base-y-movimiento-reducido)
- [Reveal al hacer scroll](#reveal-al-hacer-scroll)
- [Hero](#hero)
- [Lista filtrable](#lista-filtrable)
- [Tarjeta con hover](#tarjeta-con-hover)
- [Llamada a la acción](#llamada-a-la-acción)
- [Modal](#modal)

## Base y movimiento reducido

Escribe cada movimiento dentro de `no-preference`. Así quien pide menos movimiento recibe la versión quieta sin tener que deshacer nada.

```css
@media (prefers-reduced-motion: no-preference) {
  html { scroll-behavior: smooth; }
}
```

Si el proyecto ya tiene muchas animaciones y no toca reescribirlas, neutraliza las clases concretas en un bloque `reduce`. Evita el `* { animation: none !important }` global: suprime también el feedback útil y puede dejar oculto lo que dependía de una animación para aparecer.

En JS, consulta la preferencia al animar, no una sola vez al cargar:

```js
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
if (!reduced.matches) el.animate(/* … */);
```

## Reveal al hacer scroll

Úsalo en pocos bloques, no en todas las secciones. No lo apliques a lo que ya se ve al cargar.

```css
@media (prefers-reduced-motion: no-preference) {
  .js-motion .reveal {
    opacity: 0;
    transform: translateY(var(--motion-distance));
    transition: opacity var(--motion-slow) var(--ease-out),
                transform var(--motion-slow) var(--ease-out);
  }
  .js-motion .reveal.visible { opacity: 1; transform: none; }
}
```

```js
const items = document.querySelectorAll('.reveal');
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      e.target.classList.add('visible');
      io.unobserve(e.target);
    }
  }, { rootMargin: '0px 0px -10% 0px' });
  items.forEach((el) => io.observe(el));
  // Se activa al final: si algo falla antes, el contenido sigue visible.
  document.documentElement.classList.add('js-motion');
}
```

Evita un `threshold` alto en bloques largos: en un móvil, una sección mucho más alta que la pantalla puede no alcanzarlo nunca. Un bloque pegado al final de la página tampoco debe depender de un margen inferior que el scroll no llegue a superar.

## Hero

El texto está pintado desde el primer momento; se mueve lo que lo acompaña. Solo CSS, para no depender de la carga del script.

```css
@media (prefers-reduced-motion: no-preference) {
  .hero-media { animation: hero-settle var(--motion-hero) var(--ease-out) both; }
  @keyframes hero-settle { from { transform: scale(1.04); } }
}
```

El contenedor necesita `overflow: hidden`.

## Lista filtrable

Anima la entrada de los resultados nuevos. No esperes a que salgan los anteriores.

```js
function animateIn(cards) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  [...cards].forEach((card, i) => card.animate(
    [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }],
    { duration: 240, delay: Math.min(i, 5) * 40, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'backwards' }
  ));
}
```

Si los elementos persisten y cambian de sitio, usa FLIP o View Transitions para que se vea adónde van.

## Tarjeta con hover

Un solo cambio por tarjeta: imagen, elevación o color, no los tres.

```css
.card-img { transition: transform var(--motion-base) var(--ease-out); }
@media (hover: hover) and (prefers-reduced-motion: no-preference) {
  .card:hover .card-img { transform: scale(1.03); }
}
.card:focus-within { outline: 2px solid currentColor; outline-offset: 3px; }
```

## Llamada a la acción

Respuesta inmediata al pulsar y, si hace falta llamar la atención, un gesto que termina.

```css
@media (prefers-reduced-motion: no-preference) {
  .cta { transition: transform var(--motion-fast) var(--ease-out); }
  .cta:active { transform: scale(0.97); }
  .cta-float { animation: nudge 1.2s var(--ease-move) 2s 2; }
  @keyframes nudge { 50% { transform: scale(1.05); } }
}
```

## Modal

Usa `<dialog>` con `showModal()`: resuelve foco, Escape y fondo inerte.

```css
@media (prefers-reduced-motion: no-preference) {
  dialog[open] { animation: dialog-in var(--motion-base) var(--ease-out); }
  dialog[open]::backdrop { animation: fade-in var(--motion-base) linear; }
  @keyframes dialog-in { from { opacity: 0; transform: translateY(12px); } }
  @keyframes fade-in { from { opacity: 0; } }
}
```

El cierre es instantáneo. Para animarlo, reproduce la salida y llama a `close()` al terminar, también cuando se cierra con Escape.
