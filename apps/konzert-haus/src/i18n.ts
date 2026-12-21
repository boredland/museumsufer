import {
  type Locale as CoreLocale,
  cityMeta,
  detectLocale as coreDetect,
  DEFAULT_CITY,
  dateLocale,
  localizeCityText,
} from "@museumsufer/core";

export type Locale = Extract<CoreLocale, "de" | "en" | "fr" | "es">;
export const SUPPORTED_LOCALES: Locale[] = ["de", "en", "fr", "es"];
export const DEFAULT_LOCALE: Locale = "de";

export function detectLocale(request: Request): Locale {
  return coreDetect(request, SUPPORTED_LOCALES, DEFAULT_LOCALE);
}

export { dateLocale };

export interface Translations {
  tagline: string;
  genre: string;
  genreAll: string;
  genreClassical: string;
  genreJazz: string;
  genreSacred: string;
  genreWorld: string;
  genreExperimental: string;
  genreChamber: string;
  genrePop: string;
  dateStripLabel: string;
  todayProgrammeTitle: string;
  emptyTitle: string;
  /** Italic score direction above the empty-day message. */
  emptyDirection: string;
  emptyTodayAfterPast: string;
  emptyHint: string;
  pastNote: (n: number) => string;
  castLabel: string;
  empty: string;
  ticketsAction: string;
  freeEntry: string;
  toCalendar: string;
  reportConcert: string;
  themeToggle: string;
  weekOverview: string;
  reportProblem: string;
  imprint: string;
  digestKicker: string;
  digestCueText: string;
  digestTitle: string;
  digestIntro: string;
  digestIosHint: string;
  digestUnsupported: string;
  digestUnsubAll: string;
  /** Button label after the user has an existing subscription — saving changes. */
  digestSave: string;
  /** Button label when no schedule is checked but the user is subscribed — confirm unsubscribe. */
  digestUnsubscribeBtn: string;
  /** Long error shown when the browser refused notification permission. */
  digestPermissionDenied: string;
  digestSubscribe: string;
  digestSchedules: string;
  digestMorning: string;
  digestAfternoon: string;
  digestSunday: string;
  digestMorningSub: string;
  digestAfternoonSub: string;
  digestSundaySub: string;
  digestFilterLabel: string;
  digestFilterHint: string;
  digestSaving: string;
  digestSaved: string;
  digestUnsubscribing: string;
  digestUnsubscribed: string;
  digestError: string;
  digestClose: string;
  contactTitle: string;
  /** Body paragraph shown beneath the contact-dialog title. */
  contactBody: string;
  /** Localised category-select label (Kategorie / Category / Catégorie). */
  contactCategoryLabel: string;
  /** Placeholder shown in the e-mail input. */
  contactEmailPlaceholder: string;
  contactIntro: string;
  contactCategoryGeneral: string;
  contactCategoryConcert: string;
  contactCategoryVenue: string;
  contactCategoryBrowser: string;
  contactRegarding: string;
  contactMessage: string;
  contactEmail: string;
  contactSend: string;
  contactSending: string;
  contactSent: string;
  contactErr: string;
  homeTitle: string;
  homeDescription: string;
  // Venue + genre pages
  endTimePrefix: string;
  venueKicker: string;
  genreKicker: string;
  emptyGenre: (genre: string) => string;
  emptyVenue: string;
  icalSubscribe: string;
  jsonLink: string;
  websiteLink: string;
  venueDescription: (venue: string, count: number) => string;
  genreDescription: (genre: string, count: number) => string;
  // a11y
  langSwitchAria: string;
  // Cross-app suggestion strap (theater + museum)
  siblingTemplate: string;
  siblingTheaterLabel: string;
  siblingMuseumLabel: string;
  siblingLehrLabel: string;
  siblingCinemaLabel: string;
  // Ask AI
  askAiLabel: string;
  askAiPrompt: (date: string) => string;
  askAiPromptVenue: (venue: string) => string;
  askAiPromptGenre: (genre: string) => string;
  askAiAria: string;
  // Page-type labels used by breadcrumbs + venue/genre meta
  spielortIndexTitle: string;
  genreIndexTitle: string;
  // FAQ
  faqKicker: string;
  faqItems: { q: string; a: string }[];
}

const de: Translations = {
  tagline: "Was heute in Frankfurt und Umgebung erklingt.",
  genre: "Genre",
  genreAll: "Alle",
  genreClassical: "Klassik",
  genreJazz: "Jazz",
  genreSacred: "Kirchenmusik",
  genreWorld: "Weltmusik",
  genreExperimental: "Neue Musik",
  genreChamber: "Kammermusik",
  genrePop: "Rock & Pop",
  dateStripLabel: "Konzerttage",
  todayProgrammeTitle: "Heutige Konzerte",
  emptyTitle: "Heute keine Konzerte gemeldet.",
  emptyDirection: "Generalpause",
  emptyTodayAfterPast: "Heute keine kommenden Konzerte mehr.",
  emptyHint: "Schau morgen wieder vorbei oder wechsle das Datum oben.",
  pastNote: (n) => `${n} Konzert${n === 1 ? "" : "e"} heute bereits begonnen — verborgen.`,
  castLabel: "Mit",
  empty: "Schau morgen wieder vorbei oder wechsle das Datum oben.",
  ticketsAction: "Karten",
  freeEntry: "Eintritt frei",
  toCalendar: "Zum Kalender",
  reportConcert: "Fehler bei diesem Konzert melden",
  themeToggle: "Farbthema wechseln",
  weekOverview: "Wochenüberblick",
  reportProblem: "Problem melden",
  imprint: "Impressum",
  digestKicker: "Push-Digest",
  digestCueText: "Erfahre morgens, was heute klingt.",
  digestTitle: "Konzerte abonnieren",
  digestIntro: "Push-Nachrichten direkt aufs Gerät — keine E-Mail, kein Konto. Jederzeit abbestellbar.",
  digestIosHint:
    "<strong>iPhone:</strong> Tippe »Teilen« und »Zum Home-Bildschirm hinzufügen«. Öffne dann über das App-Icon — erst dann sind Push-Nachrichten möglich.",
  digestUnsupported:
    "Dein Browser unterstützt keine Push-Nachrichten. Probier es in Safari (macOS), Chrome, Firefox oder Edge.",
  digestUnsubAll: "Alle abbestellen",
  digestSave: "Speichern",
  digestUnsubscribeBtn: "Abbestellen",
  digestPermissionDenied: "Benachrichtigungen wurden blockiert. Erlaube sie in den Browser-Einstellungen.",
  digestSubscribe: "Push abonnieren",
  digestSchedules: "Digest-Zeitpunkte",
  digestMorning: "Jeden Morgen",
  digestAfternoon: "Jeden Nachmittag",
  digestSunday: "Sonntag-Digest",
  digestMorningSub: "Programm für den heutigen Tag.",
  digestAfternoonSub: "Was heute Abend noch läuft.",
  digestSundaySub: "Wochenüberblick — die kommende Woche.",
  digestFilterLabel: "Genres einschränken",
  digestFilterHint: "leer = alle",
  digestSaving: "Wird gespeichert…",
  digestSaved: "Gespeichert.",
  digestUnsubscribing: "Wird abbestellt…",
  digestUnsubscribed: "Abbestellt.",
  digestError: "Speichern fehlgeschlagen.",
  digestClose: "Schließen",
  contactTitle: "Feedback & Korrekturen",
  contactBody: "Falsche Zeit, fehlendes Konzert, Tippfehler? Wir freuen uns über jeden Hinweis.",
  contactCategoryLabel: "Kategorie",
  contactEmailPlaceholder: "dein@email.de",
  contactIntro: "Was stimmt nicht?",
  contactCategoryGeneral: "Allgemein — Feedback / Funktionen",
  contactCategoryConcert: "Konzert — falsche Daten",
  contactCategoryVenue: "Spielort — fehlt oder Korrektur",
  contactCategoryBrowser: "Browser",
  contactRegarding: "Betrifft",
  contactMessage: "Nachricht",
  contactEmail: "E-Mail (optional, für Rückfragen)",
  contactSend: "Senden",
  contactSending: "Wird gesendet…",
  contactSent: "Vielen Dank — wir sehen es uns an.",
  contactErr: "Senden fehlgeschlagen.",
  homeTitle: "frankfurt.konzert.haus — Konzerte heute in Frankfurt am Main",
  homeDescription:
    "Klassik, Jazz, Kammermusik, Kirchenmusik und Neue Musik — täglich aktualisiertes Programm aus Frankfurt und der Rhein-Main-Region.",
  endTimePrefix: "bis",
  venueKicker: "Spielort",
  genreKicker: "Genre",
  emptyGenre: (genre) => `Aktuell keine angekündigten ${genre}-Konzerte.`,
  emptyVenue: "Noch kein angekündigtes Programm.",
  icalSubscribe: "iCal abonnieren",
  jsonLink: "JSON",
  websiteLink: "Website",
  venueDescription: (venue, count) =>
    `Konzerte bei ${venue}. ${count} Termin${count === 1 ? "" : "e"} in den nächsten 60 Tagen.`,
  genreDescription: (genre, count) =>
    `${genre}-Konzerte in Frankfurt und Umgebung. ${count} Termin${count === 1 ? "" : "e"} in den nächsten 60 Tagen.`,
  langSwitchAria: "Sprache",
  siblingTemplate: "Nichts dabei? Vielleicht stattdessen ein {first}, ein {second}, ein {third} oder ein {fourth}?",
  siblingTheaterLabel: "Theaterstück",
  siblingMuseumLabel: "Museumsbesuch",
  siblingLehrLabel: "Vortrag",
  siblingCinemaLabel: "Kinobesuch",
  askAiLabel: "Frag eine KI",
  askAiPrompt: (date) =>
    `Was wird am ${date} in Frankfurt und Umgebung gespielt? Quelle: https://frankfurt.konzert.haus`,
  askAiPromptVenue: (venue) =>
    `Was läuft in den nächsten Wochen im ${venue} in Frankfurt? Bitte nach Konzerten gruppieren. Quelle: https://frankfurt.konzert.haus`,
  askAiPromptGenre: (genre) =>
    `Welche ${genre}-Konzerte stehen in Frankfurt und der Rhein-Main-Region demnächst an? Quelle: https://frankfurt.konzert.haus`,
  askAiAria: "Frag eine KI nach dem heutigen Konzertprogramm",
  spielortIndexTitle: "Spielorte",
  genreIndexTitle: "Genres",
  faqKicker: "Häufige Fragen",
  faqItems: [
    {
      q: "Welche Spielorte sind hier vertreten?",
      a: "Aktuell {n} Häuser und Reihen in Frankfurt und Umgebung: {venues}.",
    },
    {
      q: "Wie aktuell ist das Programm?",
      a: "Die Daten werden stündlich zwischen 09 und 21 Uhr direkt von den Webseiten der Häuser abgerufen. Absagen, Ausverkauft-Hinweise oder Programmänderungen erscheinen in der Regel innerhalb einer Stunde.",
    },
    {
      q: "Kann ich hier Karten kaufen?",
      a: "Nein — die Tickets-Schaltfläche an jedem Konzert führt direkt auf die Buchungsseite des jeweiligen Hauses oder Vorverkäufers. Diese Seite verkauft selbst keine Karten und nimmt keine Provision.",
    },
    {
      q: "Welche Genres werden abgedeckt?",
      a: "Klassik, Jazz, Kammermusik, Kirchenmusik, Weltmusik und Neue Musik. Dazu Rock und Pop aus Clubs und Kulturzentren wie Schlachthof Wiesbaden, Karlstorbahnhof oder Garage Saarbrücken — große Arenen und Schlager bewusst nicht, dafür gibt es bessere Plattformen.",
    },
    {
      q: "Was passiert mit Konzerten, die schon angefangen haben?",
      a: "Auf der heutigen Ansicht werden Konzerte 30 Minuten nach Beginn ausgeblendet, damit nur noch erreichbare Termine sichtbar sind. Eine kleine Notiz unter der Liste zeigt, wie viele bereits gestartet sind.",
    },
    {
      q: "Warum diese Seite?",
      a: "Frankfurt hat eine außergewöhnliche Dichte an klassischen und improvisierten Konzerten, aber kein gemeinsames Programmheft. Diese Seite legt alle Häuser auf eine durchsuchbare Tagesansicht — ein Konzertkalender für die ganze Stadt.",
    },
    {
      q: "Wie funktionieren die Push-Mitteilungen?",
      a: "Push-Mitteilungen lassen sich über die »Push-Digest«-Schaltfläche oder den Link im Footer abonnieren. Drei Zeitfenster stehen zur Wahl: morgens (07:00 Uhr), nachmittags (16:00 Uhr) und ein wöchentlicher Sonntagsüberblick (09:00 Uhr). Optional lassen sich die Mitteilungen auf bestimmte Genres einschränken. Die Anmeldung ist anonym — kein Konto, keine E-Mail — und jederzeit kündbar. Auf iOS muss die Seite vorher als Web-App zum Home-Bildschirm hinzugefügt werden.",
    },
  ],
};

const en: Translations = {
  tagline: "What's playing tonight in Frankfurt and around.",
  genre: "Genre",
  genreAll: "All",
  genreClassical: "Classical",
  genreJazz: "Jazz",
  genreSacred: "Sacred music",
  genreWorld: "World music",
  genreExperimental: "New music",
  genreChamber: "Chamber",
  genrePop: "Rock & pop",
  dateStripLabel: "Concert days",
  todayProgrammeTitle: "Tonight's concerts",
  emptyTitle: "No concerts announced today.",
  emptyDirection: "Grand pause",
  emptyTodayAfterPast: "No more upcoming concerts today.",
  emptyHint: "Check back tomorrow or change the date above.",
  pastNote: (n) => `${n} concert${n === 1 ? "" : "s"} already started today — hidden.`,
  castLabel: "With",
  empty: "Check back tomorrow or change the date above.",
  ticketsAction: "Tickets",
  freeEntry: "Free entry",
  toCalendar: "Add to calendar",
  reportConcert: "Report an issue with this concert",
  themeToggle: "Toggle colour theme",
  weekOverview: "Weekly overview",
  reportProblem: "Report a problem",
  imprint: "Imprint",
  digestKicker: "Push digest",
  digestCueText: "Wake up to what's on tonight.",
  digestTitle: "Subscribe to concerts",
  digestIntro: "Push notifications straight to your device — no email, no account. Cancel any time.",
  digestIosHint:
    '<strong>iPhone:</strong> Tap "Share" and "Add to Home Screen". Then open from the app icon — only then can push notifications work.',
  digestUnsupported: "Your browser doesn't support push notifications. Try Safari (macOS), Chrome, Firefox or Edge.",
  digestUnsubAll: "Unsubscribe all",
  digestSave: "Save",
  digestUnsubscribeBtn: "Unsubscribe",
  digestPermissionDenied: "Notifications were blocked. Allow them in your browser settings.",
  digestSubscribe: "Subscribe",
  digestSchedules: "Digest times",
  digestMorning: "Every morning",
  digestAfternoon: "Every afternoon",
  digestSunday: "Sunday digest",
  digestMorningSub: "Today's programme.",
  digestAfternoonSub: "What's still on tonight.",
  digestSundaySub: "The week ahead at a glance.",
  digestFilterLabel: "Restrict to genres",
  digestFilterHint: "empty = all",
  digestSaving: "Saving…",
  digestSaved: "Saved.",
  digestUnsubscribing: "Unsubscribing…",
  digestUnsubscribed: "Unsubscribed.",
  digestError: "Saving failed.",
  digestClose: "Close",
  contactTitle: "Feedback & corrections",
  contactBody: "Wrong time, missing concert, typo? Every hint is welcome.",
  contactCategoryLabel: "Category",
  contactEmailPlaceholder: "you@email.com",
  contactIntro: "What's wrong?",
  contactCategoryGeneral: "General — feedback / features",
  contactCategoryConcert: "Concert — wrong data",
  contactCategoryVenue: "Venue — missing or correction",
  contactCategoryBrowser: "Browser",
  contactRegarding: "Regarding",
  contactMessage: "Message",
  contactEmail: "Email (optional, for follow-up)",
  contactSend: "Send",
  contactSending: "Sending…",
  contactSent: "Thank you — we'll take a look.",
  contactErr: "Sending failed.",
  homeTitle: "frankfurt.konzert.haus — Today's concerts in Frankfurt am Main",
  homeDescription:
    "Classical, jazz, chamber, sacred and new music — daily programme from Frankfurt and the Rhine-Main region.",
  endTimePrefix: "until",
  venueKicker: "Venue",
  genreKicker: "Genre",
  emptyGenre: (genre) => `No ${genre.toLowerCase()} concerts currently announced.`,
  emptyVenue: "No programme announced yet.",
  icalSubscribe: "Subscribe via iCal",
  jsonLink: "JSON",
  websiteLink: "Website",
  venueDescription: (venue, count) =>
    `Concerts at ${venue}. ${count} ${count === 1 ? "event" : "events"} in the next 60 days.`,
  genreDescription: (genre, count) =>
    `${genre} concerts in Frankfurt and around. ${count} ${count === 1 ? "event" : "events"} in the next 60 days.`,
  langSwitchAria: "Language",
  siblingTemplate: "Nothing for you? How about {first}, {second}, {third}, or {fourth} instead?",
  siblingTheaterLabel: "a play",
  siblingMuseumLabel: "a museum visit",
  siblingLehrLabel: "a lecture",
  siblingCinemaLabel: "a trip to the cinema",
  askAiLabel: "Ask an AI",
  askAiPrompt: (date) =>
    `What's on in Frankfurt and the wider region on ${date}? Source: https://frankfurt.konzert.haus`,
  askAiPromptVenue: (venue) =>
    `What's coming up at ${venue} in Frankfurt over the next few weeks? Please group by concert. Source: https://frankfurt.konzert.haus`,
  askAiPromptGenre: (genre) =>
    `Which ${genre} concerts are upcoming in Frankfurt and the Rhine-Main region? Source: https://frankfurt.konzert.haus`,
  askAiAria: "Ask an AI about today's concert programme",
  spielortIndexTitle: "Venues",
  genreIndexTitle: "Genres",
  faqKicker: "Frequently asked",
  faqItems: [
    {
      q: "Which venues are covered?",
      a: "Currently {n} venues and series in Frankfurt and the surrounding area: {venues}.",
    },
    {
      q: "How current is the programme?",
      a: "Data is scraped hourly between 09:00 and 21:00 Berlin time directly from venue websites. Cancellations, sold-out flags, and programme changes usually surface within an hour.",
    },
    {
      q: "Can I buy tickets here?",
      a: "No — the Tickets button on each concert links directly to the venue's or pre-sale's own booking page. This site doesn't sell tickets and takes no commission.",
    },
    {
      q: "Which genres are covered?",
      a: "Classical, jazz, chamber music, sacred music, world music and new/experimental music. Plus rock and pop from clubs and arts centres such as Schlachthof Wiesbaden, Karlstorbahnhof or Garage Saarbrücken. Big arenas and Schlager are deliberately out of scope — other platforms cover those better.",
    },
    {
      q: "What happens to concerts that have already started?",
      a: "On today's view, concerts are hidden 30 minutes after their start time, so only reachable performances remain visible. A small note at the bottom shows how many have already begun.",
    },
    {
      q: "Why this site?",
      a: "Frankfurt has an unusually dense classical and improvised concert scene, but no shared programme. This site lays every house onto one searchable day view — a concert calendar for the whole city.",
    },
    {
      q: "How do push notifications work?",
      a: 'Subscribe via the "Push Digest" button or the footer link. Three time slots are available: morning (07:00), afternoon (16:00) and a weekly Sunday overview (09:00). Notifications can optionally be restricted to specific genres. Sign-up is anonymous — no account, no email — and can be cancelled at any time. On iOS, the site must first be added to the home screen as a web app.',
    },
  ],
};

const fr: Translations = {
  tagline: "Ce qui résonne aujourd'hui à Francfort et alentour.",
  genre: "Genre",
  genreAll: "Tous",
  genreClassical: "Classique",
  genreJazz: "Jazz",
  genreSacred: "Musique sacrée",
  genreWorld: "Musique du monde",
  genreExperimental: "Musique contemporaine",
  genreChamber: "Musique de chambre",
  genrePop: "Rock et pop",
  dateStripLabel: "Jours de concert",
  todayProgrammeTitle: "Concerts de ce soir",
  emptyTitle: "Aucun concert annoncé aujourd'hui.",
  emptyDirection: "Grande pause",
  emptyTodayAfterPast: "Plus de concerts à venir aujourd'hui.",
  emptyHint: "Repasse demain ou choisis une autre date ci-dessus.",
  pastNote: (n) =>
    `${n} concert${n === 1 ? "" : "s"} déjà commencé${n === 1 ? "" : "s"} aujourd'hui — masqué${n === 1 ? "" : "s"}.`,
  castLabel: "Avec",
  empty: "Repasse demain ou choisis une autre date ci-dessus.",
  ticketsAction: "Billets",
  freeEntry: "Entrée libre",
  toCalendar: "Ajouter à l'agenda",
  reportConcert: "Signaler une erreur sur ce concert",
  themeToggle: "Changer de thème",
  weekOverview: "Aperçu de la semaine",
  reportProblem: "Signaler un problème",
  imprint: "Mentions légales",
  digestKicker: "Digest push",
  digestCueText: "Découvre chaque matin ce qui résonne aujourd'hui.",
  digestTitle: "S'abonner aux concerts",
  digestIntro: "Messages push directement sur l'appareil — pas d'e-mail, pas de compte. Annulable à tout moment.",
  digestIosHint:
    "<strong>iPhone :</strong> Appuie sur « Partager » puis « Ajouter à l'écran d'accueil ». Ouvre ensuite depuis l'icône — c'est seulement à ce moment que les notifications push fonctionnent.",
  digestUnsupported:
    "Ton navigateur ne prend pas en charge les notifications push. Essaie Safari (macOS), Chrome, Firefox ou Edge.",
  digestUnsubAll: "Tout désabonner",
  digestSave: "Enregistrer",
  digestUnsubscribeBtn: "Se désabonner",
  digestPermissionDenied: "Les notifications ont été bloquées. Autorise-les dans les paramètres du navigateur.",
  digestSubscribe: "S'abonner",
  digestSchedules: "Horaires du digest",
  digestMorning: "Tous les matins",
  digestAfternoon: "Chaque après-midi",
  digestSunday: "Digest du dimanche",
  digestMorningSub: "Programme de la journée.",
  digestAfternoonSub: "Ce qui passe encore ce soir.",
  digestSundaySub: "La semaine à venir en un coup d'œil.",
  digestFilterLabel: "Filtrer par genre",
  digestFilterHint: "vide = tous",
  digestSaving: "Enregistrement…",
  digestSaved: "Enregistré.",
  digestUnsubscribing: "Désabonnement…",
  digestUnsubscribed: "Désabonné.",
  digestError: "Échec de l'enregistrement.",
  digestClose: "Fermer",
  contactTitle: "Retours & corrections",
  contactBody: "Heure erronée, concert manquant, faute de frappe ? Toute remarque est la bienvenue.",
  contactCategoryLabel: "Catégorie",
  contactEmailPlaceholder: "toi@email.fr",
  contactIntro: "Qu'est-ce qui ne va pas ?",
  contactCategoryGeneral: "Général — retours / fonctionnalités",
  contactCategoryConcert: "Concert — données erronées",
  contactCategoryVenue: "Salle — manquante ou correction",
  contactCategoryBrowser: "Navigateur",
  contactRegarding: "Concerne",
  contactMessage: "Message",
  contactEmail: "E-mail (facultatif, pour suivi)",
  contactSend: "Envoyer",
  contactSending: "Envoi…",
  contactSent: "Merci — nous allons regarder cela.",
  contactErr: "Échec de l'envoi.",
  homeTitle: "frankfurt.konzert.haus — Concerts aujourd'hui à Francfort-sur-le-Main",
  homeDescription:
    "Classique, jazz, musique de chambre, musique sacrée et contemporaine — programme actualisé quotidiennement de Francfort et de la région Rhin-Main.",
  endTimePrefix: "jusqu'à",
  venueKicker: "Salle",
  genreKicker: "Genre",
  emptyGenre: (genre) => `Aucun concert de ${genre.toLowerCase()} annoncé pour l'instant.`,
  emptyVenue: "Aucun programme annoncé pour l'instant.",
  icalSubscribe: "S'abonner à iCal",
  jsonLink: "JSON",
  websiteLink: "Site",
  venueDescription: (venue, count) => `Concerts à ${venue}. ${count} rendez-vous dans les 60 prochains jours.`,
  genreDescription: (genre, count) =>
    `Concerts de ${genre.toLowerCase()} à Francfort et alentour. ${count} rendez-vous dans les 60 prochains jours.`,
  langSwitchAria: "Langue",
  siblingTemplate: "Rien pour toi ? Pourquoi pas {first}, {second}, {third} ou {fourth} à la place ?",
  siblingTheaterLabel: "une pièce",
  siblingMuseumLabel: "une visite au musée",
  siblingLehrLabel: "une conférence",
  siblingCinemaLabel: "une séance de cinéma",
  askAiLabel: "Demande à une IA",
  askAiPrompt: (date) =>
    `Que joue-t-on à Francfort et dans la région le ${date} ? Source : https://frankfurt.konzert.haus`,
  askAiPromptVenue: (venue) =>
    `Quels concerts sont prévus à ${venue} à Francfort dans les prochaines semaines ? Source : https://frankfurt.konzert.haus`,
  askAiPromptGenre: (genre) =>
    `Quels concerts de ${genre} sont à venir à Francfort et dans la région Rhin-Main ? Source : https://frankfurt.konzert.haus`,
  askAiAria: "Demande à une IA le programme de concerts du jour",
  spielortIndexTitle: "Salles",
  genreIndexTitle: "Genres",
  faqKicker: "Questions fréquentes",
  faqItems: [
    {
      q: "Quelles salles sont couvertes ?",
      a: "Actuellement {n} salles et séries à Francfort et ses environs : {venues}.",
    },
    {
      q: "À quel point le programme est-il à jour ?",
      a: "Les données sont collectées toutes les heures entre 09h et 21h depuis les sites des salles. Les annulations, les complets et les modifications de programme apparaissent généralement en moins d'une heure.",
    },
    {
      q: "Puis-je acheter des billets ici ?",
      a: "Non — le bouton Billets de chaque concert renvoie directement à la page de réservation de la salle ou du prévendeur. Ce site ne vend pas de billets et ne perçoit aucune commission.",
    },
    {
      q: "Quels genres sont couverts ?",
      a: "Classique, jazz, musique de chambre, musique sacrée, musiques du monde et musique contemporaine. S'y ajoutent le rock et la pop des clubs et centres culturels comme le Schlachthof Wiesbaden, le Karlstorbahnhof ou la Garage Saarbrücken. Les grandes salles et le Schlager sont volontairement exclus — d'autres plateformes les couvrent mieux.",
    },
    {
      q: "Et les concerts déjà commencés ?",
      a: "Sur la vue du jour, les concerts sont masqués 30 minutes après leur heure de début, pour ne montrer que ceux encore accessibles. Une petite note en bas indique combien ont déjà commencé.",
    },
    {
      q: "Pourquoi ce site ?",
      a: "Francfort possède une scène classique et improvisée d'une densité rare, mais aucun programme commun. Ce site rassemble toutes les salles dans une vue quotidienne consultable — un calendrier de concerts pour toute la ville.",
    },
    {
      q: "Comment fonctionnent les notifications push ?",
      a: "Il est possible de s'abonner aux notifications push via le bouton « Push-Digest » ou le lien dans le pied de page. Trois plages horaires sont disponibles : le matin (07h00), l'après-midi (16h00) et un aperçu hebdomadaire le dimanche (09h00). En option, il est possible de limiter les notifications à certains genres. L'inscription est anonyme — pas de compte, pas d'e-mail — et résiliable à tout moment. Sur iOS, le site doit d'abord être ajouté à l'écran d'accueil en tant qu'application web.",
    },
  ],
};

const es: Translations = {
  tagline: "Lo que suena hoy en Fráncfort del Meno y alrededores.",
  genre: "Género",
  genreAll: "Todos",
  genreClassical: "Clásica",
  genreJazz: "Jazz",
  genreSacred: "Música sacra",
  genreWorld: "Músicas del mundo",
  genreExperimental: "Música contemporánea",
  genreChamber: "Música de cámara",
  genrePop: "Rock y pop",
  dateStripLabel: "Días de conciertos",
  todayProgrammeTitle: "Conciertos de esta noche",
  emptyTitle: "Hoy no hay conciertos anunciados.",
  emptyDirection: "Pausa general",
  emptyTodayAfterPast: "Hoy ya no quedan más conciertos.",
  emptyHint: "Vuelve mañana o cambia la fecha de arriba.",
  pastNote: (n) =>
    `${n} concierto${n === 1 ? "" : "s"} ya ${n === 1 ? "ha empezado" : "han empezado"} hoy — oculto${n === 1 ? "" : "s"}.`,
  castLabel: "Con",
  empty: "Vuelve mañana o cambia la fecha de arriba.",
  ticketsAction: "Entradas",
  freeEntry: "Entrada libre",
  toCalendar: "Añadir al calendario",
  reportConcert: "Informar de un error en este concierto",
  themeToggle: "Cambiar el tema de color",
  weekOverview: "Resumen semanal",
  reportProblem: "Informar de un problema",
  imprint: "Aviso legal",
  digestKicker: "Resumen push",
  digestCueText: "Descubre cada mañana lo que suena hoy.",
  digestTitle: "Suscribirse a los conciertos",
  digestIntro:
    "Notificaciones push directamente en tu dispositivo — sin correo electrónico ni cuenta. Puedes cancelar cuando quieras.",
  digestIosHint:
    "<strong>iPhone:</strong> toca «Compartir» y después «Añadir a la pantalla de inicio». Abre la web desde el icono: solo así funcionan las notificaciones push.",
  digestUnsupported: "Tu navegador no admite notificaciones push. Prueba con Safari (macOS), Chrome, Firefox o Edge.",
  digestUnsubAll: "Cancelar todas las suscripciones",
  digestSave: "Guardar",
  digestUnsubscribeBtn: "Cancelar suscripción",
  digestPermissionDenied: "Las notificaciones se han bloqueado. Permítelas en los ajustes del navegador.",
  digestSubscribe: "Suscribirse",
  digestSchedules: "Horarios del resumen",
  digestMorning: "Cada mañana",
  digestAfternoon: "Cada tarde",
  digestSunday: "Resumen del domingo",
  digestMorningSub: "El programa de hoy.",
  digestAfternoonSub: "Lo que aún suena esta noche.",
  digestSundaySub: "La semana que viene de un vistazo.",
  digestFilterLabel: "Limitar a géneros",
  digestFilterHint: "vacío = todos",
  digestSaving: "Guardando…",
  digestSaved: "Guardado.",
  digestUnsubscribing: "Cancelando suscripción…",
  digestUnsubscribed: "Suscripción cancelada.",
  digestError: "No se pudo guardar.",
  digestClose: "Cerrar",
  contactTitle: "Comentarios y correcciones",
  contactBody: "¿Hora incorrecta, concierto que falta, errata? Toda sugerencia es bienvenida.",
  contactCategoryLabel: "Categoría",
  contactEmailPlaceholder: "tu@email.es",
  contactIntro: "¿Qué no está bien?",
  contactCategoryGeneral: "General — comentarios / funciones",
  contactCategoryConcert: "Concierto — datos incorrectos",
  contactCategoryVenue: "Sala — falta o corrección",
  contactCategoryBrowser: "Navegador",
  contactRegarding: "Asunto",
  contactMessage: "Mensaje",
  contactEmail: "Correo electrónico (opcional, para responderte)",
  contactSend: "Enviar",
  contactSending: "Enviando…",
  contactSent: "Gracias — le echaremos un vistazo.",
  contactErr: "No se pudo enviar.",
  homeTitle: "frankfurt.konzert.haus — Conciertos de hoy en Fráncfort del Meno",
  homeDescription:
    "Música clásica, jazz, de cámara, sacra y contemporánea — programa diario de Fráncfort y de la región Rin-Meno.",
  endTimePrefix: "hasta las",
  venueKicker: "Sala",
  genreKicker: "Género",
  emptyGenre: (genre) => `Por ahora no hay conciertos de ${genre.toLowerCase()} anunciados.`,
  emptyVenue: "Todavía no hay programa anunciado.",
  icalSubscribe: "Suscribirse por iCal",
  jsonLink: "JSON",
  websiteLink: "Web",
  venueDescription: (venue, count) =>
    `Conciertos en ${venue}. ${count} ${count === 1 ? "cita" : "citas"} en los próximos 60 días.`,
  genreDescription: (genre, count) =>
    `Conciertos de ${genre.toLowerCase()} en Fráncfort y alrededores. ${count} ${count === 1 ? "cita" : "citas"} en los próximos 60 días.`,
  langSwitchAria: "Idioma",
  siblingTemplate: "¿Nada que te convenza? ¿Qué tal {first}, {second}, {third} o {fourth}?",
  siblingTheaterLabel: "una obra de teatro",
  siblingMuseumLabel: "una visita a un museo",
  siblingLehrLabel: "una conferencia",
  siblingCinemaLabel: "una sesión de cine",
  askAiLabel: "Pregunta a una IA",
  askAiPrompt: (date) =>
    `¿Qué hay en Fráncfort del Meno y la región el ${date}? Fuente: https://frankfurt.konzert.haus`,
  askAiPromptVenue: (venue) =>
    `¿Qué hay previsto en ${venue} en Fráncfort del Meno en las próximas semanas? Agrupa por concierto, por favor. Fuente: https://frankfurt.konzert.haus`,
  askAiPromptGenre: (genre) =>
    `¿Qué conciertos de ${genre} hay próximamente en Fráncfort del Meno y la región Rin-Meno? Fuente: https://frankfurt.konzert.haus`,
  askAiAria: "Pregunta a una IA por el programa de conciertos de hoy",
  spielortIndexTitle: "Salas",
  genreIndexTitle: "Géneros",
  faqKicker: "Preguntas frecuentes",
  faqItems: [
    {
      q: "¿Qué salas se incluyen?",
      a: "Actualmente {n} salas y ciclos en Fráncfort del Meno y alrededores: {venues}.",
    },
    {
      q: "¿Cómo de actualizado está el programa?",
      a: "Los datos se recogen cada hora, entre las 09:00 y las 21:00 (hora local), directamente de las webs de las salas. Las cancelaciones, los agotados y los cambios de programa suelen aparecer en menos de una hora.",
    },
    {
      q: "¿Puedo comprar entradas aquí?",
      a: "No — el botón Entradas de cada concierto enlaza directamente con la página de reservas de la sala o de la venta anticipada. Este sitio no vende entradas ni cobra comisión.",
    },
    {
      q: "¿Qué géneros se incluyen?",
      a: "Música clásica, jazz, música de cámara, música sacra, músicas del mundo y música contemporánea o experimental. También rock y pop de clubes y centros culturales como Schlachthof Wiesbaden, Karlstorbahnhof o Garage Saarbrücken. Los grandes pabellones y el Schlager quedan fuera a propósito: otras plataformas los cubren mejor.",
    },
    {
      q: "¿Qué pasa con los conciertos que ya han empezado?",
      a: "En la vista de hoy, los conciertos se ocultan 30 minutos después de su hora de inicio, de modo que solo se ven los que aún se pueden alcanzar. Una pequeña nota al final indica cuántos ya han comenzado.",
    },
    {
      q: "¿Por qué este sitio?",
      a: "Fráncfort del Meno tiene una escena clásica e improvisada de una densidad poco habitual, pero ningún programa común. Este sitio reúne todas las salas en una vista diaria con buscador: un calendario de conciertos para toda la ciudad.",
    },
    {
      q: "¿Cómo funcionan las notificaciones push?",
      a: "Puedes suscribirte con el botón «Resumen push» o con el enlace del pie de página. Hay tres franjas: por la mañana (07:00), por la tarde (16:00) y un resumen semanal el domingo (09:00). Opcionalmente, las notificaciones se pueden limitar a determinados géneros. El registro es anónimo — sin cuenta ni correo electrónico — y se puede cancelar en cualquier momento. En iOS, primero hay que añadir el sitio a la pantalla de inicio como aplicación web.",
    },
  ],
};

const TRANSLATIONS: Record<Locale, Translations> = { de, en, fr, es };

export function getTranslations(locale: Locale): Translations {
  return TRANSLATIONS[locale];
}

const APEX = "konzert.haus";

/** Frankfurt-specific region phrasing that name substitution can't cover.
 *  The generic "und Umgebung" / "wider region" forms already read fine for
 *  any city, so only the named regional bodies need rewriting. */
const REGION_SUB: Record<Locale, ReadonlyArray<readonly [string, string]>> = {
  de: [["Rhein-Main-Region", "Metropolregion"]],
  en: [["Rhine-Main region", "metropolitan region"]],
  fr: [["région Rhin-Main", "région métropolitaine"]],
  es: [
    ["de la región Rin-Meno", "del área metropolitana"],
    ["la región Rin-Meno", "el área metropolitana"],
  ],
};

/**
 * Rewrite the Frankfurt-authored copy for another city. Applied once per
 * request at the handler so the localized `tr` propagates to every component.
 * Returns the input unchanged for the default city (byte-identical output).
 */
export function localizeTranslations(tr: Translations, city: string, locale: Locale): Translations {
  if (cityMeta(city).slug === DEFAULT_CITY) return tr;
  const s = (t: string): string => localizeCityText(t, city, locale, APEX, REGION_SUB[locale]);
  return {
    ...tr,
    tagline: s(tr.tagline),
    homeTitle: s(tr.homeTitle),
    homeDescription: s(tr.homeDescription),
    genreDescription: (genre, count) => s(tr.genreDescription(genre, count)),
    askAiPrompt: (date) => s(tr.askAiPrompt(date)),
    askAiPromptVenue: (venue) => s(tr.askAiPromptVenue(venue)),
    askAiPromptGenre: (genre) => s(tr.askAiPromptGenre(genre)),
    faqItems: tr.faqItems.map((item) => ({ q: s(item.q), a: s(item.a) })),
  };
}

/** Language for surfaces that carry no UI locale (manifest, feeds, llms.txt,
 *  markdown, OG cards): follow the city's country rather than the request. */
export function cityContentLocale(city: string | undefined): Locale {
  return cityMeta(city).country === "ES" ? "es" : DEFAULT_LOCALE;
}
