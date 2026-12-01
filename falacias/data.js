// Datos del quiz de falacias (solo español).
//
// FALACIAS: id, nombre (se muestra), alias (extra para el autocompletado),
//   def (definición corta) y trivia (datos curiosos; se muestra uno al azar).
// ENTRADAS: f = id de la falacia, t = situación (\n separa turnos de diálogo),
//   w = por qué ese ejemplo es esa falacia.
(function () {
  const F = [
    {
      id: 'ad-hominem', nombre: 'Ataque personal (ad hominem)', alias: ['ad hominem', 'ataque a la persona'],
      def: 'Se descarta un argumento atacando a quien lo dice en lugar de responder a lo que dice.',
      trivia: [
        'Ad hominem significa «contra la persona». John Locke ya lo listaba en 1689, junto a ad verecundiam y ad ignorantiam, en su «Ensayo sobre el entendimiento humano».',
        'No todo ataque a la persona es falaz: cuestionar la credibilidad de un testigo en un juicio es legítimo cuando afecta a lo que afirma. La falacia aparece cuando el ataque es irrelevante para el argumento.'
      ]
    },
    {
      id: 'hombre-de-paja', nombre: 'Hombre de paja', alias: ['espantapajaros', 'straw man', 'muneco de paja'],
      def: 'Se distorsiona o exagera la postura del rival para refutar una versión fácil de atacar, y no la que realmente defendió.',
      trivia: [
        'La imagen es la de un muñeco de paja de entrenamiento: es mucho más fácil de derribar que un adversario de verdad.',
        'Es una de las falacias más frecuentes en debates políticos y en redes sociales, porque exige menos esfuerzo que entender el argumento original.'
      ]
    },
    {
      id: 'pendiente-resbaladiza', nombre: 'Pendiente resbaladiza', alias: ['efecto domino', 'bola de nieve', 'slippery slope'],
      def: 'Se afirma que un primer paso inofensivo desencadenará inevitablemente una cadena de consecuencias desastrosas, sin demostrar cada eslabón.',
      trivia: [
        'En 1954 el presidente Eisenhower popularizó la «teoría del dominó» sobre Indochina: si un país caía en el comunismo, caerían los vecinos uno tras otro.',
        'No siempre es falaz: si cada eslabón de la cadena está respaldado por evidencia, es un argumento causal legítimo. La falacia es dar la cadena por sentada.'
      ]
    },
    {
      id: 'falso-dilema', nombre: 'Falso dilema', alias: ['falsa dicotomia', 'blanco o negro', 'false dilemma'],
      def: 'Se presentan solo dos opciones como si fueran las únicas, cuando existen más alternativas.',
      trivia: [
        'En septiembre de 2001, George W. Bush dijo: «O estáis con nosotros o estáis con los terroristas». Es un ejemplo clásico de falso dilema.',
        'También se llama falsa dicotomía o pensamiento «blanco o negro». Es muy común en publicidad y en discursos políticos porque simplifica la decisión.'
      ]
    },
    {
      id: 'autoridad', nombre: 'Apelación a la autoridad (ad verecundiam)', alias: ['ad verecundiam', 'argumento de autoridad', 'falsa autoridad'],
      def: 'Se da algo por cierto porque lo dice una supuesta autoridad, que además puede no ser experta en ese campo.',
      trivia: [
        '«Ipse dixit» («él mismo lo dijo») era, según Cicerón, la respuesta de los discípulos de Pitágoras para zanjar cualquier discusión.',
        'Citar a un experto no es falaz por sí mismo: lo es cuando la persona no es experta en ese tema, cuando los expertos discrepan o cuando se usa su fama en lugar de pruebas.'
      ]
    },
    {
      id: 'popularidad', nombre: 'Apelación a la popularidad (ad populum)', alias: ['ad populum', 'argumento ad populum', 'efecto bandwagon', 'falacia del carro ganador'],
      def: 'Se afirma que algo es verdadero o bueno porque mucha gente lo cree o lo hace.',
      trivia: [
        'El dicho «cincuenta millones de franceses no pueden estar equivocados» resume la falacia. La mayoría ha creído cosas falsas durante siglos, como que el Sol giraba alrededor de la Tierra.',
        'En inglés se llama «bandwagon», el carro de la banda de música que encabezaba los desfiles y al que la gente se subía por moda.'
      ]
    },
    {
      id: 'naturaleza', nombre: 'Apelación a la naturaleza', alias: ['falacia naturalista', 'es natural', 'appeal to nature'],
      def: 'Se asume que lo natural es bueno o sano, y que lo artificial es malo o peligroso.',
      trivia: [
        'La cicuta, el arsénico y el veneno de serpiente son 100 % naturales. Y la viruela, una enfermedad «natural», fue erradicada por una vacuna artificial.',
        'No confundir con la «falacia naturalista» de G. E. Moore (1903), que trata de derivar lo que «debe ser» a partir de lo que «es». Son parientes, pero no la misma.'
      ]
    },
    {
      id: 'tradicion', nombre: 'Apelación a la tradición', alias: ['ad antiquitatem', 'siempre se ha hecho asi', 'appeal to tradition'],
      def: 'Se defiende algo porque «siempre se ha hecho así», como si su antigüedad lo hiciera correcto.',
      trivia: [
        'A la informática Grace Hopper se le atribuye la frase: «La frase más peligrosa del idioma es "siempre lo hemos hecho así"».',
        'Durante siglos fueron «tradición» cosas como la esclavitud o la exclusión de las mujeres del voto. Que algo sea antiguo no dice nada sobre si es bueno.'
      ]
    },
    {
      id: 'ignorancia', nombre: 'Apelación a la ignorancia (ad ignorantiam)', alias: ['ad ignorantiam', 'argumento desde la ignorancia', 'inversion de la carga de la prueba'],
      def: 'Se afirma que algo es verdadero porque no se ha demostrado que sea falso (o al revés), invirtiendo la carga de la prueba.',
      trivia: [
        'Bertrand Russell lo ilustró en 1952 con su «tetera»: no puedes refutar que hay una tetera orbitando entre la Tierra y Marte, pero eso no obliga a nadie a creerlo. Quien afirma debe probar.',
        '«La ausencia de evidencia no es evidencia de ausencia» es una frase popularizada por Carl Sagan. Ojo: en ciencia, buscar a fondo y no encontrar nada sí puede ser evidencia.'
      ]
    },
    {
      id: 'emocion', nombre: 'Apelación a la emoción', alias: ['ad misericordiam', 'ad metum', 'apelacion a la piedad', 'apelacion al miedo', 'appeal to emotion'],
      def: 'Se intenta convencer despertando lástima, miedo, ira u orgullo en vez de aportar razones relevantes.',
      trivia: [
        'Aristóteles ya describía en su «Retórica» el «pathos» (la emoción) como una de las tres vías de persuasión, junto al «logos» (la razón) y el «ethos» (el carácter).',
        'Las emociones no son siempre falaces: lo son cuando sustituyen a las razones. Un anuncio de una ONG puede emocionar y a la vez informar bien.'
      ]
    },
    {
      id: 'circular', nombre: 'Petición de principio (razonamiento circular)', alias: ['petitio principii', 'circulo vicioso', 'argumento circular', 'begging the question'],
      def: 'La conclusión ya está contenida en las premisas: se da por probado justo lo que se quería probar.',
      trivia: [
        'Aristóteles la analiza en los «Analíticos primeros». En latín, «petitio principii» significa «petición del principio».',
        'Curiosamente, un argumento circular es lógicamente válido: si las premisas son verdaderas, la conclusión también. Su defecto es que no aporta nada nuevo ni convence a quien dudaba.'
      ]
    },
    {
      id: 'falsa-causa', nombre: 'Falsa causa (post hoc)', alias: ['post hoc', 'post hoc ergo propter hoc', 'cum hoc', 'correlacion no implica causalidad', 'falsa causalidad'],
      def: 'Se concluye que A causó B solo porque B ocurrió después de A, o porque ambos coinciden.',
      trivia: [
        'Su nombre completo es «post hoc ergo propter hoc»: «después de esto, luego a causa de esto».',
        'En 2005 Bobby Henderson, de la Iglesia del Monstruo del Espagueti Volador, mostró que a menos piratas hay más calentamiento global. Es una correlación real y obviamente absurda como causa.',
        'La web «Spurious Correlations» de Tyler Vigen muestra, por ejemplo, que las películas de Nicolas Cage y los ahogados en piscinas suben y bajan juntas.'
      ]
    },
    {
      id: 'generalizacion', nombre: 'Generalización apresurada', alias: ['generalizacion precipitada', 'muestra sesgada', 'hasty generalization', 'estereotipo'],
      def: 'Se saca una conclusión general a partir de una muestra demasiado pequeña o poco representativa.',
      trivia: [
        'Aristóteles ya lo decía en la «Ética a Nicómaco»: una golondrina no hace la primavera.',
        'Es la base de muchos estereotipos: una experiencia personal o un caso llamativo se convierte en regla para todo un grupo.'
      ]
    },
    {
      id: 'tu-quoque', nombre: 'Tu quoque («tú más»)', alias: ['tu quoque', 'tu tambien', 'tu mas', 'apelacion a la hipocresia'],
      def: 'Se rebate una crítica señalando que quien la hace también incurre en lo criticado, sin responder al fondo.',
      trivia: [
        '«Tu quoque» es latín para «tú también». No hay que confundirlo con el famoso «Et tu, Brute?» de Shakespeare, que es una exclamación de traición y no una falacia.',
        'Es un tipo de ad hominem. Que alguien sea hipócrita puede ser un reproche válido, pero no hace falso lo que dice.'
      ]
    },
    {
      id: 'jugador', nombre: 'Falacia del jugador', alias: ['falacia del apostador', 'falacia de monte carlo', "gambler's fallacy", 'falacia de la ley de los promedios'],
      def: 'Se cree que, tras una racha, el resultado contrario es «más probable» en eventos independientes.',
      trivia: [
        'También se llama falacia de Monte Carlo: el 18 de agosto de 1913, en el casino de Monte Carlo, la ruleta cayó en negro 26 veces seguidas y mucha gente perdió fortunas apostando al rojo.',
        'Una moneda o una ruleta no tienen memoria. Cada tirada es independiente, sin importar lo ocurrido antes.'
      ]
    },
    {
      id: 'francotirador', nombre: 'Falacia del francotirador de Texas', alias: ['francotirador', 'texas sharpshooter', 'cherry picking', 'sesgo de seleccion'],
      def: 'Se eligen a posteriori solo los datos que encajan con una conclusión, ignorando el resto, y se presenta como si fuera una predicción.',
      trivia: [
        'La metáfora: un tirador dispara a la pared de un granero y luego pinta la diana alrededor de donde se agrupan los agujeros.',
        'Está muy relacionada con el «cherry picking» (recoger solo las cerezas maduras) y es un riesgo en investigación cuando se buscan patrones sin hipótesis previa.'
      ]
    },
    {
      id: 'arenque-rojo', nombre: 'Arenque rojo', alias: ['pista falsa', 'red herring', 'cortina de humo', 'falacia de irrelevancia', 'desviar la atencion'],
      def: 'Se introduce un asunto irrelevante para desviar la atención del tema que se estaba discutiendo.',
      trivia: [
        'Se cuenta que un arenque ahumado, de olor muy fuerte, servía para despistar a los sabuesos. Muchos historiadores creen que es un mito y que el término se popularizó como metáfora a comienzos del siglo XIX con el periodista William Cobbett.',
        'En las novelas de detectives, «arenque rojo» es la pista falsa que lleva al lector hacia un sospechoso equivocado.'
      ]
    },
    {
      id: 'verdadero-escoces', nombre: 'Ningún verdadero escocés', alias: ['no true scotsman', 'cambio ad hoc de definicion', 'verdadero escoces'],
      def: 'Ante un contraejemplo, se redefine el grupo para excluirlo («entonces no era un verdadero X»), de modo que la afirmación nunca pueda refutarse.',
      trivia: [
        'El filósofo Antony Flew le puso nombre en 1975 con un ejemplo: «Ningún escocés pone azúcar en las gachas». «Pues mi tío Angus sí». «Entonces no es un verdadero escocés».',
        'El problema es que la afirmación se vuelve infalsable: ningún ejemplo en contra podrá contar nunca.'
      ]
    },
    {
      id: 'genetica', nombre: 'Falacia genética', alias: ['falacia del origen', 'genetic fallacy', 'falacia de origen'],
      def: 'Se juzga una idea o una cosa como buena o mala por su origen, y no por sus méritos actuales.',
      trivia: [
        'El origen de una idea no determina su validez. Kekulé contó que concibió la estructura anular del benceno tras soñar con una serpiente que se mordía la cola, y la estructura es correcta.',
        'Funciona en los dos sentidos: rechazar algo por venir de una fuente «mala» o aceptarlo por venir de una «buena» son la misma falacia.'
      ]
    },
    {
      id: 'costo-hundido', nombre: 'Falacia del costo hundido', alias: ['coste hundido', 'costes hundidos', 'sunk cost', 'falacia del concorde', 'costo irrecuperable'],
      def: 'Se sigue invirtiendo en algo por lo ya gastado (tiempo, dinero, esfuerzo) y no por lo que conviene de ahora en adelante.',
      trivia: [
        'También se llama «falacia del Concorde»: Reino Unido y Francia siguieron financiando el avión supersónico aun sabiendo que no sería rentable, para no «perder» lo ya invertido.',
        'Los zoólogos Dawkins y Carlisle usaron ese nombre en 1976 y desde entonces se estudia en economía conductual. Lo ya gastado no se recupera decidas lo que decidas.'
      ]
    },
    {
      id: 'pregunta-compleja', nombre: 'Pregunta compleja', alias: ['pregunta capciosa', 'pregunta cargada', 'complex question', 'loaded question'],
      def: 'Se formula una pregunta que presupone algo no demostrado, de modo que cualquier respuesta directa implica aceptarlo.',
      trivia: [
        'El ejemplo clásico: «¿Has dejado de pegar a tu pareja?». Responder sí o no te incrimina en ambos casos.',
        'En muchos tribunales las preguntas capciosas están prohibidas al interrogar a los testigos, precisamente por esta trampa.'
      ]
    },
    {
      id: 'termino-medio', nombre: 'Falacia del término medio', alias: ['argumento de la mesura', 'falacia de la moderacion', 'apelacion al compromiso', 'middle ground', 'punto medio'],
      def: 'Se asume que la verdad debe estar en el punto medio entre dos posturas enfrentadas.',
      trivia: [
        'Si una persona dice que 2 + 2 = 4 y otra que 2 + 2 = 10, la respuesta correcta no es 7. Una postura puede estar simplemente equivocada.',
        'En el periodismo, buscar siempre «las dos campanas» puede crear falsos equilibrios cuando una de las posturas tiene muchísima más evidencia.'
      ]
    }
  ];

  const E = [
    // ---- Ataque personal
    { f: 'ad-hominem', t: '—Creo que deberíamos reducir el consumo de azúcar en la cafetería de la empresa.\n—Eso lo dice alguien que se toma tres donuts cada mañana. No tienes autoridad para opinar.', w: 'Se rechaza la propuesta por los hábitos de quien la hace, no por sus méritos.' },
    { f: 'ad-hominem', t: 'La concejala presenta datos sobre el aumento de la contaminación en el centro. Su rival responde: «¿Vamos a creer a una persona que ni siquiera terminó la carrera?».', w: 'Se ataca la formación de la concejala en lugar de revisar los datos.' },
    { f: 'ad-hominem', t: '—Según este estudio, el nuevo método de enseñanza mejora los resultados.\n—Ese investigador es un antipático y un pesado. Seguro que el estudio no vale nada.', w: 'La simpatía del investigador no tiene relación con la calidad del estudio.' },

    // ---- Hombre de paja
    { f: 'hombre-de-paja', t: '—Creo que deberíamos destinar algo más de presupuesto a transporte público.\n—O sea, que quieres prohibir los coches y obligar a todo el mundo a ir en autobús. Qué disparate.', w: 'Se exagera «más presupuesto para transporte público» hasta «prohibir los coches» y se ataca eso.' },
    { f: 'hombre-de-paja', t: 'Lucía: «Me parece que los niños deberían tener menos deberes».\nÁlvaro: «Claro, tú lo que quieres es que los niños no aprendan nada y vivan pegados a una pantalla».', w: 'Álvaro deforma la postura de Lucía para refutarla con facilidad.' },
    { f: 'hombre-de-paja', t: '—Yo creo que habría que regular un poco más las apuestas online.\n—Ah, o sea, que quieres controlar lo que cada uno hace con su dinero. Eso es el totalitarismo.', w: 'Se convierte una regulación concreta en «totalitarismo» y se rebate esa versión extrema.' },

    // ---- Pendiente resbaladiza
    { f: 'pendiente-resbaladiza', t: '—Si dejamos que los alumnos entreguen el trabajo un día tarde, mañana lo entregarán una semana tarde, luego no lo entregarán y al final nadie querrá estudiar. Es el fin de la educación.', w: 'Se encadenan consecuencias cada vez más extremas sin justificar ninguna.' },
    { f: 'pendiente-resbaladiza', t: '«Si permitimos que se pueda ir en pantalón corto a la oficina en verano, luego será en chancletas, luego en pijama y acabaremos sin empresa».', w: 'Un primer paso pequeño se presenta como el inicio inevitable de un desastre.' },
    { f: 'pendiente-resbaladiza', t: '—Si hoy dejas que el niño se quede despierto media hora más, mañana querrá una hora, luego no se irá a dormir nunca y suspenderá todo el curso.', w: 'Se da por seguro un encadenamiento de sucesos sin evidencia.' },

    // ---- Falso dilema
    { f: 'falso-dilema', t: '—Si no apoyas este proyecto de ley, es que estás a favor de la delincuencia.', w: 'Se plantean solo dos posturas, ignorando que se pueda oponerse a esa ley y rechazar la delincuencia.' },
    { f: 'falso-dilema', t: 'Anuncio: «O te compras nuestro seguro, o dejas a tu familia desprotegida para siempre».', w: 'Se omiten otras opciones, como otros seguros, ahorros u otras formas de protección.' },
    { f: 'falso-dilema', t: '—O estás conmigo en este plan o estás en mi contra. No hay término medio.', w: 'La frase reduce las posturas posibles a dos y excluye que alguien dude o proponga otra cosa.' },

    // ---- Apelación a la autoridad
    { f: 'autoridad', t: '—Esta dieta funciona seguro. Lo dice un famoso actor de cine que la sigue desde hace años.', w: 'Un actor no es una autoridad en nutrición.' },
    { f: 'autoridad', t: '—¿Cómo sabes que esa criptomoneda es una buena inversión?\n—Porque lo tuiteó un cantante muy conocido con millones de seguidores.', w: 'Se apoya la afirmación en la fama de alguien sin experiencia financiera.' },
    { f: 'autoridad', t: '—No puedes dudar de esa teoría: lo dijo un premio Nobel de Física. Y es de medicina.', w: 'Es experto en un campo, pero se usa su prestigio en otro que no domina.' },

    // ---- Popularidad
    { f: 'popularidad', t: '—Todo el mundo se compra este móvil, así que tiene que ser el mejor.', w: 'Que lo compre mucha gente no prueba que sea de mayor calidad.' },
    { f: 'popularidad', t: 'Anuncio: «La bebida más vendida del país. Millones de personas no pueden estar equivocadas».', w: 'Se usa la cantidad de consumidores como prueba de calidad.' },
    { f: 'popularidad', t: '—¿Por qué crees que esa dieta milagro es sana?\n—Porque medio mundo la está haciendo, ¿cómo va a estar mal?', w: 'La popularidad de la dieta no es evidencia de que sea saludable.' },

    // ---- Naturaleza
    { f: 'naturaleza', t: 'Etiqueta de un producto: «100 % natural, sin química. Por eso es seguro y mejor para tu salud».', w: 'Se da por hecho que «natural» equivale a «seguro y sano».' },
    { f: 'naturaleza', t: '—No pienso vacunar a mi hijo. Prefiero que sus defensas se fortalezcan de forma natural, no con productos artificiales.', w: 'Se prefiere lo natural solo por serlo, sin atender a los riesgos de la enfermedad.' },
    { f: 'naturaleza', t: '—Este remedio es de hierbas del bosque, así que no puede hacerte daño.', w: 'Muchas plantas son tóxicas. Que algo sea natural no garantiza que sea inocuo.' },

    // ---- Tradición
    { f: 'tradicion', t: '—¿Por qué seguimos archivando todo en papel?\n—Porque aquí siempre se ha hecho así y siempre ha funcionado.', w: 'La única razón que se da es que es costumbre.' },
    { f: 'tradicion', t: '—Esta receta se hace así desde hace 200 años. Cambiar el método sería un error.', w: 'La antigüedad del método no demuestra que sea el mejor.' },
    { f: 'tradicion', t: '—En esta familia siempre han mandado los hombres. ¿Por qué iba a cambiar ahora?', w: 'Se justifica una norma solo por su antigüedad, sin examinar si es justa.' },

    // ---- Ignorancia
    { f: 'ignorancia', t: '—Nadie ha podido demostrar que los fantasmas no existan. Por tanto, existen.', w: 'No poder refutar algo no lo hace verdadero. La carga de la prueba es de quien afirma.' },
    { f: 'ignorancia', t: '—No hay ningún estudio que demuestre que este suplemento sea inseguro, así que es completamente seguro.', w: 'La falta de pruebas en contra se usa como prueba a favor.' },
    { f: 'ignorancia', t: '—Demuéstrame que la empresa no está espiando nuestros correos. ¿Ves? No puedes. Entonces nos espían.', w: 'Se invierte la carga de la prueba: se exige demostrar una negativa.' },

    // ---- Emoción
    { f: 'emocion', t: '—Profesor, sé que he suspendido el examen, pero si repito curso mis padres se pondrán muy tristes. Tiene que aprobarme.', w: 'Se apela a la pena de los padres en lugar de a que el examen merezca aprobado.' },
    { f: 'emocion', t: 'Anuncio: «¿De verdad quieres que tus hijos crezcan sin protección? Contrata ahora nuestra alarma antes de que sea demasiado tarde».', w: 'Se juega con el miedo a un peligro, sin pruebas de que lo necesites ni de que funcione.' },
    { f: 'emocion', t: '—No puede declararme culpable, señoría. Mire cómo llora mi hija. ¿Va a destrozar a esta familia?', w: 'Se pide la absolución apelando a la compasión y no a los hechos del caso.' },

    // ---- Circular
    { f: 'circular', t: '—¿Por qué crees que el libro es verdad?\n—Porque lo dice el propio libro.\n—¿Y por qué fiarse de lo que dice el libro?\n—Porque es un libro verdadero.', w: 'La verdad del libro se prueba con lo que dice el libro, que es lo que se quería probar.' },
    { f: 'circular', t: '—Mi jefe es el mejor porque siempre tiene razón.\n—¿Y cómo sabes que siempre tiene razón?\n—Porque es el mejor jefe.', w: 'Cada afirmación se apoya en la otra, sin aportar nada independiente.' },
    { f: 'circular', t: '—Esa marca es mejor porque es de mayor calidad que las demás.', w: '«Mejor» y «de mayor calidad» significan lo mismo: la premisa repite la conclusión.' },

    // ---- Falsa causa
    { f: 'falsa-causa', t: '—Siempre que me pongo estos calcetines, mi equipo gana. Así que mis calcetines hacen ganar al equipo.', w: 'Se toma una coincidencia temporal como relación causal.' },
    { f: 'falsa-causa', t: '—Ayer lavé el coche y esta mañana ha llovido. Si no lo hubiera lavado, no habría llovido.', w: 'Que la lluvia llegara después de lavar el coche no significa que lo causara.' },
    { f: 'falsa-causa', t: '—Desde que han abierto la nueva heladería, han aumentado los robos en el barrio. Hay que cerrarla.', w: 'Dos hechos coinciden en el tiempo (quizá por el verano o por la población), pero no hay causa demostrada.' },

    // ---- Generalización
    { f: 'generalizacion', t: '—Mi vecino fue a Madrid y le robaron la cartera. Madrid es una ciudad llena de ladrones.', w: 'Un caso puntual se convierte en regla para toda una ciudad.' },
    { f: 'generalizacion', t: '—He conocido a dos informáticos antipáticos. Los informáticos son todos unos borde.', w: 'Dos casos son una muestra demasiado pequeña para generalizar a un colectivo.' },
    { f: 'generalizacion', t: '—Probé un restaurante japonés una vez y me sentó mal. Toda la comida japonesa es peligrosa.', w: 'Una única experiencia se extiende a toda una cocina.' },

    // ---- Tu quoque
    { f: 'tu-quoque', t: '—Deberías dejar de fumar, es malo para la salud.\n—¿Tú me lo dices, que fumaste diez años? No me vengas con sermones.', w: 'Se responde al consejo señalando que quien lo da también fumó, sin discutir si es cierto.' },
    { f: 'tu-quoque', t: '—El partido A critica el gasto en publicidad del gobierno.\n—Pero cuando ustedes gobernaban gastaron aún más. Así que su crítica no vale.', w: 'Se evade la crítica señalando que el otro también lo hizo.' },
    { f: 'tu-quoque', t: '—Papá, no deberías gritar tanto.\n—¿Tú me vas a decir a mí? Si tú gritas más que nadie en esta casa.', w: 'La respuesta ignora el argumento y devuelve la crítica a quien la hizo.' },

    // ---- Jugador
    { f: 'jugador', t: '—Ha salido cara cinco veces seguidas. Ahora apuesta todo a cruz: tiene que tocar ya.', w: 'Cada lanzamiento es independiente. La moneda no «compensa».' },
    { f: 'jugador', t: '—Hace meses que no me toca la lotería. Con tanto tiempo perdiendo, este sorteo me toca seguro.', w: 'Perder antes no cambia la probabilidad del próximo sorteo.' },
    { f: 'jugador', t: '—Han nacido cuatro niñas seguidas en la familia. El próximo será niño, es casi seguro.', w: 'Cada nacimiento es un evento independiente: la racha no cambia la probabilidad.' },

    // ---- Francotirador
    { f: 'francotirador', t: 'Un astrólogo repasa su libro de predicciones y señala tres que, con interpretación muy flexible, se «cumplieron». Ignora las otras cincuenta que no. «¿Ves? Acierta», concluye.', w: 'Se destacan solo los aciertos y se ignora el resto para fabricar un patrón.' },
    { f: 'francotirador', t: 'Una empresa analiza los datos de ventas de un año, ve que dos barrios subieron por casualidad, y declara que «nuestra nueva campaña funciona en esos barrios». No hay hipótesis previa.', w: 'La «diana» (los barrios que subieron) se dibuja después de ver los datos.' },
    { f: 'francotirador', t: 'Un investigador cruza 200 variables de salud y descubre que quienes comen aceitunas los martes viven más. Publica: «Las aceitunas del martes alargan la vida», sin mencionar las otras 199 combinaciones que no mostraron nada.', w: 'Busca patrones a posteriori y presenta el que encaja como si lo hubiese predicho.' },

    // ---- Arenque rojo
    { f: 'arenque-rojo', t: '—¿Por qué han subido los impuestos?\n—Lo importante es que el gobierno anterior tuvo un escándalo de corrupción hace diez años. ¿Hablamos de eso?', w: 'Se cambia de tema a algo que no responde a la pregunta.' },
    { f: 'arenque-rojo', t: '—Papá, ¿por qué me prohibiste salir el sábado?\n—Mira cómo tienes la habitación. ¿Cuántas veces te he dicho que la recojas?', w: 'Se desvía la conversación hacia otro asunto en vez de justificar la prohibición.' },
    { f: 'arenque-rojo', t: '—Su empresa ha vertido residuos al río.\n—¿Y usted sabe cuántos puestos de trabajo ha creado nuestra empresa en esta región?', w: 'Los puestos de trabajo no responden a la acusación de contaminación.' },

    // ---- Verdadero escocés
    { f: 'verdadero-escoces', t: '—Ningún verdadero aficionado del club abandonaría al equipo.\n—Pero Pedro es socio desde hace 30 años y se ha dado de baja.\n—Entonces nunca fue un verdadero aficionado.', w: 'Se redefine «aficionado» para excluir el contraejemplo.' },
    { f: 'verdadero-escoces', t: '—Los gamers de verdad nunca juegan al casual.\n—Mi hermano lleva 10.000 horas en juegos competitivos y juega a uno casual.\n—Entonces no es un gamer de verdad.', w: 'Ante un contraejemplo, se cambia la definición.' },
    { f: 'verdadero-escoces', t: '—Ningún auténtico madrileño pone chorizo en la paella.\n—Mi tío nació en Chamberí y lo hace.\n—Pues no será un auténtico madrileño.', w: 'Se excluye al contraejemplo del grupo para salvar la afirmación.' },

    // ---- Genética
    { f: 'genetica', t: '—No pienso leer ese informe de sostenibilidad, lo ha escrito una empresa petrolera.', w: 'Se rechaza el informe por su origen sin examinar su contenido.' },
    { f: 'genetica', t: '—Esa idea de política económica es de un partido que me cae fatal, así que tiene que ser mala.', w: 'La idea se juzga por quién la propuso y no por lo que propone.' },
    { f: 'genetica', t: '—Esta tradición navideña tiene origen pagano, así que no deberíamos celebrarla.', w: 'Se juzga una costumbre actual por su origen, ignorando su significado hoy.' },

    // ---- Costo hundido
    { f: 'costo-hundido', t: '—Esta película es malísima, pero ya he pagado la entrada, así que me quedo hasta el final.', w: 'La entrada ya está pagada se vea o no. Quedarse solo por eso es tirar también tu tiempo.' },
    { f: 'costo-hundido', t: '—Llevamos tres años y un millón de euros en este proyecto. Aunque ya no tenga sentido, no podemos abandonarlo ahora.', w: 'Se sigue invirtiendo por lo ya gastado y no por las perspectivas futuras.' },
    { f: 'costo-hundido', t: '—Llevo ocho años en esta carrera que detesto. No voy a cambiar ahora: ¿y todo el tiempo invertido?', w: 'Se decide por lo ya invertido en lugar de por lo que mejor convenga a partir de hoy.' },

    // ---- Pregunta compleja
    { f: 'pregunta-compleja', t: '—¿Has dejado ya de mentir a tus compañeros?', w: 'Contestar sí o no implica admitir que alguna vez mentiste, algo que no está demostrado.' },
    { f: 'pregunta-compleja', t: '—¿Por qué sigues tratando tan mal a tu familia?', w: 'La pregunta da por hecho que tratas mal a tu familia.' },
    { f: 'pregunta-compleja', t: '—¿Cuándo vas a empezar a trabajar en serio?', w: 'Presupone que no trabajas en serio, sin haberlo probado.' },

    // ---- Término medio
    { f: 'termino-medio', t: '—Unos dicen que la Tierra es esférica y otros que es plana. Seguramente la verdad esté en el punto medio: será algo achatada.', w: 'No siempre una postura intermedia es correcta: una de las dos posturas es simplemente falsa.' },
    { f: 'termino-medio', t: '—Un médico dice que fumar es perjudicial. Otro dice que no pasa nada. Pues fumar un poco, a mitad de camino, no pasa nada.', w: 'Se asume que la verdad se halla en el punto medio entre las dos posturas.' },
    { f: 'termino-medio', t: 'Presentador de un programa: «Cientos de estudios dicen que esta vacuna es segura y una persona dice que es peligrosa sin aportar pruebas. Supongo que la verdad está en el medio: es medio peligrosa».', w: 'Se da por bueno el punto medio aunque una de las posturas tenga muchísima más evidencia.' }
  ];

  window.FALACIAS = F;
  window.ENTRADAS = E;
})();
