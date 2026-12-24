/* Traducción de la web al inglés.
   La web se escribe en español; con el inglés activo, cada texto que aparece en pantalla
   se cambia por su traducción (los números se quitan de la clave y se vuelven a poner).
   Al volver al español se restauran los textos originales. Los nombres de jugadores,
   bichos, objetos y spells, y las notas guardadas, se quedan como están. */
(function (G) {
'use strict';

const D = {
  // cabecera, menú y estados
  "Análisis de cazas, ranking de habilidad y market · Peloria": "Hunt analysis, skill ranking and market · Peloria",
  "Secciones": "Sections", "Descargar Voz": "Download Voz",
  "Subir": "Upload", "Sesiones": "Sessions", "Lugares": "Places", "Personajes": "Characters", "Calculadoras": "Calculators", "Bichos": "Creatures", "Ajustes": "Settings",
  "Conectando con la base de datos…": "Connecting to the database…",
  "Base de datos conectada": "Database connected",
  "La base de datos tarda en responder; puede que los datos no estén al día": "The database is slow to answer; data may not be up to date",
  "Sin base de datos (¿sesión cerrada?)": "No database (signed out?)",
  "Sin base de datos: los análisis no se guardan": "No database: analyses are not saved",
  "Cancelar": "Cancel", "Sí, seguir": "Yes, go ahead",
  "Cargando…": "Loading…", "Cargando ranking…": "Loading ranking…", "Cargando personajes y sesiones…": "Loading characters and sessions…",
  "Cargando la línea de tiempo…": "Loading the timeline…",
  "Idioma / Language": "Idioma / Language",

  // avisos
  "Ajustes guardados": "Settings saved", "Añade primero algún log o analyser": "Add a log or an analyser first",
  "Bicho guardado": "Creature saved", "Captura borrada": "Screenshot deleted", "Captura guardada": "Screenshot saved",
  "Copia restaurada": "Backup restored", "Copiado": "Copied", "El JSON no es válido": "The JSON is not valid",
  "Elige una captura": "Choose a screenshot", "Ficha guardada": "Character saved",
  "La base de datos está llena: borra sesiones viejas para seguir guardando.": "The database is full: delete old sessions to keep saving.",
  "La descarga no está disponible aquí; usa Copiar": "Download is not available here; use Copy",
  "No conozco ese mundo": "I don't know that world", "No se pudo copiar": "Could not copy", "No se pudo descargar": "Could not download",
  "No tienes permiso para guardar aquí, o el dato no es válido.": "You can't save here, or the data is not valid.",
  "Objeto creado": "Item created", "Personaje añadido": "Character added", "Personaje borrado": "Character deleted",
  "Pesos de siempre": "Default weights", "Pesos guardados": "Weights saved", "Pon el nombre del bicho": "Enter the creature's name",
  "Pon tu personaje: el Server Log solo dice \"You\" y no se sabe de quién es": "Enter your character: the Server Log only says \"You\", so it can't tell whose it is",
  "Sesión borrada": "Session deleted", "Sesión guardada": "Session saved",
  "Sin base de datos: no se puede guardar": "No database: can't save", "Ya existe": "It already exists",
  "{0} sesiones guardadas": "{0} sessions saved",
  "¿Borrar esta captura?": "Delete this screenshot?",
  "¿Borrar esta sesión? Los personajes se quedan, pero sus datos de esta caza desaparecen del ranking.": "Delete this session? The characters stay, but their data from this hunt leaves the ranking.",
  "¿Restaurar la copia? Se sobrescriben los documentos con el mismo nombre.": "Restore the backup? Documents with the same name are overwritten.",
  "Sus datos dentro de las sesiones se quedan, pero deja de tener ficha.": "Their data inside sessions stays, but the character page is removed.",
  "¿Guardar {0} sesiones, una por partida? A cada una se guardan el dueño del log y su team; los de otros teams no.": "Save {0} sessions, one per hunt? Each keeps the log's owner and their team; players from other teams are left out.",

  // ranking
  "Ranking de habilidad": "Skill ranking",
  "La puntuación mezcla Habilidad (cómo juegas, {0}%) y Rendimiento (daño por nivel frente a su vocación, {1}%). Toca un personaje para ver su ficha.": "The score mixes Skill (how you play, {0}%) and Performance (damage per level against your vocation, {1}%). Tap a character to see their page.",
  "Caza": "Hunt", "Todas": "All", "Vocación": "Vocation", "Desde": "From", "Ordenar por": "Sort by",
  "Personaje": "Character", "Puntuación": "Score", "Habilidad": "Skill", "Rendim.": "Perf.", "Rendimiento": "Performance",
  "Ritmo": "Rhythm", "Actividad": "Activity", "Curas útiles": "Useful heals", "Reacción": "Reaction", "Supervivencia": "Survival", "Área": "Area", "Desperdicio": "Waste",
  "Daño/h": "Damage/h", "Exp raw/h": "Raw exp/h", "Daño/h por nivel": "Damage/h per level",
  "{0}% datos": "{0}% data", "sin ref.": "no ref.", "análisis previo": "earlier analysis",
  "Es el único de su vocación: no hay con quién comparar": "Only one of their vocation: nobody to compare with",
  "Hace falta al menos la mitad de los pesos de Habilidad con datos": "At least half of the Skill weights need data",
  "faltan métricas ({0} de {1})": "missing metrics ({0} of {1})",
  "Pesos": "Weights",
  "Cuánto cuenta cada métrica en la nota de Habilidad, y el reparto entre Habilidad y Rendimiento. Se guardan para todos los que vean la web.": "How much each metric counts in the Skill grade, and the split between Skill and Performance. They are saved for everyone who sees the page.",
  "Cuánto cuenta cada métrica en la nota de Habilidad, y el reparto entre Habilidad y Rendimiento.": "How much each metric counts in the Skill grade, and the split between Skill and Performance.",
  "Habilidad frente a Rendimiento": "Skill vs Performance", "Porcentaje de la nota final que es Habilidad.": "Share of the final score that is Skill.",
  "Guardar pesos": "Save weights", "Volver a los de siempre": "Back to the defaults",
  "Todavía no hay sesiones": "No sessions yet", " con estos filtros": " with these filters", "Sube logs en": "Upload logs in",
  "Segundos con ataque ÷ ataques posibles en combate ({0} cada {1} s).": "Seconds with an attack ÷ attacks possible in combat ({0} every {1} s).",
  "% de segundos de combate en que hace algo (ataque, cura o soporte) ese segundo o el anterior.": "% of combat seconds in which they do something (attack, heal or support) that second or the one before.",
  "{0} − % de curas lanzadas con la vida llena.": "{0} − % of heals cast at full health.",
  "% de segundos con mucha vida perdida en los que se cura, penalizado si tarda más de {0} s.": "% of seconds missing a lot of health in which they heal, penalised if they take more than {0} s.",
  "{0} × e^(−(apuros + {1}) ÷ (horas de combate + {2}) ÷ {3}) × ({4} − % del tiempo con más de media vida perdida). Dos apuros a menos de {5} s son uno.": "{0} × e^(−(close calls + {1}) ÷ (combat hours + {2}) ÷ {3}) × ({4} − % of time missing more than half health). Two close calls less than {5} s apart count as one.",
  "Bichos por cast ÷ bichos de sus mejores casts (percentil {0}).": "Monsters per cast ÷ monsters of their best casts ({0}th percentile).",
  "{0} − {1} × % de ataques que no golpean a nada.": "{0} − {1} × % of attacks that hit nothing.",

  // exp
  "Ranking de exp": "Exp ranking", "Ayer": "Yesterday", "{0} días": "{0} days",
  "Exp ganada ayer (entre los dos últimos server saves) en los mundos que marques. Datos del {0} dic {1}, tras el server save.": "Exp gained yesterday (between the last two server saves) in the worlds you tick. Data from {0} Dec {1}, after the server save.",
  "Exp ganada en los últimos {0} días en los mundos que marques. Datos del {1} dic {2}, tras el server save.": "Exp gained in the last {0} days in the worlds you tick. Data from {1} Dec {2}, after the server save.",
  "Exp ganada ayer (entre los dos últimos server saves) en los mundos que marques. Datos del {0} Dec {1}, tras el server save.": "Exp gained yesterday (between the last two server saves) in the worlds you tick. Data from {0} Dec {1}, after the server save.",
  "Exp ganada en los últimos {0} días en los mundos que marques. Datos del {1} Dec {2}, tras el server save.": "Exp gained in the last {0} days in the worlds you tick. Data from {1} Dec {2}, after the server save.",
  "Periodo": "Period", "Tus personajes": "Your characters", "Filtros · {0} mundos": "Filters · {0} worlds",
  "Región del servidor": "Server region", "Tipo de PvP": "PvP type", "BattlEye": "BattlEye", "Tipo de mundo": "World type",
  "Europa": "Europe", "Norteamérica": "North America", "Sudamérica": "South America", "Oceanía": "Oceania",
  "Verde (BattlEye desde el inicio)": "Green (BattlEye from the start)", "Amarillo (BattlEye añadido después)": "Yellow (BattlEye added later)", "Sin BattlEye": "No BattlEye",
  "Solo estos mundos": "Only these worlds", "(vacío = todos los que cumplan lo de arriba)": "(empty = every world matching the above)",
  "Escribe un mundo, p. ej. Peloria": "Type a world, e.g. Peloria", "Buscar personaje": "Search character",
  "Nadie cumple estos filtros en este periodo.": "Nobody matches these filters in this period.",
  "{0} personajes con exp en este periodo": "{0} characters with exp in this period",
  "Ver {0} más": "Show {0} more", "Voc.": "Voc.", "Nivel": "Level", "Mundo": "World", "Exp": "Exp", "Días jugados": "Days played", "Media por día": "Average per day",
  "Por ahora hay {0} de {1} días de datos: el periodo se irá llenando cada día.": "So far there are {0} of {1} days of data: the period fills up day by day.",
  "De dónde salen los datos": "Where the data comes from",
  "Cada día, después del server save, se descargan de tibia.com (a través de TibiaData) los highscores de experiencia de todos los mundos: el top {0} general de cada mundo. La exp ganada es la diferencia con el día anterior. Quien no esté en el top {1} de su mundo no sale (GuildStats mira el top {2} de cada vocación, así que llega a más personajes de nivel bajo); quien muere puede tener días negativos, y en {3} y {4} días cuenta la exp neta. Por cada mundo se guardan los {5} mejores de cada vocación y periodo, así que con un solo mundo marcado se ven como mucho {6} por vocación.": "Every day, after the server save, the experience highscores of every world are downloaded from tibia.com (through TibiaData): the overall top {0} of each world. Exp gained is the difference from the day before. Anyone outside their world's top {1} doesn't show (GuildStats looks at the top {2} of each vocation, so it reaches more low-level characters); a character who dies can have negative days, and {3} and {4} days count net exp. For each world the best {5} of each vocation and period are kept, so with a single world ticked you see at most {6} per vocation.",
  "Último volcado: {0} dic {1} · {2} personajes leídos.": "Last download: {0} Dec {1} · {2} characters read.",
  "Último volcado: {0} Dec {1} · {2} personajes leídos.": "Last download: {0} Dec {1} · {2} characters read.",
  "{0} personajes leídos.": "{0} characters read.", "Último volcado": "Last download",
  "Todavía no hay datos de exp. El primer volcado diario solo fija el punto de partida; el ranking de ayer sale al día siguiente.": "No exp data yet. The first daily download only sets the starting point; yesterday's ranking appears the next day.",

  // subir
  "Subir una caza": "Upload a hunt",
  "Arrastra los .txt del Server Log y del Local Chat, o pega el texto de los analysers (botón de copiar del cliente). La web detecta qué es cada cosa. Los logs se analizan aquí mismo y solo se guarda el resultado.": "Drag the Server Log and Local Chat .txt files, or paste the analysers' text (the client's copy button). The page works out what each one is. Logs are analysed right here and only the result is saved.",
  "Arrastra aquí los archivos": "Drag the files here", "o toca para elegirlos (.txt)": "or tap to choose them (.txt)",
  "Pega aquí un log o el texto de un analyser": "Paste a log or an analyser's text here", "Añadir texto pegado": "Add pasted text",
  "Aún no has añadido nada.": "You haven't added anything yet.", "Quitar": "Remove", "Tipo de texto": "Text type",
  "Server Log + chat": "Server Log + chat", "No reconocido": "Not recognised",
  "{0} líneas con hora · {1} del Server Log · {2} spells · {3} sin reconocer": "{0} timed lines · {1} from the Server Log · {2} spells · {3} not recognised",
  "{0} líneas con hora": "{0} timed lines", "{0} del Server Log": "{0} from the Server Log", "{0} spells": "{0} spells", "{0} sin reconocer": "{0} not recognised",
  "{0} guardados, {1} líneas repetidas quitadas": "{0} saves, {1} repeated lines removed", "{0} guardados": "{0} saves",
  "¡sin segundos!": "no seconds!", "sin duración": "no duration", "{0} miembros": "{0} members",
  "Datos de la sesión": "Session details", "Fecha": "Date", "Notas": "Notes",
  "Tu personaje (el del Server Log) *": "Your character (the Server Log's) *",
  "El log solo dice \"You\": hace falta para saber de quién es.": "The log only says \"You\": this tells whose it is.",
  "Añadir a una sesión que ya existe": "Add to an existing session", "No, sesión nueva": "No, new session",
  "Por ejemplo: pull grande, sin Rudi, boost activo": "For example: big pull, no Rudi, boost on",
  "Analizar": "Analyse", "Vaciar": "Clear",
  "Los archivos traen": "The files contain", "{0} partidas": "{0} hunts",
  "(guardados de días u horas distintos). Cada una se analiza y se guarda como una sesión aparte. {0} tienen menos de {1} minuto de Server Log o casi no hay combate: salen, pero valen poco.": "(saves from different days or times). Each one is analysed and saved as a separate session. {0} have less than {1} minute of Server Log or hardly any combat: they show, but are worth little.",
  "(guardados de días u horas distintos). Cada una se analiza y se guarda como una sesión aparte.": "(saves from different days or times). Each one is analysed and saved as a separate session.",
  "Partida": "Hunt", "Guardar las {0} partidas con Server Log": "Save the {0} hunts with a Server Log",
  "{0} min {1} s de Server Log": "{0} min {1} s of Server Log", "{0} s de Server Log": "{0} s of Server Log", "{0} min de Server Log": "{0} min of Server Log",
  "{0}:{1} h de Server Log": "{0}:{1} h of Server Log", "sin Server Log": "no Server Log",
  "{0} min {1} s de Local Chat": "{0} min {1} s of Local Chat", "{0} s de Local Chat": "{0} s of Local Chat", "{0} min de Local Chat": "{0} min of Local Chat",
  "Resultado": "Result", "Server Log de": "Server Log of",
  "Ojo: has puesto": "Careful: you entered", ", pero por el log parece de": ", but the log looks like it belongs to",
  ": es el único del Local Chat que nunca sale en tercera persona. Si el log es suyo, cambia el nombre arriba y vuelve a analizar.": ": they're the only one in the Local Chat who never appears in the third person. If the log is theirs, change the name above and analyse again.",
  "El Server Log cubre {0} min {1} s de esta partida; {2} min {3} s cazando y {4} min {5} s en combate. Daño/h y exp/h se calculan solo con ese rato.": "The Server Log covers {0} min {1} s of this hunt; {2} min {3} s hunting and {4} min {5} s in combat. Damage/h and exp/h use only that time.",
  ". El Server Log cubre {0} min {1} s de esta partida; {2} min {3} s cazando y {4} min {5} s en combate. Daño/h y exp/h se calculan solo con ese rato.": ". The Server Log covers {0} min {1} s of this hunt; {2} min {3} s hunting and {4} min {5} s in combat. Damage/h and exp/h use only that time.",
  "Cada guardado del Server Log trae solo sus últimas {0} líneas: con {1} jugadores pegando son ~{2} segundos. Lo que pasó entre guardados no está en el archivo y no cuenta. Para tener más caza, guarda el canal varias veces durante la caza: la web junta los guardados y quita lo repetido.": "Each Server Log save holds only its last {0} lines: with {1} players hitting, that's ~{2} seconds. What happened between saves isn't in the file and doesn't count. To capture more of the hunt, save the channel several times while hunting: the page joins the saves and removes the repeats.",
  "Solo hay Local Chat: salen los casts de cada jugador, pero no el daño ni las curas.": "Local Chat only: each player's casts show, but not damage or heals.",
  "No he encontrado jugadores. Revisa que los textos sean del Server Log, del Local Chat o de un analyser.": "No players found. Check that the texts come from the Server Log, the Local Chat or an analyser.",
  "Guardar": "Save", "Jugador": "Player", "Fuentes": "Sources", "% team": "% team",
  "dueño del log": "log owner", "fuera del team": "not in the team", "nuevo": "new",
  "Server Log (sus líneas en el tuyo)": "Server Log (their lines in yours)", "Server Log (con bonus)": "Server Log (with bonus)",
  "Guardar sesión": "Save session", "Guardando…": "Saving…", "Guardando… {0} de {1}": "Saving… {0} of {1}", "Guardar todas": "Save all",
  "Se creará una sesión nueva.": "A new session will be created.", "Se añadirá a la sesión elegida.": "It will be added to the chosen session.",
  "Sin base de datos: no se puede guardar.": "No database: can't save.",
  "{0} líneas que no he entendido (muestra)": "{0} lines I didn't understand (sample)",
  "Si aquí salen líneas de daño o de curas, dímelo y amplío el lector.": "If damage or heal lines show up here, tell me and I'll extend the reader.",
  "Leer una captura con Claude": "Read a screenshot with Claude",
  "Sube una captura de un analyser o del market. Claude la pasa a números, tú la revisas y la guardas.": "Upload a screenshot of an analyser or the market. Claude turns it into numbers, you check it and save it.",
  "Qué es": "What it is", "Analyser (Party, Hunt o XP)": "Analyser (Party, Hunt or XP)", "Market de un objeto": "An item's market", "Captura": "Screenshot",
  "Leer con Claude": "Read with Claude", "Claude está leyendo la captura…": "Claude is reading the screenshot…",
  "Claude no puede leer imágenes desde aquí.": "Claude can't read images from here.",
  "Aquí podrás leer capturas con Claude cuando la web tenga acceso a Claude (abre la web desde claude.ai con tu cuenta).": "Here you'll be able to read screenshots with Claude once the page has access to Claude (open it from claude.ai with your account).",

  // resumen de un jugador
  "Daño/h": "Damage/h", "{0}M en combate": "{0}M in combat", "{0}k en combate": "{0}k in combat", "{0} en combate": "{0} in combat",
  "Daño recibido": "Damage taken", "{0}M en total": "{0}M in total", "{0}k en total": "{0}k in total", "{0} en total": "{0} in total",
  "Críticos": "Criticals", "+{0}% de daño crítico": "+{0}% critical damage",
  "Curas con vida llena": "Heals at full health", "{0} de {1}": "{0} of {1}",
  "Casi muertes": "Close calls", "{0} por hora de combate": "{0} per combat hour",
  "Exp/h con bonus": "Exp/h with bonus", "Server Log (prey, boosts…)": "Server Log (prey, boosts…)",

  // sesiones
  "{0} cazas guardadas. Toca una para ver el informe.": "{0} hunts saved. Tap one to see the report.",
  "Sin sesiones todavía.": "No sessions yet.", "Sube tu primera caza en": "Upload your first hunt in",
  "Duración": "Duration", "Daño del team/h": "Team damage/h", "Jugadores": "Players",
  "← Sesiones": "← Sessions", "← Personajes": "← Characters",
  "{0} min {1} s de caza con Server Log": "{0} min {1} s of hunting with Server Log", "{0} min de caza con Server Log": "{0} min of hunting with Server Log",
  "{0} s de caza con Server Log": "{0} s of hunting with Server Log", "{0}:{1} h de caza con Server Log": "{0}:{1} h of hunting with Server Log",
  "{0}:{1} h de caza": "{0}:{1} h of hunting", "{0} min {1} s de caza": "{0} min {1} s of hunting", "{0} min de caza": "{0} min of hunting", "{0} s de caza": "{0} s of hunting",
  "{0}M de daño del team por hora": "{0}M team damage per hour", "{0}k de daño del team por hora": "{0}k team damage per hour",
  "balance {0}M": "balance {0}M", "El team": "The team", "Nota": "Grade", "% del daño": "% of damage", "Curación/h": "Healing/h",
  "desde tu Server Log": "from your Server Log", "log completo": "full log", "solo Local Chat": "Local Chat only", "Party": "Party",
  "Bichos muertos ({0})": "Monsters killed ({0})",
  "Informe de Claude": "Claude's report", "Todavía no hay informe.": "No report yet.",
  "Pedir informe a Claude": "Ask Claude for a report", "Rehacer el informe": "Redo the report",
  "El informe necesita que la web tenga acceso a Claude.": "The report needs the page to have access to Claude.",
  "Escrito el {0} dic {1}.": "Written on {0} Dec {1}.", "Escrito el {0} Dec {1}.": "Written on {0} Dec {1}.",
  "Claude está escribiendo el informe…": "Claude is writing the report…",
  "Borrar": "Delete", "Borrar esta sesión": "Delete this session",
  "Métricas de habilidad": "Skill metrics", "Línea de tiempo": "Timeline",
  "De dónde sale el daño": "Where the damage comes from", "Spells": "Spells", "Ataque básico, runas y flechas": "Basic attack, runes and arrows", "Charms": "Charms", "Reflejo": "Reflection",
  "Daño por spell": "Damage per spell", "Spell": "Spell", "Casts": "Casts", "Bichos por cast": "Monsters per cast", "Daño por cast": "Damage per cast", "Por golpe": "Per hit", "Crítico": "Critical", "Al aire": "Missed",
  "Spells lanzados": "Spells cast", "Azul: ataque · verde: cura · morado: soporte.": "Blue: attack · green: heal · purple: support.",
  "Por bicho": "Per creature", "Bicho": "Creature", "Daño hecho": "Damage done", "Golpes": "Hits", "Loot abierto": "Loot opened",
  "Curación recibida": "Healing received", "Propias": "Own", "Leech": "Leech", "Poción": "Potion",
  "Pociones": "Potions", "poción de vida (≈{0})": "health potion (≈{0})",
  "Qué hace cada segundo de combate": "What they do each second of combat",
  "Situación": "Situation", "Segundos": "Seconds", "Ataca": "Attacks", "Podía atacar": "Could attack", "Podía y no atacó": "Could and didn't",
  "No se cura, vida llena": "Doesn't heal, full health", "Se cura con la vida llena": "Heals at full health", "Se cura, le falta vida": "Heals, missing health", "No se cura, le falta vida": "Doesn't heal, missing health",
  "Casi muertes ({0})": "Close calls ({0})",
  "Más del {0}% de la vida perdida": "More than {0}% of health lost", "utamo vita de emergencia": "emergency utamo vita", "Mana Buffer (dos veces)": "Mana Buffer (twice)", "Muerte": "Death",
  "Daño hecho por segundo (media de {0} s)": "Damage done per second ({0} s average)",
  "Daño recibido por segundo (media de {0} s)": "Damage taken per second ({0} s average)",
  "Vida que falta": "Missing health", "Daño hecho, daño recibido y vida que falta por segundo": "Damage done, damage taken and missing health per second",
  "No hay línea de tiempo guardada para esta sesión.": "There's no timeline saved for this session.",
  "Sin detalle segundo a segundo.": "No second-by-second detail.",
  "Sacado de las líneas de": "Taken from the lines of",
  "Reacción y Supervivencia no salen: hay muy poco combate o no se ven sus curas o su leech.": "Reaction and Survival don't show: there's very little combat, or their heals or leech aren't visible.",
  "Curas útiles no se calcula porque no salen sus mensajes de cura.": "Useful heals isn't worked out because their heal messages don't show.",
  "Gráfica": "Chart", "Otra caza": "Other hunt",
  "Sesión de referencia": "Reference session",
  "Análisis de logs del {0}-oct al {1}-nov": "Log analysis from {0}-Oct to {1}-Nov",

  // personajes
  "{0} personajes guardados. Se crean solos al guardar una sesión; aquí puedes añadir otros a mano.": "{0} characters saved. They're created when a session is saved; you can add others here by hand.",
  "Aún no hay personajes.": "No characters yet.", "Añadir": "Add", "Nombre": "Name",
  "Sin sesiones todavía": "No sessions yet", "Sin sesiones · fuera del ranking": "No sessions · out of the ranking",
  "Sin vocación": "No vocation", "Vocación sin poner": "No vocation set",
  "{0} sesiones": "{0} sessions", "{0} sesión": "{0} session",
  "Elite Knight · nivel {0}": "Elite Knight · level {0}", "Elder Druid · nivel {0}": "Elder Druid · level {0}", "Master Sorcerer · nivel {0}": "Master Sorcerer · level {0}", "Royal Paladin · nivel {0}": "Royal Paladin · level {0}", "Exalted Monk · nivel {0}": "Exalted Monk · level {0}",
  "Knight que empieza los pulls": "Knight who starts the pulls", "Sorcerer del team": "Team sorcerer", "Druid del team (Shared Conservation)": "Team druid (Shared Conservation)",
  "En el ranking": "In the ranking", "Sí": "Yes", "sí": "yes", "No (personaje de market, alt…)": "No (market character, alt…)",
  "Vida máxima": "Max health", "Vida máxima (vacío = por nivel)": "Max health (empty = from level)", "calculada por nivel": "worked out from level",
  "Rol en el team": "Role in the team", "Guild": "Guild", "Guardar ficha": "Save character", "Borrar personaje": "Delete character",
  "Métricas (media de sus sesiones)": "Metrics (average of their sessions)", "{0}% de los pesos con datos": "{0}% of the weights with data",
  "frente al mejor de su vocación": "against the best of their vocation", "percentil en su vocación": "percentile in their vocation", "único de su vocación": "only one of their vocation", "sin datos": "no data",
  "Evolución": "Progress", "Nota de habilidad por sesión": "Skill grade per session", "Daño/h por sesión": "Damage/h per session", "Daño por hora por sesión": "Damage per hour per session",
  "{0} por nivel": "{0} per level",

  // market
  "Market: Moonsilver Battle Visor": "Market: Moonsilver Battle Visor", "Nuevo objeto…": "New item…", "Objeto": "Item",
  "Cómo va": "How it's going", "Precio por mundo": "Price per world", "punto medio": "midpoint", "Punto medio": "Midpoint",
  "Venta más barata": "Cheapest sell offer", "Mejor compra": "Best buy offer", "Venta más barata (kk)": "Cheapest sell offer (kk)", "Mejor compra (kk)": "Best buy offer (kk)",
  "Media a compra (kk)": "Buy average (kk)", "Media a venta (kk)": "Sell average (kk)", "Media a compra / a venta": "Buy / sell average",
  "Media combinada de {0} días": "{0}-day combined average", "media {0} d {1}kk": "average {0} d {1}kk",
  "Tx {0} d (c + v)": "Tx {0} d (b + s)", "Tx {0} d a compra": "Tx {0} d buy", "Tx {0} d a venta": "Tx {0} d sell",
  "Ofertas de la última captura de cada mundo": "Offers from each world's latest screenshot",
  "Ofertas de compra": "Buy offers", "Ofertas de venta": "Sell offers",
  "Ofertas de venta (una por línea: precio en kk, xCantidad, fecha)": "Sell offers (one per line: price in kk, xQuantity, date)",
  "Ofertas de compra (una por línea: precio en kk, xCantidad, fecha)": "Buy offers (one per line: price in kk, xQuantity, date)",
  "Las fechas son el \"Ends At\" (resto {0} días para saber cuándo se pusieron)": "Dates are the \"Ends At\" (subtract {0} days to know when they were posted)",
  "Punto medio por mundo, con la proyección de Antica a -{0}% al mes": "Midpoint per world, with the Antica projection at -{0}% a month",
  "Proyección Antica (-{0}%/mes)": "Antica projection (-{0}%/month)", "-{0}%/mes": "-{0}%/month",
  "Ritmo de la proyección (% al mes)": "Projection rate (% a month)",
  "Si vuelve a bajar un {0}% al mes, desde el punto medio ({1}kk) o desde la mejor compra ({2}kk).": "If it drops {0}% a month again, from the midpoint ({1}kk) or from the best buy offer ({2}kk).",
  "Va según lo previsto · el camino daba {0}kk el {1}-dic": "On track · the path gave {0}kk on {1}-Dec",
  "Va {0} semanas por detrás (precio más alto de lo previsto) · el camino daba {1}kk el {2}-dic": "{0} weeks behind (price higher than expected) · the path gave {1}kk on {2}-Dec",
  "Va según lo previsto · el camino daba {0}kk el {1}-Dec": "On track · the path gave {0}kk on {1}-Dec",
  "Va {0} semanas por detrás (precio más alto de lo previsto) · el camino daba {1}kk el {2}-Dec": "{0} weeks behind (price higher than expected) · the path gave {1}kk on {2}-Dec",
  "Punto medio = (venta más barata + mejor compra) ÷ {0}. Media combinada = medias de {1} días ponderadas por transacciones. Ritmo = (nuevo ÷ viejo)^({2} ÷ días) − {3}, sobre la media combinada.": "Midpoint = (cheapest sell + best buy) ÷ {0}. Combined average = {1}-day averages weighted by transactions. Rate = (new ÷ old)^({2} ÷ days) − {3}, on the combined average.",
  "Añadir una captura": "Add a screenshot", "Mundo": "World", "Notas de la captura": "Screenshot notes", "Guardar captura": "Save screenshot",
  "parado": "stale", "venta {0}kk · compra {1}kk": "sell {0}kk · buy {1}kk", "desde {0}kk, -{1}%/mes": "from {0}kk, -{1}%/month",
  "punto medio · +{0}%": "midpoint · +{0}%", "punto medio · -{0}%": "midpoint · -{0}%",
  "{0} transacciones en {1} días, media ~{2}kk.": "{0} transactions in {1} days, average ~{2}kk.",
  "{0} visores a {1}kk sin vender.": "{0} visors at {1}kk unsold.",
  "Precio": "Price", "Cantidad": "Quantity", "Termina": "Ends", "Capturas": "Screenshots",

  // calculadoras
  "Las cuentas de los análisis, con tus números. Cada una enseña la fórmula. Los valores iniciales son los de Ed Snake en Gloom Pillars.": "The analyses' maths, with your numbers. Each one shows the formula. Starting values are Ed Snake's in Gloom Pillars.",
  "Cuánto vale un % de daño": "What a % of damage is worth", "Daño/h (M)": "Damage/h (M)", "% de daño": "% damage", "{0}% de {1}M/h =": "{0}% of {1}M/h =",
  "Moonsilver Battle Visor frente a Spiritthorn Helmet": "Moonsilver Battle Visor vs Spiritthorn Helmet",
  "Daño de spells/h (M)": "Spell damage/h (M)", "Lo que suma el visor (% de spells)": "What the visor adds (% of spells)", "Reflejo del Spiritthorn (k/h)": "Spiritthorn reflection (k/h)",
  "Visor: {0}% × {1}M =": "Visor: {0}% × {1}M =", ". Spiritthorn:": ". Spiritthorn:",
  "Gana el Spiritthorn.": "Spiritthorn wins.", "Gana el visor.": "The visor wins.",
  "El visor empieza a ganar con {0}M/h de daño de spells ({1}k ÷ {2}%).": "The visor starts winning at {0}M/h of spell damage ({1}k ÷ {2}%).",
  "Gema de mitigación o de elemento": "Mitigation or element gem", "Mitigación base B (%)": "Base mitigation B (%)", "Nivel de la gema": "Gem level",
  "Básica ({0}% / {1}%)": "Basic ({0}% / {1}%)", "Avanzada ({0}% / {1}%)": "Advanced ({0}% / {1}%)", "Superior ({0}% / {1}%)": "Superior ({0}% / {1}%)", "Máxima ({0}% / {1}%)": "Maximum ({0}% / {1}%)",
  "% del daño recibido de ese elemento": "% of damage taken from that element",
  "Mitigación: {0}% × {1}% =": "Mitigation: {0}% × {1}% =", "menos de todo el daño. Elemento: {0}% × {1}% =": "less of all damage. Element: {0}% × {1}% =",
  ". Empatan cuando ese elemento es el {0}% del daño ({1} × B).": ". They tie when that element is {0}% of the damage ({1} × B).",
  "Gana la de mitigación.": "Mitigation wins.", "Gana la de elemento.": "The element gem wins.",
  "Curas de knight según el shielding": "Knight heals by shielding", "Shielding": "Shielding", "Segundos entre curas": "Seconds between heals",
  "Cura estimada:": "Estimated heal:",
  "por cura ({0}–{1} + ~{2} × shielding). Con una cura cada {3} s: ~{4} de vida por segundo. +{5} de shielding ≈ +{6}–{7} por cura.": "per heal ({0}–{1} + ~{2} × shielding). With a heal every {3} s: ~{4} health per second. +{5} shielding ≈ +{6}–{7} per heal.",
  "Solo vale para la prueba del {0}-dic: EK nivel {1}, ML {2}, exura med ico. El peso del nivel y del ML no está medido.": "Only valid for the {0}-Dec test: EK level {1}, ML {2}, exura med ico. The weight of level and ML hasn't been measured.",
  "Exp de un team": "A team's exp", "Daño del team/h (M)": "Team damage/h (M)", "Vida media del bicho": "Average creature health", "Exp media del bicho": "Average creature exp",
  "Daño perdido (overkill, %)": "Damage lost (overkill, %)", "Bonus de party (%)": "Party bonus (%)",
  "{0} bichos/h": "{0} monsters/h", ". Exp raw por cabeza: {0} × {1} × {2} ÷ {3} =": ". Raw exp per head: {0} × {1} × {2} ÷ {3} =",
  "Leech en área": "Area leech", "Leech (%)": "Leech (%)", "Daño del ataque": "Attack damage",
  "de vida ({0}% de lo que daría un solo bicho).": "health ({0}% of what a single monster would give).",
  "Maná máximo": "Max mana", "Daño que sobra (el que te mataría)": "Surplus damage (the part that would kill you)",
  "de maná. El {0}% del maná máximo se cobra como mucho una vez cada {1} s.": "mana. The {0}% of max mana is charged at most once every {1} s.",
  "Armadura y armor penetration": "Armour and armour penetration", "Armadura media del bicho": "Average creature armour", "Armor penetration (%)": "Armour penetration (%)",
  "Casts físicos por hora": "Physical casts per hour",
  "Cada golpe físico pierde de media ~¾ de la armadura:": "Each physical hit loses ~¾ of the armour on average:",
  ". Con {0}% de penetración recuperas {1} por golpe, {2} por cast y": ". With {0}% penetration you get back {1} per hit, {2} per cast and",
  "Mejora (valor sobre el daño total de Ed)": "Upgrade (value on Ed's total damage)", "Valor": "Value",
  "Alpha Strike +{0}% (al máximo)": "Alpha Strike +{0}% (maxed)", "Daño a Magical +{0}% en Gloom Pillars": "Damage to Magical +{0}% in Gloom Pillars",
  "Daño de spells según skill +{0}%": "Spell damage from skill +{0}%", "Soulcutter +{0}% daño crítico": "Soulcutter +{0}% critical damage",
  "Soulcutter +{0}% de sword como daño de spells": "Soulcutter +{0}% of sword as spell damage", "Soulcutter +{0}% de crítico": "Soulcutter +{0}% critical chance",
  "Moonsilver Battle Visor (frente a nada)": "Moonsilver Battle Visor (vs nothing)",

  // bichos
  "Vida, exp, armadura y % de daño que reciben por elemento ({0} = normal, {1} = un {2}% más). Se usan para detectar charms ({3}% de la vida por el % del elemento) y en las calculadoras.": "Health, exp, armour and % of damage they take per element ({0} = normal, {1} = {2}% more). Used to detect charms ({3}% of health times the element's %) and in the calculators.",
  "Vida": "Health", "Armadura": "Armour", "Clase": "Class", "Físico %": "Physical %", "Fuego %": "Fire %", "Energía %": "Energy %", "Tierra %": "Earth %", "Hielo %": "Ice %", "Sagrado %": "Holy %", "Muerte %": "Death %",
  "La última fila es para añadir uno nuevo.": "The last row is for adding a new one.",

  // ajustes
  "Umbrales del análisis. Cambiarlos afecta a las sesiones que subas a partir de ahora; las ya guardadas no se recalculan.": "Analysis thresholds. Changing them affects sessions you upload from now on; saved ones aren't recalculated.",
  "Tu personaje": "Your character", "El dueño de tus Server Log. Se usa para reconocerte si la web duda.": "The owner of your Server Logs. Used to recognise you when the page isn't sure.",
  "Cooldown de los ataques (s)": "Attack cooldown (s)", "Para calcular el ritmo: con {0} s, el máximo es atacar el {1}% de los segundos.": "To work out rhythm: with {0} s, the most is attacking in {1}% of the seconds.",
  "Hueco máximo dentro de un combate (s)": "Longest gap within a fight (s)", "Si pasan más segundos sin daño, se considera que no está en combate.": "If more seconds pass with no damage, they're considered out of combat.",
  "Mucha vida perdida (% de la vida máxima)": "A lot of health missing (% of max health)", "Para Reacción. Si no se sabe la vida máxima, se usan {0}.": "For Reaction. If max health isn't known, {0} is used.",
  "Vida crítica (% de la vida máxima)": "Critical health (% of max health)", "Para Supervivencia (tiempo con más de media vida perdida).": "For Survival (time missing more than half health).",
  "Casi muerte (% de la vida perdida)": "Close call (% of health lost)", "Cuenta como casi muerte al pasar de este %.": "Counts as a close call when it goes past this %.",
  "Dureza de Supervivencia": "Survival strictness", "Con {0}, un apuro por hora deja la nota en ~{1} y seis por hora en ~{2}. Con poco log se suaviza.": "With {0}, one close call per hour leaves the grade at ~{1} and six per hour at ~{2}. With little log it's softened.",
  "Pausa que no cuenta como caza (s)": "Pause that doesn't count as hunting (s)",
  "Si el team pasa más de estos segundos sin pegar ni recibir un golpe (ciudad, AFK, depot), ese rato no cuenta para daño/h ni exp/h.": "If the team goes longer than this without dealing or taking a hit (city, AFK, depot), that time doesn't count for damage/h or exp/h.",
  "Hueco que separa partidas (s)": "Gap that splits hunts (s)", "Si el log no tiene nada durante más de estos segundos, lo siguiente es otra partida ({0} = {1} min).": "If the log has nothing for longer than this, what follows is another hunt ({0} = {1} min).",
  "Golpe máximo de reflejo": "Largest reflection hit", "Golpes iguales y repetidos por debajo de esto se cuentan como reflejo.": "Identical repeated hits below this count as reflection.",
  "Guardar ajustes": "Save settings",
  "Copia de seguridad": "Backup", "Todo lo guardado (personajes, sesiones, bichos, market y ajustes) en un JSON.": "Everything saved (characters, sessions, creatures, market and settings) in one JSON.",
  "Descargar copia": "Download backup", "Copiar al portapapeles": "Copy to clipboard", "Restaurar": "Restore", "Pega aquí una copia en JSON": "Paste a JSON backup here", "Restaurar copia": "Restore backup",
  "Cómo sacar los logs de Tibia": "How to get the logs from Tibia",
  "En el cliente, abre el canal Server Log y el Local Chat (con la hora activada en las opciones del chat, para que salgan los segundos).": "In the client, open the Server Log and Local Chat channels (with timestamps on in the chat options, so the seconds show).",
  "Clic derecho en la pestaña del canal → guardar el canal en un archivo. Cada guardado trae solo las últimas {0} líneas: en el Server Log, con {1} jugadores pegando, son unos {2} segundos; en el Local Chat, unos {3} minutos. Guarda varias veces durante la caza: el archivo va sumando los guardados y la web quita las líneas repetidas y separa los días.": "Right-click the channel tab → save the channel to a file. Each save holds only the last {0} lines: in the Server Log, with {1} players hitting, that's about {2} seconds; in the Local Chat, about {3} minutes. Save several times while hunting: the file keeps adding the saves, and the page removes the repeated lines and separates the days.",
  "El daño/h de toda la caza sale mejor del Party Hunt Analyser (pega su texto o una captura). Los logs sirven para las métricas de habilidad y el detalle de spells, sacados de los ratos guardados.": "Damage/h for the whole hunt comes out best from the Party Hunt Analyser (paste its text or a screenshot). Logs are for the skill metrics and the spell detail, taken from the saved stretches.",
  "En los analysers (Party Hunt, Hunt y XP), usa el botón de copiar al portapapeles y pega el texto en \"Subir\".": "In the analysers (Party Hunt, Hunt and XP), use the copy-to-clipboard button and paste the text in \"Upload\".",
  "Si un compañero te pasa su Server Log y su Local Chat, súbelos como otra subida y añádelos a la misma sesión.": "If a teammate sends you their Server Log and Local Chat, upload them separately and add them to the same session.",

  // explicación de la nota (versión en español: en inglés ya sale escrita en inglés)
  "Cómo funciona la nota": "How the score works",

  // sueltos
  "La puntuación mezcla Habilidad (cómo juegas, {0}%) y Rendimiento (daño por nivel frente a su vocación, {1}%).": "The score mixes Skill (how you play, {0}%) and Performance (damage per level against your vocation, {1}%).",
  "Toca un personaje para ver su ficha.": "Tap a character to see their page.",
  "Bichos golpeados": "Monsters hit", "Compra": "Buy", "Venta": "Sell", "Cura lanzada": "Heal cast", "Curas": "Heals", "Sus curas": "Their heals",
  "Demasiado rápida.": "Too fast.", "Media combinada": "Combined average", "Nuevo personaje": "New character", "Sin sesiones": "No sessions",
  "sin fuente": "no source", "Diamond arrows (munición)": "Diamond arrows (ammunition)",
  "{0} × {1} + {2}% de {3} =": "{0} × {1} + {2}% of {3} =",
  "Más del {0}% de la vida perdida": "More than {0}% of health lost",
  "Ataque": "Attack", "Borrar captura": "Delete screenshot", "Edad": "Age", "Exp ganada": "Exp gained", "Ficha": "Profile", "Hecha": "Made",
  "Sesión no encontrada": "Session not found", "Volver a sesiones": "Back to sessions", "Personaje no encontrado": "Character not found", "Volver a personajes": "Back to characters",
  "Tiempo real de caza (min)": "Real hunting time (min)", "Por ejemplo: {0}": "For example: {0}",
  "Lo que estuvisteis cazando de verdad, sin el rato antes de empezar ni el de después. Si lo pones, el daño, la curación y la exp por hora de los analysers se calculan con este tiempo.": "How long you actually hunted, without the time before starting or after. If you enter it, the analysers' damage, healing and exp per hour use this time.",
  "Poner tiempo real": "Set real time", "Cambiar tiempo real": "Change real time",
  "Pon los minutos de caza, entre {0} y {1}": "Enter the hunting minutes, between {0} and {1}",
  "Tiempo real guardado: valores por hora recalculados": "Real time saved: per-hour values recalculated",
  "curando al team": "healing the team",
  "Dureza de Supervivencia (base)": "Survival strictness (base)",
  "Cuanto más alta, más permisiva. La usa el paladin; el knight la multiplica por {0} (bloquea y es normal que pase apuros), el monk por {1} y los magos por {2} (casi nunca deberían pasarlos). Los apuros de un druid mientras cura al team cuentan un cuarto.": "Higher is more lenient. The paladin uses it as is; the knight multiplies it by {0} (blocking makes close calls normal), the monk by {1} and mages by {2} (they should hardly ever have them). A druid's close calls while healing the team count a quarter.",
  "Dureza de Supervivencia: Elite Knight": "Survival strictness: Elite Knight", "Dureza de Supervivencia: Exalted Monk": "Survival strictness: Exalted Monk",
  "Dureza de Supervivencia: Royal Paladin": "Survival strictness: Royal Paladin", "Dureza de Supervivencia: Master Sorcerer": "Survival strictness: Master Sorcerer", "Dureza de Supervivencia: Elder Druid": "Survival strictness: Elder Druid",
  "Cuanto más alta, más permisiva. Con {0}, seis apuros por hora dejan la nota en ~{1}: el knight bloquea y es normal que pase apuros.": "Higher is more lenient. With {0}, six close calls per hour leave the grade at ~{1}: the knight blocks, so close calls are normal.",
  "Con {0}, seis apuros por hora dejan la nota en ~{1}.": "With {0}, six close calls per hour leave the grade at ~{1}.",
  "Con {0}, un apuro por hora deja la nota en ~{1} y seis en ~{2}.": "With {0}, one close call per hour leaves the grade at ~{1} and six at ~{2}.",
  "Con {0}, seis apuros por hora dejan la nota en ~{1}: un mago casi nunca debería pasarlos.": "With {0}, six close calls per hour leave the grade at ~{1}: a mage should hardly ever have them.",
  "Con {0}, como el sorcerer; pero sus apuros mientras cura al team cuentan la mitad.": "With {0}, like the sorcerer; but close calls while healing the team count half.",
  "% de segundos con mucha vida perdida en los que se cura, penalizado si tarda más de {0} s. A un druid también le cuenta curar al team (exura sio a otro, curas en área).": "% of seconds missing a lot of health in which they heal, penalised if they take more than {0} s. For a druid, healing the team (exura sio on someone else, area heals) also counts.",
  "{0} × e^(−(apuros + {1}) ÷ (horas de combate + {2}) ÷ dureza de su vocación) × ({3} − % del tiempo con más de media vida perdida). Dos apuros a menos de {4} s son uno; los de un druid curando al team cuentan un cuarto.": "{0} × e^(−(close calls + {1}) ÷ (combat hours + {2}) ÷ their vocation's strictness) × ({3} − % of time missing more than half health). Two close calls less than {4} s apart count as one; a druid's while healing the team count a quarter.",
  "Historial": "History", "Lado": "Side", "Ninguno": "None", "Personas": "People", "Predicciones": "Predictions", "Previsto": "Expected", "Puesta": "Posted", "Todos": "All",

  // diciembre 2026: ranking, sesiones y herramientas nuevas
  "Herramientas": "Tools", "Mi team": "My team", "Todos los mundos": "All worlds", "Vista": "View", "Forma": "Form", "Min de log": "Min of log",
  "Daño/h de su última caza frente a su media": "Damage/h in their last hunt against their average",
  "La nota mide cómo juegas, no cuánto daño haces.": "The grade measures how you play, not how much damage you do.",
  "Hace falta al menos {0} min de combate con log para tenerla.": "It takes at least {0} min of combat with log to get one.",
  "Hace falta al menos {0} min {1} s de combate con log para tenerla.": "It takes at least {0} min {1} s of combat with log to get one.",
  "Todavía con poco log": "Not enough log yet",
  "Sin nota hasta tener {0} min de combate con log y métricas suficientes.": "No grade until they have {0} min of combat with log and enough metrics.",
  "{0} s de {1} min": "{0} s of {1} min", "{0} min {1} s de {2} min": "{0} min {1} s of {2} min", "{0} min de {1} min": "{0} min of {1} min",
  "habilidad provisional {0}": "provisional skill {0}", "Sin log con métricas": "No log with metrics",
  "Otros personajes": "Other characters", "Sin cazas que cuenten": "No hunts that count", "Fuera del ranking": "Out of the ranking",
  "Sin cazas que cuenten, o fuera del ranking (personajes de market, alts…).": "No hunts that count, or out of the ranking (market characters, alts…).",
  "Añadir un personaje a mano": "Add a character by hand",
  "Se crean solos al guardar una sesión; esto es para los que aún no salen en ninguna.": "They are created when a session is saved; this is for those not in any yet.",
  "Todavía no hay cazas. Sube logs en": "No hunts yet. Upload logs in", "Todavía no hay cazas con estos filtros. Sube logs en": "No hunts with these filters yet. Upload logs in",
  "Nadie tiene todavía {0} min de log.": "Nobody has {0} min of log yet.", "Nadie tiene todavía {0} min de log con estos filtros.": "Nobody has {0} min of log with these filters yet.",
  "tu log": "your log", "analyser": "analyser",
  "Exp ganada por día, semana y mes por tu team, tu guild y todos los mundos.": "Exp gained per day, week and month by your team, your guild and all worlds.",
  "Exp ganada ayer (entre los dos últimos server saves).": "Exp gained yesterday (between the last two server saves).",
  "Exp ganada en los últimos {0} días.": "Exp gained in the last {0} days.",
  "Buscar en la guild": "Search the guild", "Puesto en su mundo": "Rank in their world", "Nadie con ese nombre.": "Nobody with that name.",
  "Tus personajes van marcados.": "Your characters are highlighted.",
  "Ninguno de tus personajes sale en el top {0} de su mundo.": "None of your characters is in the top {0} of their world.",
  "Cada día, después del server save, se descargan de tibia.com (a través de TibiaData) los highscores de experiencia de todos los mundos: el top {0} general de cada mundo, y la lista de miembros de tu guild.": "Every day, after the server save, the experience highscores of every world are downloaded from tibia.com (through TibiaData): the overall top {0} of each world, and your guild's member list.",
  "La exp ganada es la diferencia con el día anterior.": "Exp gained is the difference from the day before.",
  "Quien no esté en el top {0} de su mundo no sale (GuildStats mira el top {1} de cada vocación, así que llega a más personajes de nivel bajo); quien muere puede tener días negativos, y en {2} y {3} días cuenta la exp neta.": "Anyone outside their world's top {0} doesn't show (GuildStats looks at the top {1} of each vocation, so it reaches more low-level characters); a character who dies can have negative days, and {2} and {3} days count net exp.",
  "En \"Todos los mundos\" se guardan los {0} mejores de cada vocación por mundo y periodo.": "In \"All worlds\" the best {0} of each vocation per world and period are kept.",
  "Arrastra los .txt del Server Log y del Local Chat, o pega el texto de los analysers (botón de copiar del cliente).": "Drag in the Server Log and Local Chat .txt files, or paste the analysers' text (the client's copy button).",
  "La web detecta qué es cada cosa.": "The page works out what each one is.",
  "Los logs se guardan comprimidos con la sesión, para poder recalcularla si cambia el método o los ajustes.": "The logs are stored compressed with the session, so it can be recalculated if the method or the settings change.",
  "Al acabar la caza, copia el Party Hunt Analyser y pégalo aquí: es lo único que cubre la caza entera, así que de él salen el daño/h, la curación/h y el profit.": "When the hunt ends, copy the Party Hunt Analyser and paste it here: it is the only thing that covers the whole hunt, so damage/h, healing/h and profit come from it.",
  "Los logs sirven para las métricas de habilidad y el detalle de spells.": "The logs are for the skill metrics and the spell detail.",
  "En los analysers (Party Hunt, Hunt y XP), usa el botón de copiar al portapapeles y pega el texto aquí.": "In the analysers (Party Hunt, Hunt and XP), use the copy-to-clipboard button and paste the text here.",
  "Tipo": "Type", "Boss": "Boss", "Prueba": "Test", "Archivo": "Archive",
  "Boss y pruebas se guardan, pero no cuentan en el ranking.": "Bosses and tests are saved, but do not count in the ranking.",
  "Falta el Party Hunt Analyser de esta caza.": "The Party Hunt Analyser for this hunt is missing.",
  "Sin él, el daño/h sale de ratos de ~{0} s de Server Log y el de tus compañeros puede salir bajo.": "Without it, damage/h comes from ~{0} s stretches of Server Log and your teammates' can come out low.",
  "Si lo tienes, pégalo arriba.": "If you have it, paste it above.",
  "Los logs son muy grandes para guardarlos: la sesión se guarda sin ellos": "The logs are too big to store: the session is saved without them",
  "No se pudieron guardar los logs en bruto: la sesión se guarda sin ellos": "The raw logs could not be stored: the session is saved without them",
  "{0} sesiones guardadas, {1} de ellas cazas que cuentan en el ranking.": "{0} sessions saved, {1} of them hunts that count in the ranking.",
  "Toca una para ver el informe.": "Tap one to see the report.",
  "Profit por hora del team": "Team profit per hour", "Profit/h": "Profit/h", "Exp/h por persona": "Exp/h per person",
  "Sale del balance del Party Hunt Analyser (o de tu Hunt Analyser) dividido por la duración.": "It comes from the balance of the Party Hunt Analyser (or your Hunt Analyser) divided by the duration.",
  "Para tener la evolución, pega el analyser al acabar cada caza.": "To see how it changes, paste the analyser at the end of every hunt.",
  "Exp/h: raw, del XP o Hunt Analyser (en party es la misma para todos).": "Exp/h: raw, from the XP or Hunt Analyser (in a party it is the same for everyone).",
  "* = con bonus (prey, boosts), sacada del Server Log.": "* = with bonus (prey, boosts), taken from the Server Log.",
  "del team": "team's", "tuyo, del Hunt Analyser": "yours, from the Hunt Analyser",
  "Exp raw/h por persona": "Raw exp/h per person", "XP o Hunt Analyser": "XP or Hunt Analyser", "del Server Log (prey, boosts…)": "from the Server Log (prey, boosts…)",
  "Tipo de sesión": "Session type", "Cuenta en el ranking.": "Counts in the ranking.", "Se guarda, pero no cuenta en el ranking.": "Saved, but does not count in the ranking.",
  "Datos viejos o repetidos: se guardan, pero no cuentan.": "Old or repeated data: saved, but they do not count.",
  "Tu Server Log frente al Party Hunt Analyser": "Your Server Log against the Party Hunt Analyser",
  "El analyser cubre la caza entera; el log, solo los ratos guardados.": "The analyser covers the whole hunt; the log, only the saved stretches.",
  "Si a tus compañeros les sale mucho menos en el log que a ti, es que no todas sus líneas de daño llegan a tu Server Log.": "If your teammates come out much lower in the log than you, not all their damage lines reach your Server Log.",
  "Daño/h en el log": "Damage/h in the log", "En el analyser": "In the analyser", "% del team en el log": "% of the team in the log",
  "sus líneas en tu log": "their lines in your log", "tu propio log": "your own log",
  "Logs": "Logs", "Recalcular esta sesión": "Recalculate this session", "Recalculando…": "Recalculating…",
  "Esta sesión se guardó sin los logs en bruto, así que no se puede recalcular.": "This session was saved without the raw logs, so it can't be recalculated.",
  "Si vuelves a subir sus logs, se guardan con ella.": "If you upload its logs again, they are saved with it.",
  "Tipo guardado": "Type saved", "Sesión recalculada": "Session recalculated",
  "Volver al ranking": "Back to the ranking", "← Ranking": "← Ranking",
  "de combate con métricas, en cazas": "of combat with metrics, in hunts", "hacen falta {0} cazas comparables": "{0} comparable hunts needed",
  "Métricas (media de sus cazas)": "Metrics (average of their hunts)", "Las líneas rojas son cambios de equipo.": "The red lines are gear changes.",
  "Cambios de equipo": "Gear changes",
  "Apunta cuándo cambias algo (arma, perk, set) y la web compara el daño/h de antes y de después, en su caza más habitual y con la misma fuente.": "Note down when you change something (weapon, perk, set) and the page compares damage/h before and after, in their most usual hunt and from the same source.",
  "Sin cambios apuntados.": "No changes noted.", "Qué cambia": "What changes", "Mejora esperada (% del daño, opcional)": "Expected gain (% of damage, optional)",
  "Crypt Slicer en vez de Soulcutter": "Crypt Slicer instead of Soulcutter", "Apuntar cambio": "Note change", "Cambio apuntado": "Change noted", "Cambio quitado": "Change removed",
  "Quitar este cambio": "Remove this change", "Log": "Log",
  "¿Vale la pena frente al Spiritthorn Helmet?": "Is it worth it against the Spiritthorn Helmet?", "Valores iniciales de Ed Snake en Gloom Pillars.": "Starting values are Ed Snake's in Gloom Pillars.",
  "Las cuentas de los análisis, con tus números.": "The analyses' sums, with your numbers.", "Cada una enseña la fórmula.": "Each one shows its formula.",
  "Los valores iniciales son los de Ed Snake en Gloom Pillars.": "The starting values are Ed Snake's in Gloom Pillars.",
  "Lo del visor frente al Spiritthorn está en su página del Market.": "The visor against the Spiritthorn is on its Market page.",
  "Para ver si una mejora se cumple de verdad, apúntala en \"Cambios de equipo\" de la ficha del personaje: la web compara el daño/h de antes y de después.": "To check whether a gain really happens, note it under \"Gear changes\" on the character's page: the page compares damage/h before and after.",
  "Umbrales del análisis.": "Analysis thresholds.",
  "Al guardarlos, las sesiones con logs guardados se pueden recalcular abajo; las demás se quedan como se calcularon.": "Once saved, sessions with stored logs can be recalculated below; the rest stay as they were calculated.",
  "Log mínimo para tener nota (s)": "Minimum log to get a grade (s)", "Segundos de combate con log, sumando todas sus cazas.": "Seconds of combat with log, adding up all their hunts.",
  "Con menos, sale en \"Todavía con poco log\" ({0} = {1} min).": "With less, they show under \"Not enough log yet\" ({0} = {1} min).",
  "Pesos de la nota": "Grade weights", "Cuánto cuenta cada métrica en la nota.": "How much each metric counts in the grade.",
  "Se guardan para todos los que vean la web.": "They are saved for everyone who sees the page.",
  "Recalcular sesiones": "Recalculate sessions", "Recalcular todas": "Recalculate all", "Recalculando {0} de {1}…": "Recalculating {0} of {1}…",
  "{0} de {1} sesiones tienen los logs guardados y se pueden rehacer con el método y los ajustes de ahora.": "{0} of {1} sessions have their logs stored and can be redone with the current method and settings.",
  "Ninguna sesión tiene todavía los logs guardados: se guardan con las que subas a partir de ahora.": "No session has its logs stored yet: they are stored with the ones you upload from now on.",
  "{0} sesiones recalculadas": "{0} sessions recalculated", "{0} con error": "{0} with errors",
  "Daño de tus compañeros en tu Server Log": "Your teammates' damage in your Server Log",
  "Todavía no hay ninguna caza con el Server Log y el Party Hunt Analyser a la vez.": "There is no hunt yet with both the Server Log and the Party Hunt Analyser.",
  "Cuando subas las dos cosas de la misma caza, aquí sale cuánto del daño de cada uno llega a tu log.": "When you upload both from the same hunt, this shows how much of each player's damage reaches your log.",
  "Analyser": "Analyser", "Log ÷ analyser": "Log ÷ analyser", "tú": "you",
  "Todo lo guardado (personajes, sesiones, logs en bruto, bichos, market y ajustes) en un JSON.": "Everything saved (characters, sessions, raw logs, creatures, market and settings) in one JSON."
};

// textos con nombres o datos dentro
const PER = s => s.replace('ayer (entre los dos últimos server saves)', 'yesterday (between the last two server saves)').replace(/en los últimos (\{\d+\}) días/, 'in the last $1 days');
const R = [
  [/^(.+) en esta caza$/, '$1 in this hunt'],
  [/^(.+) va primero con \{0\}\.$/, '$1 is first with {0}.'],
  [/^Más flojo: (.+)$/, (m, a) => 'Weakest: ' + a.split(' · ').map(p => { const q = p.match(/^(.+?) (\{\d+\})$/); return q ? (seg(q[1]) || q[1]) + ' ' + q[2] : p; }).join(' · ')],
  [/^Daño\/h (\S+) \((.+)\)$/, (m, a, b) => `Damage/h ${a} (${seg(b) || b})`],
  [/^(.+) de log, faltan métricas$/, '$1 of log, metrics missing'],
  [/^Datos del (.+), tras el server save\.$/, 'Data from $1, after the server save.'],
  [/^Tus personajes del ranking de habilidad, con lo que han ganado (.+)\.$/, (m, a) => 'Your characters from the skill ranking, with what they gained ' + PER(a) + '.'],
  [/^\{0\} de \{1\} miembros salen en el top \{2\} de (.+); el resto no aparece en los highscores\.$/, '{0} of {1} members are in the top {2} of $1; the rest do not appear in the highscores.'],
  [/^Entre todos han ganado (\S+) (.+)\.$/, (m, a, b) => `Together they gained ${a} ${PER(b)}.`],
  [/^No salen en el top \{0\} de su mundo: (.+)\.$/, 'Not in the top {0} of their world: $1.'],
  [/^La vista de (.+) sale a partir del próximo volcado diario \(después del server save\)\.$/, 'The $1 view appears from the next daily download (after the server save).'],
  [/^Solo una caza tiene profit: (.+)$/, (m, a) => 'Only one hunt has profit: ' + a.replace(' por persona', ' per person')],
  [/^(\S+)\/h por persona$/, '$1/h per person'],
  [/^(.+) en combate$/, '$1 in combat'],
  [/^provisional: (.+) de (.+) de log$/, 'provisional: $1 of $2 of log'],
  [/^de (Party Hunt Analyser|Server Log|Hunt Analyser|otra fuente)$/, (m, a) => 'from ' + (a === 'otra fuente' ? 'another source' : 'the ' + a)],
  [/^(.+) frente a su media de \{(\d+)\} (cazas?) antes$/, (m, a, n, c) => `${a} against their average of {${n}} earlier ${c === 'caza' ? 'hunt' : 'hunts'}`],
  [/^No se pudo recalcular: (.+)$/, 'Could not recalculate: $1'],
  [/^(\{0\}(?: min(?: \{1\} s)?| s)|\{0\}:\{1\} h) de log$/, '$1 of log'],
  [/^(.+) va primero con \{0\} puntos\.$/, '$1 is first with {0} points.'],
  [/^Sacado de las líneas de (.+) que salen en el Server Log de otro jugador\.$/, "Taken from $1's lines in another player's Server Log."],
  [/^Guardar (.+)$/, 'Save $1'],
  [/^De ([A-Z][A-Za-z' ]+)$/, 'From $1'],
  [/^Otra caza: (.+)$/, 'Other hunt: $1'],
  [/^(.+) \(poco log\)$/, (m, a) => (seg(a) || a) + ' (little log)'],
  [/^(\{0\}-\w+: .+?) → real (\{\d+\})kk, por (debajo|encima)$/, (m, a, b, c) => `${a} → actual ${b}kk, ${c === 'debajo' ? 'below' : 'above'}`],
  [/^¿Borrar a (.+)\?$/, 'Delete $1?'],
  [/^No se pudo leer (.+)$/, 'Could not read $1'],
  [/^No se pudo guardar: (.+)$/, 'Could not save: $1'],
  [/^La base de datos no responde \((.+)\)$/, 'The database is not answering ($1)'],
  [/^(.+) · nivel \{0\}(.*)$/, '$1 · level {0}$2'],
  [/^Pociones: (.+)$/, (m, a) => 'Potions: ' + a.replace(/poción de vida/g, 'health potion')]
];

const NUMRX = /\d+(?:[.,]\d+)*/g;
const LETTERS = /[a-záéíóúñü]{2}/i;
function norm(t) {
  const nums = [];
  const k = t.replace(/\s+/g, ' ').trim().replace(NUMRX, m => '{' + (nums.push(m) - 1) + '}');
  return { k, nums };
}
const fill = (en, nums) => en.replace(/\{(\d+)\}/g, (m, i) => (nums[+i] != null ? nums[+i] : m));
const has = k => Object.prototype.hasOwnProperty.call(D, k);
// busca un trozo (con sus números ya cambiados por {n}): lo renumera desde {0}, lo traduce y vuelve a su numeración
function look(kseg) {
  if (!LETTERS.test(kseg.replace(/\{\d+\}/g, ''))) return null;
  const map = [];
  const lk = kseg.replace(/\{(\d+)\}/g, (m, g) => '{' + (map.push(g) - 1) + '}');
  let out = null;
  if (has(lk)) out = D[lk];
  else for (const [rx, rep] of R) if (rx.test(lk)) { out = lk.replace(rx, rep); break; }
  if (out == null) return null;
  return out.replace(/\{(\d+)\}/g, (m, i) => (map[+i] != null ? '{' + map[+i] + '}' : m));
}
// entero → por frases → por trozos con " · " → por trozos con " + "
function trK(k) {
  const w = look(k);
  if (w != null) return w;
  let changed = false;
  const one = q => { const c = look(q); if (c != null) { changed = true; return c; } return q; };
  const out = k.split(/(?<=[.!?])\s+/).map(sn => {
    const a = look(sn);
    if (a != null) { changed = true; return a; }
    return sn.split(' · ').map(p => {
      const b = look(p);
      if (b != null) { changed = true; return b; }
      return p.indexOf(' + ') < 0 ? p : p.split(' + ').map(one).join(' + ');
    }).join(' · ');
  });
  return changed ? out.join(' ') : null;
}
function seg(t) { return trK(t); }
function tr(text) {
  if (!LETTERS.test(text)) return text;
  const lead = text.match(/^\s*/)[0], trail = text.match(/\s*$/)[0];
  const { k, nums } = norm(text);
  const t = trK(k);
  return t == null ? text : lead + fill(t, nums) + trail;
}

const ORIG = new WeakMap(), AORIG = new WeakMap();
const SKIP = new Set(['SCRIPT', 'STYLE', 'PRE', 'TEXTAREA', 'CODE']);
const ATTRS = ['title', 'placeholder', 'aria-label'];
let on = false;
const skipped = el => { for (let p = el; p; p = p.parentElement) if (SKIP.has(p.tagName) || (p.hasAttribute && p.hasAttribute('data-noi18n'))) return true; return false; };
function doText(n) {
  const v = n.nodeValue, t = tr(v);
  if (t === v) return;
  const par = n.parentElement;
  // una opción sin value usa su texto como valor: se fija antes de traducirlo
  if (par && par.tagName === 'OPTION' && !par.hasAttribute('value')) par.setAttribute('value', v.trim());
  if (!ORIG.has(n)) ORIG.set(n, v);
  n.nodeValue = t;
}
function doAttrs(el) {
  for (const a of ATTRS) {
    const v = el.getAttribute(a);
    if (!v) continue;
    const t = tr(v);
    if (t === v) continue;
    const o = AORIG.get(el) || {};
    if (!(a in o)) o[a] = v;
    AORIG.set(el, o);
    el.setAttribute(a, t);
  }
}
function apply(root) {
  if (!root) return;
  if (root.nodeType === 3) { if (!skipped(root.parentElement)) doText(root); return; }
  if (root.nodeType !== 1) return;
  if (skipped(root)) { if (SKIP.has(root.tagName)) doAttrs(root); return; }
  doAttrs(root);
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, {
    acceptNode: n => {
      if (n.nodeType === 1 && (SKIP.has(n.tagName) || n.hasAttribute('data-noi18n'))) { if (SKIP.has(n.tagName)) doAttrs(n); return NodeFilter.FILTER_REJECT; }
      return NodeFilter.FILTER_ACCEPT;
    }
  });
  let n;
  while ((n = w.nextNode())) { if (n.nodeType === 3) doText(n); else doAttrs(n); }
}
function restore(root) {
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  let n;
  while ((n = w.nextNode())) {
    if (n.nodeType === 3) { if (ORIG.has(n)) { n.nodeValue = ORIG.get(n); ORIG.delete(n); } }
    else if (AORIG.has(n)) { const o = AORIG.get(n); for (const a in o) n.setAttribute(a, o[a]); AORIG.delete(n); }
  }
}
const obs = new MutationObserver(muts => {
  if (!on) return;
  for (const m of muts) {
    if (m.type === 'characterData') { if (!skipped(m.target.parentElement)) doText(m.target); }
    else if (m.type === 'attributes') { if (ATTRS.includes(m.attributeName) && !AORIG.has(m.target)) doAttrs(m.target); }
    else m.addedNodes.forEach(apply);
  }
});
function start() { obs.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS }); }
function set(lang) {
  on = lang === 'en';
  document.documentElement.lang = on ? 'en' : 'es';
  if (on) apply(document.body); else restore(document.body);
}
if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);

G.TL_I18N = { set, tr, apply, restore, D, R };
})(typeof window !== 'undefined' ? window : globalThis);
