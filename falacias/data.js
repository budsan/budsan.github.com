// Datos del quiz de falacias (solo español).
//
// FALACIAS: id, nombre (se muestra), original (SIEMPRE obligatorio: nombre en el
//   idioma en que se acuñó; es lo único que admite el modo difícil), idioma
//   (el de original), alias (otros nombres: se pueden elegir y
//   se listan tras responder), relacionados (se pueden elegir pero no son
//   sinónimos, no se listan), variantes (solo para buscar),
//   wiki (artículo de Wikipedia en español), def (definición corta) y trivia
//   (historia, autores y datos curiosos; se muestra uno al azar).
// ENTRADAS: f = id de la falacia, t = situación (\n separa turnos de diálogo),
//   w = por qué ese ejemplo es esa falacia.
(function () {
  const W = 'https://es.wikipedia.org/wiki/';
  const F = [
    {
      id: 'ad-hominem', nombre: 'Ataque personal', idioma: 'latín', original: ['argumentum ad hominem', 'ad hominem'], alias: ['argumento ad hominem', 'ataque a la persona'],
      wiki: W + 'Argumento_ad_hominem',
      confunde: ['tu-quoque', 'genetica'],
      def: 'Se descarta un argumento atacando a quien lo dice en lugar de responder a lo que dice.',
      trivia: [
        'El filósofo inglés John Locke ya nombraba el «argumentum ad hominem» en su «Ensayo sobre el entendimiento humano» (1690), aunque con un sentido algo distinto: presionar al rival con sus propias concesiones y principios, no atacarle personalmente.',
        'Arthur Schopenhauer, en «El arte de tener razón» (publicado tras su muerte), aconseja como último recurso cuando se está perdiendo una discusión volverse personal e insultar al rival. Lo presentaba como un truco de retórica, no como razonamiento.',
        'No todo ataque a la persona es falaz: cuestionar la credibilidad de un testigo en un juicio es legítimo si afecta a lo que afirma.'
      ]
    },
    {
      id: 'hombre-de-paja', nombre: 'Hombre de paja', idioma: 'inglés', original: ['straw man'], alias: ['espantapájaros', 'muñeco de paja'], variantes: ['monigote'],
      wiki: W + 'Falacia_del_hombre_de_paja',
      def: 'Se distorsiona o exagera la postura del rival para refutar una versión fácil de atacar, y no la que realmente defendió.',
      trivia: [
        'La primera estratagema de «El arte de tener razón» de Schopenhauer consiste justo en esto: llevar la afirmación del adversario más allá de sus límites naturales y exagerarla para que sea fácil de rebatir.',
        'La imagen es la de un muñeco de paja de entrenamiento: es mucho más fácil de derribar que un adversario de verdad.'
      ]
    },
    {
      id: 'pendiente-resbaladiza', nombre: 'Pendiente resbaladiza', idioma: 'inglés', original: ['slippery slope'], alias: ['efecto dominó', 'bola de nieve'],
      wiki: W + 'Pendiente_resbaladiza',
      def: 'Se afirma que un primer paso inofensivo desencadenará inevitablemente una cadena de consecuencias desastrosas, sin demostrar cada eslabón.',
      trivia: [
        'El 7 de abril de 1954 el presidente de EE. UU., Dwight Eisenhower, comparó el sudeste asiático con una fila de fichas de dominó: si caía una, caerían todas. Esa «teoría del dominó» sirvió después para justificar la intervención en Vietnam.',
        'No siempre es falaz: si cada eslabón de la cadena está respaldado por evidencia, es un argumento causal legítimo. La falacia es dar la cadena por sentada.'
      ]
    },
    {
      id: 'falso-dilema', nombre: 'Falso dilema', idioma: 'inglés', original: ['false dilemma'], alias: ['falsa dicotomía', 'blanco o negro'],
      wiki: W + 'Falso_dilema',
      confunde: ['emocion'],
      def: 'Se presentan solo dos opciones como si fueran las únicas, cuando existen más alternativas.',
      trivia: [
        'El 20 de septiembre de 2001, tras los atentados del 11-S, George W. Bush dijo ante el Congreso: «O estáis con nosotros o estáis con los terroristas». Se ha citado desde entonces como ejemplo de falso dilema.',
        'La palabra «dilema» viene del griego y significa «dos premisas». Un dilema es una forma de argumento válida cuando las dos opciones son realmente las únicas; la falacia aparece cuando no lo son.'
      ]
    },
    {
      id: 'autoridad', nombre: 'Apelación a la autoridad', idioma: 'latín', original: ['argumentum ad verecundiam', 'ad verecundiam', 'magister dixit', 'ipse dixit'], alias: ['argumento ad verecundiam', 'argumento de autoridad', 'falsa autoridad'],
      wiki: W + 'Argumento_ad_verecundiam',
      confunde: ['popularidad'],
      def: 'Se da algo por cierto porque lo dice una supuesta autoridad, que además puede no ser experta en ese campo.',
      trivia: [
        'Cicerón cuenta que los discípulos de Pitágoras zanjaban cualquier discusión con «ipse dixit» («él mismo lo dijo»). En la Edad Media se repitió con Aristóteles: «magister dixit», «lo dijo el maestro».',
        'John Locke popularizó el nombre «ad verecundiam» («al respeto» o «a la reverencia») en su «Ensayo sobre el entendimiento humano» (1690).',
        'Citar a un experto no es falaz por sí mismo: lo es cuando la persona no es experta en ese tema, cuando los expertos discrepan o cuando se usa su fama en lugar de pruebas.'
      ]
    },
    {
      id: 'popularidad', nombre: 'Apelación a la popularidad', idioma: 'latín', original: ['argumentum ad populum', 'ad populum'], alias: ['argumento ad populum', 'efecto bandwagon', 'falacia del carro ganador'],
      wiki: W + 'Argumento_ad_populum',
      confunde: ['autoridad'],
      def: 'Se afirma que algo es verdadero o bueno porque mucha gente lo cree o lo hace.',
      trivia: [
        'En 1543 Copérnico publicó su modelo heliocéntrico contra lo que casi todo el mundo creía desde hacía siglos. La mayoría ha defendido muchas veces ideas falsas.',
        'El escocés Charles Mackay recopiló en 1841, en «Delirios populares extraordinarios y la locura de las masas», episodios como la tulipomanía holandesa del siglo XVII, en los que multitudes compraban por pura imitación.',
        '«Cincuenta millones de franceses no pueden estar equivocados» fue el título de una canción estadounidense de 1927 y de un musical de Cole Porter de 1929. Una frase atribuida al escritor Anatole France lo resume: si cincuenta millones de personas dicen una tontería, sigue siendo una tontería.'
      ]
    },
    {
      id: 'naturaleza', nombre: 'Apelación a la naturaleza', idioma: 'inglés', original: ['appeal to nature'], alias: ['ad naturam'], variantes: ['es natural'],
      wiki: W + 'Apelaci%C3%B3n_a_la_naturaleza',
      def: 'Se asume que lo natural es bueno o sano, y que lo artificial es malo o peligroso.',
      trivia: [
        'Sócrates fue condenado a muerte en Atenas en 399 a. C. y ejecutado con cicuta: una planta, es decir, un veneno completamente natural.',
        'No confundir con la «falacia naturalista» que formuló el filósofo G. E. Moore en 1903 en «Principia Ethica», que trata de definir lo «bueno» por una propiedad natural. Son parientes, pero no la misma.'
      ]
    },
    {
      id: 'tradicion', nombre: 'Apelación a la tradición', idioma: 'latín', original: ['argumentum ad antiquitatem', 'ad antiquitatem'], alias: ['argumento ad antiquitatem', 'appeal to tradition'], variantes: ['siempre se ha hecho así'],
      wiki: W + 'Argumento_ad_antiquitatem',
      def: 'Se defiende algo porque «siempre se ha hecho así», como si su antigüedad lo hiciera correcto.',
      trivia: [
        'En China el vendado de pies de las niñas duró casi mil años y se defendía como costumbre ancestral. No se prohibió hasta principios del siglo XX.',
        'A la informática y contraalmirante Grace Hopper se le atribuye la frase: «La frase más peligrosa del idioma es "siempre lo hemos hecho así"».',
        'Durante siglos fueron «tradición» cosas como la esclavitud o la exclusión de las mujeres del voto. Que algo sea antiguo no dice nada sobre si es bueno.'
      ]
    },
    {
      id: 'ignorancia', nombre: 'Apelación a la ignorancia', idioma: 'latín', original: ['argumentum ad ignorantiam', 'ad ignorantiam'], alias: ['argumento ad ignorantiam', 'argumento desde la ignorancia'], relacionados: ['inversión de la carga de la prueba'],
      wiki: W + 'Argumento_ad_ignorantiam',
      def: 'Se afirma que algo es verdadero porque no se ha demostrado que sea falso (o al revés), invirtiendo la carga de la prueba.',
      trivia: [
        'En 1952 el filósofo Bertrand Russell escribió un artículo, que no llegó a publicarse entonces, con su célebre «tetera»: no puedes refutar que una tetera orbita entre la Tierra y Marte, pero eso no obliga a nadie a creerlo. Quien afirma debe probar.',
        'John Locke ya usaba el nombre «ad ignorantiam» en su «Ensayo sobre el entendimiento humano» (1690).',
        'Carl Sagan popularizó en «El mundo y sus demonios» (1995) la frase «la ausencia de evidencia no es evidencia de ausencia». Ojo: buscar a fondo y no encontrar nada sí puede ser evidencia.'
      ]
    },
    {
      id: 'emocion', nombre: 'Apelación a la emoción', idioma: 'latín', original: ['argumentum ad passiones', 'ad passiones'], alias: ['appeal to emotion'], relacionados: ['ad misericordiam', 'argumento ad misericordiam', 'ad metum', 'argumentum ad misericordiam', 'apelación a la piedad', 'apelación al miedo'],
      wiki: W + 'Argumento_ad_misericordiam',
      confunde: ['falso-dilema'],
      def: 'Se intenta convencer despertando lástima, miedo, ira u orgullo en vez de aportar razones relevantes.',
      trivia: [
        'En la Atenas clásica era habitual que los acusados llevaran a sus hijos llorando ante el jurado. En la «Apología», Platón hace que Sócrates se niegue a hacerlo, porque considera que eso no debe influir en el veredicto.',
        'Aristóteles describía en su «Retórica» el «pathos» (la emoción) como una de las tres vías de persuasión, junto al «logos» (la razón) y el «ethos» (el carácter). Las emociones no son siempre falaces: lo son cuando sustituyen a las razones.'
      ]
    },
    {
      id: 'circular', nombre: 'Petición de principio', idioma: 'latín', original: ['petitio principii'], alias: ['círculo vicioso', 'argumento circular', 'razonamiento circular', 'begging the question'],
      wiki: W + 'Petici%C3%B3n_de_principio',
      def: 'La conclusión ya está contenida en las premisas: se da por probado justo lo que se quería probar.',
      trivia: [
        'Aristóteles la analiza en los «Analíticos primeros». La expresión latina «petitio principii» traduce un original griego que significa algo como «pedir lo que está en cuestión».',
        'De ahí viene el inglés «begging the question», que no significa «plantear la pregunta» (un error muy extendido), sino «dar por supuesto lo que se discute».',
        'Un argumento circular es lógicamente válido: si las premisas son verdaderas, la conclusión también. Su defecto es que no aporta nada nuevo ni convence a quien dudaba.'
      ]
    },
    {
      id: 'falsa-causa', nombre: 'Falsa causa', idioma: 'latín', original: ['post hoc ergo propter hoc', 'post hoc'], alias: ['falsa causalidad'], relacionados: ['cum hoc', 'correlación no implica causalidad'],
      wiki: W + 'Post_hoc_ergo_propter_hoc',
      confunde: ['francotirador'],
      def: 'Se concluye que A causó B solo porque B ocurrió después de A, o porque ambos coinciden.',
      trivia: [
        'El filósofo escocés David Hume sostuvo en su «Tratado de la naturaleza humana» (1739-1740) que solo observamos que un suceso sigue a otro, y que la idea de «causa» es lo que añadimos nosotros. Es el origen filosófico de la cautela ante estas inferencias.',
        'En 2005 Bobby Henderson, creador de la Iglesia del Monstruo del Espagueti Volador, mostró que a menos piratas hay más calentamiento global. La gráfica es una sátira: muestra una correlación sin ninguna relación causal.',
        'Su nombre completo es «post hoc ergo propter hoc»: «después de esto, luego a causa de esto».'
      ]
    },
    {
      id: 'generalizacion', nombre: 'Generalización apresurada', idioma: 'inglés', original: ['hasty generalization'], alias: ['generalización precipitada'], relacionados: ['muestra sesgada', 'estereotipo'],
      wiki: W + 'Generalizaci%C3%B3n_apresurada',
      confunde: ['francotirador'],
      def: 'Se saca una conclusión general a partir de una muestra demasiado pequeña o poco representativa.',
      trivia: [
        'El proverbio «una golondrina no hace verano» ya aparece en la «Ética a Nicómaco» de Aristóteles, que lo cita para decir que la felicidad exige una vida entera y no un solo día: un caso aislado no basta para concluir nada.',
        'Como analogía famosa, aunque es más un problema de inducción que de prisa: en Europa se daba por cierto que «todos los cisnes son blancos», hasta que en 1697 el explorador holandés Willem de Vlamingh vio cisnes negros en Australia Occidental. Un solo caso derribó la regla.',
        'Es la base de muchos estereotipos: una experiencia personal o un caso llamativo se convierte en regla para todo un grupo.'
      ]
    },
    {
      id: 'tu-quoque', nombre: 'Tu quoque', idioma: 'latín', original: ['tu quoque'], alias: ['tú también', 'tú más', 'apelación a la hipocresía'], relacionados: ['whataboutism'],
      wiki: W + 'Tu_quoque',
      confunde: ['ad-hominem', 'arenque-rojo'],
      def: 'Se rebate una crítica señalando que quien la hace también incurre en lo criticado, sin responder al fondo.',
      trivia: [
        '«Tu quoque» es latín para «tú también». No hay que confundirlo con el «Et tu, Brute?» de Shakespeare, que es una exclamación de traición y no una falacia.',
        'Se asocia con el «whataboutism» («¿y qué hay de...?»), una táctica atribuida a la propaganda soviética de la Guerra Fría: ante una crítica, responder señalando los defectos del país que critica.',
        'Es un tipo de ad hominem. Que alguien sea hipócrita puede ser un reproche válido, pero no hace falso lo que dice.'
      ]
    },
    {
      id: 'jugador', nombre: 'Falacia del jugador', idioma: 'inglés', original: ["gambler's fallacy"], alias: ['falacia del apostador', 'falacia de Monte Carlo', 'falacia de la ley de los promedios'],
      wiki: W + 'Falacia_del_apostador',
      def: 'Se cree que, tras una racha, el resultado contrario es «más probable» en eventos independientes.',
      trivia: [
        'El 18 de agosto de 1913, en el casino de Monte Carlo, la ruleta cayó en negro 26 veces seguidas. Mucha gente perdió fortunas apostando al rojo, convencida de que «ya tocaba». Por eso se llama también falacia de Monte Carlo.',
        'Los psicólogos Amos Tversky y Daniel Kahneman la estudiaron en 1971 en un artículo titulado «La creencia en la ley de los pequeños números»: esperamos que una secuencia corta se parezca a la proporción esperada a largo plazo.',
        'Una moneda o una ruleta no tienen memoria. Cada tirada es independiente, sin importar lo ocurrido antes.'
      ]
    },
    {
      id: 'francotirador', nombre: 'Falacia del francotirador de Texas', idioma: 'inglés', original: ['Texas sharpshooter'], alias: [], relacionados: ['cherry picking', 'sesgo de selección'], variantes: ['francotirador'],
      wiki: W + 'Falacia_del_francotirador',
      confunde: ['falsa-causa', 'generalizacion'],
      def: 'Se eligen a posteriori solo los datos que encajan con una conclusión, ignorando el resto, y se presenta como si fuera una predicción.',
      trivia: [
        'La metáfora: un tirador dispara a la pared de un granero y luego pinta la diana alrededor de donde se agrupan los agujeros.',
        'El físico Richard Feynman contaba a sus estudiantes que, al llegar a clase, había visto una matrícula concreta y que la probabilidad de ver exactamente esa era minúscula. El truco: la probabilidad se calcula antes de mirar, no después.',
        'En epidemiología es un clásico: encontrar un «racimo» de casos de cáncer en un barrio y buscar después la causa. Por puro azar, cualquier mapa tendrá agrupaciones.'
      ]
    },
    {
      id: 'arenque-rojo', nombre: 'Arenque rojo', idioma: 'inglés', original: ['red herring'], alias: ['pista falsa', 'cortina de humo', 'desviar la atención'], relacionados: ['falacia de irrelevancia'],
      wiki: W + 'Red_herring',
      confunde: ['tu-quoque'],
      def: 'Se introduce un asunto irrelevante para desviar la atención del tema que se estaba discutiendo.',
      trivia: [
        'El periodista inglés William Cobbett usó la imagen en 1807 en su «Weekly Political Register»: contó que de joven había arrastrado un arenque ahumado por el suelo para desviar a los sabuesos del rastro de una liebre, y lo comparó con la prensa que desviaba la atención del público.',
        'Muchos historiadores creen que la técnica de caza que se cuenta como origen es un mito, y que el término nació como metáfora en la propia prensa.',
        'En las novelas de detectives, «arenque rojo» es la pista falsa que lleva al lector hacia un sospechoso equivocado.'
      ]
    },
    {
      id: 'verdadero-escoces', nombre: 'Ningún verdadero escocés', idioma: 'inglés', original: ['no true Scotsman'], alias: [], variantes: ['verdadero escocés', 'ningún escocés verdadero', 'cambio ad hoc de definición'],
      wiki: W + 'Ning%C3%BAn_escoc%C3%A9s_verdadero',
      def: 'Ante un contraejemplo, se redefine el grupo para excluirlo («entonces no era un verdadero X»), de modo que la afirmación nunca pueda refutarse.',
      trivia: [
        'El filósofo británico Antony Flew popularizó el nombre en su libro «Thinking About Thinking» (1975). Su ejemplo: un escocés lee en el periódico que un delincuente ha atacado en Brighton y dice «ningún escocés haría algo así». Al día siguiente lee que un hombre de Aberdeen ha hecho algo aún peor, y responde: «ningún verdadero escocés haría algo así».',
        'El problema es que la afirmación se vuelve infalsable: ningún ejemplo en contra podrá contar nunca.'
      ]
    },
    {
      id: 'genetica', nombre: 'Falacia genética', idioma: 'inglés', original: ['genetic fallacy'], alias: ['falacia del origen'], variantes: ['falacia de origen'],
      wiki: W + 'Falacia_gen%C3%A9tica',
      confunde: ['ad-hominem'],
      def: 'Se juzga una idea o una cosa como buena o mala por su origen, y no por sus méritos actuales.',
      trivia: [
        'Los lógicos Morris Cohen y Ernest Nagel acuñaron el nombre «falacia genética» en su manual «Introducción a la lógica y al método científico» (1934).',
        'El origen de una idea no determina su validez. El químico August Kekulé contó que concibió la estructura anular del benceno tras soñar con una serpiente que se mordía la cola, y la estructura es correcta.',
        'Funciona en los dos sentidos: rechazar algo por venir de una fuente «mala» o aceptarlo por venir de una «buena» son la misma falacia.'
      ]
    },
    {
      id: 'costo-hundido', nombre: 'Falacia del coste hundido', idioma: 'inglés', original: ['sunk cost'], alias: ['costo hundido', 'falacia del Concorde', 'costo irrecuperable'], variantes: ['falacia del costo hundido', 'costes hundidos'],
      wiki: W + 'Costo_hundido',
      def: 'Se sigue invirtiendo en algo por lo ya gastado (tiempo, dinero, esfuerzo) y no por lo que conviene de ahora en adelante.',
      trivia: [
        'Se llama también «falacia del Concorde». Reino Unido y Francia firmaron en 1962 el acuerdo para construir el avión supersónico y siguieron financiándolo aunque con el tiempo se vio que no sería rentable, para no «perder» lo ya invertido. El Concorde voló comercialmente de 1976 a 2003.',
        'Los zoólogos Richard Dawkins y Tamsin Carlisle usaron el nombre «falacia del Concorde» en 1976. Los psicólogos Hal Arkes y Catherine Blumer publicaron en 1985 el estudio «La psicología del costo hundido».',
        'Lo ya gastado no se recupera decidas lo que decidas: lo racional es mirar solo costes y beneficios futuros.'
      ]
    },
    {
      id: 'pregunta-compleja', nombre: 'Pregunta compleja', idioma: 'latín', original: ['plurium interrogationum'], alias: ['pregunta capciosa', 'pregunta cargada', 'complex question', 'loaded question', 'muchas preguntas'],
      wiki: W + 'Falacia_de_las_muchas_preguntas',
      def: 'Se formula una pregunta que presupone algo no demostrado, de modo que cualquier respuesta directa implica aceptarlo.',
      trivia: [
        'Aristóteles ya advertía en las «Refutaciones sofísticas» del truco de juntar varias preguntas en una sola para forzar una respuesta única.',
        'La tradición atribuye al filósofo Eubulides de Mileto (siglo IV a. C.) la paradoja del cornudo: «lo que no has perdido, lo tienes; no has perdido cuernos; luego tienes cuernos». Es el mismo tipo de trampa: una pregunta o premisa que da algo por supuesto.',
        'En muchos tribunales las preguntas capciosas están prohibidas al interrogar a los testigos, precisamente por esta trampa.'
      ]
    },
    {
      id: 'termino-medio', nombre: 'Falacia del punto medio', idioma: 'latín', original: ['argumentum ad temperantiam', 'ad temperantiam'], alias: ['argumento de la mesura', 'falacia de la moderación', 'apelación al compromiso', 'middle ground'], variantes: ['falacia del término medio', 'punto medio', 'término medio'],
      wiki: W + 'Falacia_del_punto_medio',
      def: 'Se asume que la verdad debe estar en el punto medio entre dos posturas enfrentadas.',
      trivia: [
        'No confundir con el «justo medio» de Aristóteles en la «Ética a Nicómaco», que dice que la virtud está entre dos extremos de conducta (por ejemplo, el valor entre cobardía y temeridad). Eso habla de comportamientos, no de hechos: si 2 + 2 es 4, no hay punto medio que valga.',
        'En 2011 un informe encargado por la BBC Trust, dirigido por el biólogo Steve Jones, criticó a la cadena por dar el mismo espacio a posturas minoritarias en ciencia, lo que se llama «falso equilibrio».'
      ]
    }
  ];

  const E = [
    // ---- Ataque personal
    { f: 'ad-hominem', t: '—Creo que deberíamos reducir el consumo de azúcar en la cafetería de la empresa.\n—¿Tú, con esas pintas y esa voz tan irritante? No pienso tomarte en serio.', w: 'Se rechaza la propuesta por el aspecto y la voz de quien la hace, que nada tienen que ver con ella.' },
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
    { f: 'autoridad', t: '—No puedes dudar de esa teoría médica: la defiende un premio Nobel de Física.', w: 'Es experto en un campo, pero se usa su prestigio en otro que no domina.' },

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
    { f: 'emocion', t: '—Profesor, sé que he suspendido el examen, pero si repito curso mis padres se pondrán muy tristes. Tiene que aprobarme.', w: 'Se apela a la pena de los padres en lugar de a los méritos del examen.' },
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
    { f: 'generalizacion', t: '—He conocido a dos informáticos antipáticos. Los informáticos son todos unos bordes.', w: 'Dos casos son una muestra demasiado pequeña para generalizar a un colectivo.' },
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
    { f: 'arenque-rojo', t: '—¿Por qué han subido los impuestos?\n—Lo importante es que este año hemos batido el récord de turistas. ¿Hablamos de eso?', w: 'Se cambia de tema a algo que no responde a la pregunta.' },
    { f: 'arenque-rojo', t: '—Papá, ¿por qué me prohibiste salir el sábado?\n—Mira cómo tienes la habitación. ¿Cuántas veces te he dicho que la recojas?', w: 'Se desvía la conversación hacia otro asunto en vez de justificar la prohibición.' },
    { f: 'arenque-rojo', t: '—Su empresa ha vertido residuos al río.\n—¿Y usted sabe cuántos puestos de trabajo ha creado nuestra empresa en esta región?', w: 'Los puestos de trabajo no responden a la acusación de contaminación.' },

    // ---- Verdadero escocés
    { f: 'verdadero-escoces', t: '—Ningún verdadero aficionado del club abandonaría al equipo.\n—Pero Pedro es socio desde hace 30 años y se ha dado de baja.\n—Entonces nunca fue un verdadero aficionado.', w: 'Se redefine «aficionado» para excluir el contraejemplo.' },
    { f: 'verdadero-escoces', t: '—Los gamers de verdad nunca juegan a juegos casuales.\n—Mi hermano lleva 10.000 horas en juegos competitivos y también juega a juegos casuales.\n—Entonces no es un gamer de verdad.', w: 'Ante un contraejemplo, se cambia la definición.' },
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
    { f: 'termino-medio', t: '—Unos dicen que la Tierra es esférica y otros que es plana. Seguramente la verdad esté en el punto medio: será media esfera.', w: 'No siempre una postura intermedia es correcta: una de las dos posturas es simplemente falsa.' },
    { f: 'termino-medio', t: '—Un médico dice que fumar es perjudicial. Otro dice que no pasa nada. Pues la verdad estará en el medio: fumar es solo un poco malo.', w: 'Se asume que la verdad se halla en el punto medio entre las dos posturas.' },
    { f: 'termino-medio', t: 'Presentador de un programa: «Cientos de estudios dicen que esta vacuna es segura y una persona dice que es peligrosa sin aportar pruebas. Supongo que la verdad está en el medio: es medio peligrosa».', w: 'Se da por bueno el punto medio aunque una de las posturas tenga muchísima más evidencia.' }
  ];

  window.FALACIAS = F;
  window.ENTRADAS = E;
})();
