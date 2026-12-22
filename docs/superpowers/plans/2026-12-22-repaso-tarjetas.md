# Repaso Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Web estática de repetición espaciada en `repaso/` con tres mazos (falacias, placas sin nombre, placas borrosas).

**Architecture:** La lógica (programación, respuestas, almacenamiento, cola) vive en módulos sin DOM probados con `node --test`; la interfaz los usa. Los mazos son archivos JS que se registran solos, así que la web funciona también abierta como `file://`.

**Tech Stack:** HTML, CSS y JS sin dependencias ni compilación; Node 22 para pruebas; Python 3.13 con Pillow 13 para las imágenes.

**Spec:** `docs/superpowers/specs/2026-12-22-repaso-tarjetas-design.md`

## Global Constraints

- Sin dependencias, sin paso de compilación, sin CDN. Scripts clásicos (no módulos ES).
- No modificar `falacias/`, `plates/`, el `index.html` raíz ni `funck/`.
- Interfaz en español; cada mazo conserva su idioma (`lang` en sus textos).
- Usable en móvil (375 px) y escritorio, con teclado y lector de pantalla. Claro y oscuro, con los tokens de color de `falacias/style.css`.
- Texto de mazos e importaciones siempre por `textContent`, nunca `innerHTML`.
- La clave de Gemini se lee de `GEMINI_API_KEY` o de `~/.config/gemini/api_key`; nunca se imprime ni entra en el repositorio.
- Cada módulo de lógica cuelga de `globalThis.Repaso` y además hace `module.exports` si existe `module`.
- Pruebas: `node --test repaso/test/` desde la raíz.

## Review Focus

1. `localStorage` lleno, bloqueado o con JSON corrupto: se avisa, la web sigue y lo corrupto no se sobrescribe (Task 3).
2. Importar un archivo que no es una copia de Repaso: se rechaza y los datos quedan intactos (Task 3).
3. Un mazo actualizado que quita o añade tarjetas: el progreso huérfano se ignora sin errores (Task 4).
4. Varios días sin entrar, o el reloj hacia atrás: salen todos los atrasados y nunca hay tiempo transcurrido negativo (Tasks 1 y 4).
5. Enviar vacío o solo signos, o pulsar Enter dos veces: no se puntúa ni se salta una tarjeta (Tasks 2 y 7).

Dos pestañas abiertas: la UI recarga los datos al recibir el evento `storage` (Task 7).

## File Structure

```
repaso/
  index.html, style.css
  js/fsrs.js      programación y día lógico
  js/answers.js   normalizar, buscar, evaluar
  js/store.js     datos del usuario, exportar, importar
  js/queue.js     cola diaria y sesión
  js/catalog.js   registerDeck y consulta de mazos
  js/card.js      pinta explicación (sesión y ojear)
  js/app.js       pantallas y eventos
  decks/falacias.js, placas-data.js, placas.js
  img/plates/{orig,nl,blur}/*.webp
  tools/convert_images.py, migrate_decks.js, restore_images.py
  test/*.test.js
```

---

### Task 1: Programación FSRS

**Files:** Create `repaso/js/fsrs.js`, `repaso/test/fsrs.test.js`

**Interfaces — Produces** (`Repaso.fsrs`):
- `dayKey(date: Date): 'YYYY-MM-DD'` — fecha local de `date` menos 4 horas.
- `daysBetween(a: DayKey, b: DayKey): number`
- `review(state: CardState|null, ok: boolean, today: DayKey): CardState`
- `CardState = {s, d, due: DayKey, last: DayKey, reps, lapses}`; `review` no muta la entrada.

FSRS-5, solo notas Good (3, acierto) y Again (1, fallo), retención 0,9:

```
w = [0.40255,1.18385,3.173,15.69105,7.1949,0.5345,1.4604,0.0046,1.54575,0.1192,
     1.01925,1.9395,0.11,0.29605,2.2698,0.2315,2.9898,0.51655,0.6621]
D0(g) = w4 - e^(w5·(g-1)) + 1            D siempre en [1,10]
primera vez: S = w[g-1], D = D0(g)
R = (1 + 19/81 · t/S)^-0.5               t = max(0, daysBetween(last, today))
D' = D - w6·(g-3)·(10-D)/9 ;  D = w7·D0(4) + (1-w7)·D'
acierto: S = S·(1 + e^w8 · (11-D) · S^-w9 · (e^(w10·(1-R)) - 1))
fallo:   S = min(S, w11 · D^-w12 · ((S+1)^w13 - 1) · e^(w14·(1-R)))
due = today + max(1, round(S)) días
```
(S y R usan la D anterior a la actualización.)

- [ ] **Step 1: Pruebas que fallan** (tolerancia 1e-4 en `s` y `d`)

```js
// primera
const g = review(null, true, '2026-01-10');   // s 3.173, d 5.28243, due '2026-01-13', reps 1, lapses 0
const a = review(null, false, '2026-01-10');  // s 0.40255, d 7.1949, due '2026-01-11', lapses 1
// segunda, a los 3 días
review(g, true,  '2026-01-13');               // s 10.73893, d 5.27297, due '2026-01-24'
review(g, false, '2026-01-13');               // s 1.05556,  d 6.79693, due '2026-01-14', lapses 1
// reloj atrás: no lanza, s finita y >= g.s
review(g, true, '2026-01-05');
dayKey(new Date(2026, 0, 2, 3, 59)) === '2026-01-01';
dayKey(new Date(2026, 0, 2, 4, 0))  === '2026-01-02';
daysBetween('2026-03-28', '2026-03-30') === 2;  // cambio de hora
```

- [ ] **Step 2:** `node --test repaso/test/` → FAIL (módulo no existe).
- [ ] **Step 3:** Implementar `fsrs.js`. La aritmética de `DayKey` se hace en UTC.
- [ ] **Step 4:** `node --test repaso/test/` → PASS.
- [ ] **Step 5:** Commit `repaso: scheduling`.

### Task 2: Respuestas y catálogo

**Files:** Create `repaso/js/answers.js`, `repaso/js/catalog.js`, `repaso/test/answers.test.js`

**Interfaces — Produces:**
- `Repaso.catalog`: `registerDeck(deck)`, `decks(): Deck[]`, `deck(id)`, `card(key)`; `key = deckId + '/' + cardId`. `registerDeck` lanza si hay ids repetidos, o una tarjeta sin respuestas o sin variantes.
- Formato:
  `Deck = {id, title, lang, description, cards: Card[]}`
  `Card = {id, answers: string[], accepted?: string[], hidden?: string[], confuse?: cardId[], info: {def?, lines?: string[], trivia?: string[], links?: {label,url}[]}, variants: Variant[]}`
  `Variant = {id, q: {text} | {img, alt}, explain: Block[]}`
  `Block = {type:'text', text} | {type:'img', src, alt, caption?, credit?}`
  Rutas de imagen relativas a `repaso/`.
- `Repaso.answers`: `norm(s)`, `search(query, cards: Card[], max=10): {label, group}[]`, `evaluate(input, card, deck, cards): null | {result:'ok'} | {result:'fail'} | {result:'confused', other: Card}`. `group = norm(answers[0])`.

`norm` y el orden de `search` son los de `falacias/app.js:80-85` y `:359-396` (incluido el reparto `limit`), agrupando por `group` para que dos mazos con la misma respuesta den una sola fila por etiqueta. `evaluate`: coincidencia exacta con cualquier etiqueta (`answers`, `accepted`, `hidden`); si no hay, texto a medias solo si `search` da un único `group`; si no, `fail`. `null` cuando `norm(input)` está vacío.

- [ ] **Step 1: Pruebas que fallan.** Con un mazo de prueba (ad hominem, tu quoque en su `confuse`, ningún verdadero escocés) más dos mazos con la respuesta `Texas`:
  - `evaluate('AD HOMÍNEM', adHominem)` → ok; `evaluate('escoces verdad', escoces)` → ok
  - `evaluate('tu quoque', adHominem)` → confused, `other.id === 'tu-quoque'`
  - `evaluate('', card)` y `evaluate(' ¿?! ', card)` → `null`
  - texto a medias que encaja con dos respuestas → fail
  - `search('tex', cards)` → una sola fila `Texas`
  - una etiqueta de `hidden` encuentra la tarjeta y muestra `answers[0]`
  - `registerDeck` con id de tarjeta repetido → lanza
- [ ] **Step 2:** FAIL. **Step 3:** Implementar. **Step 4:** PASS. **Step 5:** Commit `repaso: answers and catalog`.

### Task 3: Datos del usuario

**Files:** Create `repaso/js/store.js`, `repaso/test/store.test.js`

**Interfaces — Produces** (`Repaso.store`):
- `create(storage): Store` (`storage` con `getItem`/`setItem`), clave `repaso-data`.
- `store.data = {version:1, decks: string[], settings:{newPerDay:10}, cards:{[key]: CardState & {seen:{[variantId]: number}}}, day:{key: DayKey|null, introduced: string[], extra: number, pending: string[]}}`
- `store.save(): boolean`, `store.status: 'ok'|'corrupt'|'unwritable'`, `store.export(): string`, `store.import(text): {ok:true}|{ok:false, error:string}`, `store.reload()`, `store.reset()`.

`day.introduced` = tarjetas nuevas estrenadas hoy; `extra` = nuevas pedidas de más; `pending` = falladas que aún no se han acertado. Con `status 'corrupt'`, `save()` no escribe hasta un `import` o `reset` explícito.

- [ ] **Step 1: Pruebas que fallan** (storage falso en memoria):
  - vacío → `newPerDay 10`, `status 'ok'`
  - `export` de uno e `import` en otro → `data` idéntico
  - `import('hola')`, `import('{}')`, `import('{"version":99}')`, `cards` que no es objeto, `newPerDay` negativo → `ok:false` y `data` sin cambios
  - JSON corrupto guardado → `status 'corrupt'`, y tras `save()` el texto guardado es el mismo
  - `setItem` que lanza → `save()` false, `status 'unwritable'`, `data` sigue usable
- [ ] **Step 2:** FAIL. **Step 3:** Implementar. **Step 4:** PASS. **Step 5:** Commit `repaso: user data`.

### Task 4: Cola diaria y sesión

**Files:** Create `repaso/js/queue.js`, `repaso/test/queue.test.js`

**Interfaces — Consumes:** `fsrs.review`, `catalog`, `Store`.
**Produces** (`Repaso.queue`):
- `counts(store, catalog, today): {reviews, news, pending}`
- `next(store, catalog, today, lastGroup, rng): {key, card, deck, variant, isNew, isPending} | null`
- `answer(store, item, ok, today, now): Undo` — guarda; `override(store, undo)` — rehace ese fallo como acierto.
- `addExtra(store, n=10)`

Reglas:
- Al cambiar `today` se reinicia `day` (las `pending` vuelven por su `due`).
- Repasos: `due <= today` de mazos añadidos. Nuevas disponibles: `newPerDay + extra - introduced.length` (mínimo 0).
- Nuevas por turnos entre mazos, en orden aleatorio dentro de cada uno; no entra una cuyo `group` ya esté en `introduced` hoy.
- Repasos y nuevas mezclados. `pending` se intercala tras al menos 3 tarjetas, o antes si no queda otra cosa. Nunca el mismo `group` que `lastGroup` si hay alternativa.
- `variant`: la de `seen` más antiguo; las no vistas primero, en orden del mazo.
- Una tarjeta en `pending`: su respuesta no cambia `s`/`d`; si acierta, sale de `pending`.

- [ ] **Step 1: Pruebas que fallan** (rng fijo):
  - 25 tarjetas en un mazo → `news === 10`; tras `addExtra` → 20
  - dos mazos → las 10 primeras se reparten 5 y 5
  - dos mazos con las mismas respuestas → ningún `group` estrenado dos veces el mismo día
  - fallo → vuelve hoy, `lapses === 1`; fallarla otra vez no cambia `s`; acertarla la saca y `due` sigue siendo mañana
  - `override` tras fallo nuevo → estado igual al de `review(null,true)`, no queda en `pending`
  - 30 días sin entrar → todos los vencidos cuentan
  - progreso de una tarjeta que ya no existe, o de un mazo quitado → no cuenta ni lanza; al volver a añadir el mazo reaparece
  - rotación: con 2 variantes, dos repasos seguidos usan distinta
  - persistencia: un `Store` nuevo sobre el mismo storage conserva `pending`
- [ ] **Step 2:** FAIL. **Step 3:** Implementar. **Step 4:** PASS. **Step 5:** Commit `repaso: daily queue`.

### Task 5: Imágenes en WebP

> Se ejecuta después de la Task 10. La lista de imágenes, sus orígenes y créditos la da `repaso/tools/plates_manifest.json`; donde esta tarea o la 6 dicen «90», vale el número de entradas del manifiesto.

**Files:** Create `repaso/tools/convert_images.py`, `repaso/img/plates/{orig,nl,blur}/*.webp`, `repaso/test/images.test.js`

- [ ] **Step 1: Prueba que falla:** cada una de `orig`, `nl`, `blur` tiene 90 `.webp` con los mismos nombres base, ninguno `puerto-rico*`, y el total pesa menos que los JPG de origen.
- [ ] **Step 2:** FAIL.
- [ ] **Step 3:** `convert_images.py`: Pillow, `quality=82, method=6`, mismo tamaño; de `plates/img`, `plates/img/nl` y `plates/img/blur`; omite `puerto-rico*`; no sobrescribe sin `--force` (para no pisar restauradas).
- [ ] **Step 4:** Ejecutar, PASS. Mirar una hoja de contacto en el scratchpad y anotar los MB resultantes.
- [ ] **Step 5:** Commit `repaso: plate images as WebP`.

### Task 6: Mazos

**Files:** Create `repaso/tools/migrate_decks.js`, `repaso/decks/falacias.js`, `repaso/decks/placas-data.js`, `repaso/decks/placas.js`, `repaso/test/decks.test.js`

**Interfaces — Consumes:** formato de Task 2, rutas de Task 5.
**Produces:** mazos con ids `falacias`, `placas-sin-nombre`, `placas-borrosas`.

El script se ejecuta una vez y vuelca datos literales (sin referencias a `../falacias` ni `../plates`).
- Falacias: `id` el existente; `answers` = nombre, original, alias (sin repetidos); `accepted` = relacionados; `hidden` = variantes; `confuse` = confunde; `info` = def, «Nombre original (idioma): …», trivia, Wikipedia; variante `id` = `'e' + n` dentro de su falacia, `q.text` = `t`, `explain` = `w`.
- Placas: `id` = estado en minúsculas con guiones; `answers` = [estado]; `info` = apodo (solo si existe), `designs`, `frontNote`, trivia; variante `id` = nombre base del archivo; `explain` = etiqueta si la hay y la imagen `orig` con su `credit`. `placas.js` registra los dos mazos desde `placas-data.js`; solo cambia la carpeta de `q.img` (`nl` o `blur`). `alt` de la pregunta: `'License plate'`, sin el estado.

- [ ] **Step 1: Pruebas que fallan:** los tres se registran; falacias tiene 22 tarjetas y tantas variantes como `ENTRADAS` (66); cada mazo de placas 50 tarjetas y 90 variantes, con los mismos ids entre sí; toda ruta `img` existe; todo bloque de imagen `orig` tiene `credit`; ningún `alt` de pregunta contiene el estado; `estereotipo` está en `accepted`, no en `answers`; ningún archivo de `decks/` contiene `'../'`.
- [ ] **Step 2:** FAIL. **Step 3:** Escribir el script y ejecutarlo. **Step 4:** PASS. **Step 5:** Commit `repaso: decks`.

### Task 7: Interfaz — inicio, catálogo y sesión

**Files:** Create `repaso/index.html`, `repaso/style.css`, `repaso/js/card.js`, `repaso/js/app.js`

**Interfaces — Consumes:** Tasks 1-4 y 6.
**Produces:** `Repaso.card.render(container, card, variant)` (explicación completa); pantallas con `body[data-screen]` = `home|catalog|study|browse|data`.

- [ ] **Step 1: Inicio y catálogo.** Repasos y nuevas de hoy, «Empezar», «Mis mazos», añadir y quitar. Sin mazos: invita a ir al catálogo.
- [ ] **Step 2: Sesión.** Combobox accesible como el de `falacias/app.js:413-552`; «Responder» y «No lo sé». Entrada `null` no hace nada. Tras puntuar: veredicto (`¡Correcto!`, `No`, o `Casi` con las dos definiciones), respuesta principal, equivalentes (`answers` menos la primera), explicación, «Siguiente»; tras un fallo, «Me equivoqué al escribir». El envío se bloquea en cuanto se puntúa y «Siguiente» no recibe el mismo Enter. Al terminar: resumen y «Estudiar 10 nuevas más» si quedan.
- [ ] **Step 3:** Avisos visibles para `store.status` `corrupt` y `unwritable`; `window.onstorage` → `store.reload()` y repintar; si una imagen no carga, botón para reintentar y «Saltar» sin puntuar.
- [ ] **Step 4: Verificar en el navegador** a 375 px y escritorio, claro y oscuro: añadir los tres mazos, acertar, fallar, anular, recargar a mitad, doble Enter. Consola sin errores.
- [ ] **Step 5:** Commit `repaso: study flow`.

### Task 8: Ojear y datos

**Files:** Modify `repaso/index.html`, `repaso/js/app.js`, `repaso/style.css`

- [ ] **Step 1: Ojear.** Desde cualquier mazo del catálogo: tarjeta a tarjeta con anterior, siguiente y flechas, selector de tarjeta, variantes, todas las respuestas y explicación. No llama a `queue.answer`.
- [ ] **Step 2: Datos.** Límite diario (entero 0-200), exportar (`repaso-AAAA-MM-DD.json`), importar con confirmación que dice que sustituye todo, borrar datos con confirmación.
- [ ] **Step 3:** Pie con el aviso de créditos, copiado de `plates/index.html:196-200`, más «Some images were restored with generative AI.» cuando Task 9 haya restaurado alguna.
- [ ] **Step 4: Verificar en el navegador:** ojear no cambia `localStorage`; exportar, borrar, importar recupera; importar un archivo cualquiera se rechaza.
- [ ] **Step 5:** `node --test repaso/test/` → PASS. Commit `repaso: browse and backup`.

### Task 9: Restaurar imágenes con Gemini (de pago)

**Files:** Create `repaso/tools/restore_images.py`; Modify `repaso/img/plates/**`, `repaso/decks/placas-data.js`

**Candidatas (15):** arizona, california-3, indiana, iowa, maryland-2, maryland-3, mississippi, montana-2, nebraska, new-jersey-2, oregon, south-carolina-3, texas-3, washington-3, wyoming.
Coste estimado: 30 llamadas × 0,0336 $ ≈ 1,01 $; tope 3 $ con reintentos.

- [ ] **Step 1:** Script basado en `E:\Code\plate-tools\gemini_nameless.py` (mismo modelo, endpoint y lectura de clave): sin `--run` solo lista y estima; `--max-usd` (3 por defecto); `--files`; `--stage restore|nameless`; salida en `--out` fuera del repositorio. Entrada: los JPG de `plates/img`. Prompt de restauración:

```
This is a photo of a US license plate from {state}. Restore the photo quality only: fix uneven or poor lighting, shadows, glare, colour cast, blur, noise and JPEG artefacts. Keep the plate itself identical: every letter, number, sticker, slogan, graphic, bolt hole, colour, proportion and the framing. Do not add, remove, redraw or rewrite anything. Output only the edited image.
```

La etapa `nameless` usa el `PROMPT` de `gemini_nameless.py` sobre la restaurada.
- [ ] **Step 2:** Dry run → 15 archivos, 0,50 $ por etapa.
- [ ] **Step 3:** **Confirmar el gasto con el usuario** si no lo ha hecho al aprobar este plan. Probar 3 (arizona, indiana, wyoming) y revisar antes de seguir.
- [ ] **Step 4:** Ejecutar el resto. Hoja de contacto original/restaurada a tamaño legible; descartar toda la que cambie un carácter, un dibujo o un color. Lo mismo con las `nameless`, comprobando además que el nombre no está.
- [ ] **Step 5:** Solo con las aceptadas: reemplazar `orig` y `nl` (WebP, tamaño original); `blur` = redimensionar la restaurada a 600 px de ancho y `GaussianBlur(21)`; añadir al crédito `| Edited: restored with generative AI (Gemini).`
- [ ] **Step 6:** Enseñar al usuario la hoja de antes/después con las aceptadas y descartadas.
- [ ] **Step 7:** `node --test repaso/test/` → PASS. Commit `repaso: restored plate images`.

### Task 10: Las placas más comunes de cada estado (antes de la Task 5)

Pedido del usuario: cada estado debe tener las placas que más circulan; libertad para sustituir, quitar o añadir imágenes con problemas. Solo afecta a `repaso/`.

**Files:** Create `repaso/tools/plates_manifest.json`, `repaso/tools/sources/*.jpg` (solo imágenes nuevas)

**Produces:** `[{name, state, source: ruta relativa a la raíz del repo, label?, credit, primary: boolean, restore: boolean}]`; exactamente una `primary` por estado (la estándar actual); 50 estados.

- [ ] **Step 1:** Por estado, identificar la placa estándar actual y las estándar anteriores aún muy vistas, con fuente.
- [ ] **Step 2:** Compararlas con `plates/data.js`; anotar lo que falta, sobra o tiene problemas (tapada, especialidad poco común, licencia no permitida, ilegible).
- [ ] **Step 3:** Descargar lo que falte, preferentemente de Wikimedia Commons con licencia libre; crédito con autor, licencia y URL.
- [ ] **Step 4:** Las nuevas necesitan versión sin nombre (Task 9, mismo tope de 3 $) y borrosa (600 px, `GaussianBlur(21)`).
- [ ] **Step 5:** Commit `repaso: plate manifest`.
