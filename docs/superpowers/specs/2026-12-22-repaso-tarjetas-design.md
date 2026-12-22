# Repaso: web de repetición espaciada con tarjetas

Diseño, 22 de diciembre de 2026. Las decisiones marcadas como **(propuesta)** las
he tomado yo y puedes cambiarlas; el resto las decidiste tú.

## Intención

Una web para aprender y no olvidar colecciones de tarjetas con repetición
espaciada. La pregunta es texto o imagen, se responde escribiendo, y después de
responder se muestra una explicación (texto, imágenes, curiosidades). Los mazos
vienen incluidos en la web; el usuario añade los que quiera a «Mis mazos».
El formato parte de lo que ya funciona en `falacias/` y `plates/`.

## Objetivos

- Catálogo de mazos estáticos y lista «Mis mazos».
- Una cola diaria con los repasos que tocan más las tarjetas nuevas.
- Respuesta en un campo de texto con autocompletado.
- Modo para ojear cualquier mazo tarjeta a tarjeta.
- Todos los datos del usuario en el almacenamiento local, con exportar e importar.

## Fuera de alcance

- Modos fácil o difícil, opciones múltiples y las preguntas de placa delantera
  **(propuesta)**.
- PWA, funcionamiento sin conexión, sincronización, cuentas o servidor.
- Crear o editar mazos desde la web.
- Cambiar `falacias/` o `plates/`.

Sería un fracaso si se perdiera el progreso al actualizar la web o un mazo, o si
la pregunta mostrara siempre el nombre de la respuesta. Se aceptan las pistas
pequeñas que quedan en algunas placas «sin nombre» (pegatinas con el nombre en
Louisiana, Arkansas y Washington; siglas o webs en otras): no se retocan para
esconderlas.

## Restricciones

- HTML, CSS y JS sin paso de compilación, como las apps actuales, publicado en
  GitHub Pages.
- Interfaz en español; cada mazo conserva su idioma.
- Carpeta nueva `repaso/`. Se entra por su dirección; la raíz (que es `funk`) no
  se toca.
- Usable en móvil y en PC, con teclado y con lector de pantalla, como las
  actuales **(propuesta)**.

## Enfoques considerados

| Enfoque | A favor | En contra |
|---|---|---|
| A. Adaptadores que leen los datos de las apps actuales | Sin duplicados; una corrección vale en las dos webs | Acoplada a su estructura |
| **B. Copiar a un formato propio (elegido)** | Mazos independientes y uniformes | Las correcciones se hacen dos veces |
| C. Generador de mazos a partir de los datos actuales | Formato limpio y una sola fuente | Hay que ejecutarlo tras cada cambio |

Elegiste B, y copiar también las imágenes (unos 18 MB más en el repositorio).
La copia se hace una vez; después `repaso/` no depende de las otras dos.

## Tarjetas y mazos

La **tarjeta es el concepto** (una falacia, un estado), y es lo que se programa.
Cada tarjeta tiene:

- un identificador estable, que nunca depende de la posición en la lista;
- respuestas aceptadas: la primera es la principal, el resto son equivalentes;
- respuestas también aceptadas que no son sinónimos y no se listan, opcionales;
- tarjetas que se confunden con ella, opcionales **(propuesta)**;
- textos de búsqueda ocultos, opcionales;
- información común (definición, curiosidades, enlaces);
- una o varias **variantes**, cada una con su pregunta (texto o imagen) y su
  explicación propia.

En cada repaso sale una variante, rotando por la que hace más tiempo que no se
ve **(propuesta)**.

Los archivos de imagen viven una sola vez en `repaso/` y cualquier mazo o
tarjeta puede apuntar al mismo archivo por su ruta. Añadir un mazo nuevo consiste
en añadir su archivo de datos (y sus imágenes) y registrarlo en el catálogo.

### Mazos de la primera versión

**Falacias** (español): 22 tarjetas; las situaciones son sus variantes y el «por
qué» de cada una, su explicación. Se aceptan el nombre, el nombre original, los
alias y los relacionados, igual que ahora en el modo medio. Los relacionados no se
presentan como sinónimos. Si la respuesta es una falacia que se confunde con la
correcta, cuenta como fallo y además se explica la diferencia **(propuesta)**.

**Placas sin nombre** y **Placas borrosas** (inglés): 50 estados, sin Puerto
Rico **(propuesta)**; cada diseño es una variante. Los dos mazos comparten datos e
imágenes y solo cambia la imagen de la pregunta. La explicación muestra la placa
original, su etiqueta, el apodo (si lo hay) y las curiosidades del estado.

Los créditos de cada imagen se copian con ella y se muestran junto a la placa
original: varias licencias lo exigen. El aviso actual sobre imágenes sin licencia
declarada y sobre imágenes editadas también se conserva. Ojo: algunos créditos
dicen que la fuente y la licencia no constan, y `wyoming-2.jpg` figura como
«all rights reserved»; la copia publica esas imágenes una segunda vez.

Los dos mazos de placas tienen historiales independientes: con ambos añadidos,
cada estado se repasa dos veces.

### Imágenes

Las copias de `repaso/` se guardan en WebP. Las de mala calidad (mala luz,
sombras, dominantes de color, poca nitidez, fallos de compresión) se restauran
con la API de imágenes de Google (Gemini). La restauración no debe cambiar texto,
números, dibujos ni colores propios de la placa: cada resultado se compara con el
original y, si algo cambia, se descarta. De una original restaurada salen de nuevo
su versión sin nombre y su borrosa, y el crédito indica la edición. Es de pago:
antes de gastar se confirma el número de imágenes y el coste.

## Responder

- Un solo campo de texto. El autocompletado busca en las respuestas de todas las
  tarjetas de «Mis mazos», sin repetir las que comparten dos mazos.
- Ignora mayúsculas, acentos y orden de las palabras, como el de falacias.
- Vale cualquiera de las respuestas equivalentes. También un texto a medias si
  solo corresponde a una respuesta **(propuesta)**.
- Botón «No lo sé», que cuenta como fallo.
- Después se muestran acierto o fallo, la respuesta principal, las equivalentes y
  la explicación.

## Programación de repasos

- Algoritmo FSRS con solo dos notas, acierto y fallo, y retención objetivo del
  90 % **(propuesta)**.
- Si fallas, la tarjeta vuelve en la misma sesión hasta que la aciertes. El fallo
  cuenta una sola vez; los aciertos posteriores del mismo día no lo borran.
- «Me equivoqué al escribir» convierte el fallo en acierto.
- Límite global de tarjetas nuevas: 10 al día, ajustable, con un botón para
  estudiar más.
- Repasos y nuevas salen mezclados; las nuevas se toman por turnos entre los
  mazos añadidos, en orden aleatorio **(propuesta)**.
- La misma respuesta no sale dos veces seguidas, y un estado no se estrena en los
  dos mazos de placas el mismo día **(propuesta)**.
- El día cambia a las 4:00, hora local **(propuesta)**.

## Pantallas

- **Inicio:** cuántas tarjetas hay hoy (repasos y nuevas), botón para empezar y
  «Mis mazos».
- **Catálogo:** todos los mazos, con añadir y quitar. Quitar un mazo conserva su
  progreso por si lo vuelves a añadir **(propuesta)**.
- **Sesión:** pregunta, campo de texto, resultado y explicación.
- **Ojear:** cualquier mazo, añadido o no, tarjeta a tarjeta con anterior y
  siguiente, viendo variantes, respuestas y explicación. No afecta a los repasos.
- **Datos:** ajuste del límite diario, exportar e importar.

## Datos del usuario

En `localStorage`: mazos añadidos, ajustes y, por cada `mazo + tarjeta`, su
estado de repaso. Exportar descarga un archivo JSON; importar **sustituye** los
datos actuales tras pedir confirmación **(propuesta)**. El formato lleva un número
de versión para poder migrarlo. Si el navegador no puede guardar, la web lo avisa.

## Cómo sabremos que funciona

Pruebas automáticas de la programación de repasos, la cola diaria, la comparación
de respuestas y exportar e importar; y una pasada manual en el navegador, en
tamaño móvil y de escritorio.

## Lo que queda para quien lo construya

Nombres y organización de archivos, formato exacto de los datos, implementación
de FSRS, herramienta de pruebas y diseño visual, en línea con las dos apps
actuales.
