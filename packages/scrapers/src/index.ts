import { scrapeWdc2026 } from "./venues/_wdc2026";

export { MUSEUM_SLUGS, MUSEUMS } from "./_museums/config";
export { HALLE02_DETAIL_CACHE } from "./data/halle02-detail-cache";
export { type ProxyConfig, proxyFetch } from "./proxy";
export { THEATER_SLUGS } from "./theater-slugs";
export type {
  CanonicalScrapedEvent,
  ClassifierName,
  ScrapedLabel,
  ScraperContext,
  VenueScrapeResult,
  VenueScraper,
} from "./types";
export {
  type Bbox,
  cityFor,
  cityOf,
  coordinatesFor,
  DARMSTADT_BBOX,
  FRANKFURT_BBOX,
  GEOFENCE_BBOX,
  HAMBURG_BBOX,
  HEIDELBERG_BBOX,
  inBbox,
  LANDAU_BBOX,
  REMSCHEID_BBOX,
  SOLINGEN_BBOX,
  VENUE_COORDS,
  WUPPERTAL_BBOX,
  withinGeofence,
} from "./venue-coords";
export { halle02CacheSnapshot, serializeHalle02Cache } from "./venues/halle02";

import type { ScraperContext, VenueScraper } from "./types";
import { scrapeCineamo } from "./venues/_cineamo";
import {
  scrapeCinestarMainz,
  scrapeCinestarMetropolis,
  scrapeCinestarRemscheid,
  scrapeCinestarSaarbruecken,
} from "./venues/_cinestar";
import { scrapeConocevalenciaCinemas } from "./venues/_conocevalencia-cinemas";
import { scrapeKinoheld } from "./venues/_kinoheld";
import { scrapeMuseumsFrankfurt } from "./venues/_museums-frankfurt";
import { scrapeReservaentradasValencia } from "./venues/_reservaentradas-valencia";
import { scrapeCameraZwo, scrapeFilmhausSaarbruecken } from "./venues/_screening-jsonld";
import { scrapeStiftungHg } from "./venues/_stiftung-hg";
import { scrapeHalbneunTheater, scrapeKammerspieleWiesbaden } from "./venues/_tribe-events";
import { scrapeAkademieWissenschaftenHamburg } from "./venues/akademie-der-wissenschaften-hamburg";
import { scrapeAlabamaKino } from "./venues/alabama-kino";
import { scrapeAlmaHoppesLustspielhaus } from "./venues/alma-hoppes-lustspielhaus";
import { scrapeAlsterdorfSommerkino } from "./venues/alsterdorf-sommerkino";
import { scrapeAlteOper } from "./venues/alte-oper";
import { scrapeAltonaerTheater } from "./venues/altonaer-theater";
import { scrapeAndreasKoehs } from "./venues/andreas-koehs";
import { scrapeArthouseKinos } from "./venues/arthouse-kinos";
import { scrapeAstorFrankfurt } from "./venues/astor-frankfurt";
import { scrapeAstorHafencity } from "./venues/astor-hafencity";
import { scrapeAutorenbuchhandlungMarx } from "./venues/autorenbuchhandlung-marx";
import { scrapeBMovie } from "./venues/b-movie";
import { scrapeBachWiesbaden } from "./venues/bach-wiesbaden";
import { scrapeBadHomburgSchloss } from "./venues/bad-homburg-schloss";
import { scrapeBadSoden } from "./venues/bad-soden";
import { scrapeBadVilbelOpenAirKino } from "./venues/bad-vilbel-open-air-kino";
import { scrapeBergischLive } from "./venues/bergisch-live";
import { scrapeBessungerKnabenschule } from "./venues/bessunger-knabenschule";
import { scrapeBnaiBrithFrankfurt } from "./venues/bnai-brith-frankfurt";
import { scrapeBoellHessen } from "./venues/boell-hessen";
import { scrapeBombasGens } from "./venues/bombas-gens";
import { scrapeBotschaftDerWildtiere } from "./venues/botschaft-der-wildtiere";
import { scrapeBrotfabrik } from "./venues/brotfabrik";
import { scrapeBuergeruniversitaet } from "./venues/buergeruniversitaet";
import { scrapeCafeMutz } from "./venues/cafe-mutz";
import { scrapeCahh } from "./venues/cahh";
import { scrapeCaligariWiesbaden } from "./venues/caligari-wiesbaden";
import { scrapeCentralkomitee } from "./venues/centralkomitee";
import { scrapeCentralstationDarmstadt } from "./venues/centralstation-darmstadt";
import { scrapeCentreDelCarme } from "./venues/centre-del-carme";
import { scrapeCitydomeDarmstadt } from "./venues/citydome-darmstadt";
import { scrapeClubVoltaire } from "./venues/club-voltaire";
import { scrapeComedyClubFrankfurt } from "./venues/comedy-club-frankfurt";
import { scrapeCongresshalleSaarbruecken } from "./venues/congresshalle-saarbruecken";
import { scrapeCottonClub } from "./venues/cotton-club";
import { scrapeCrespoFoundation } from "./venues/crespo-foundation";
import { scrapeDaiHeidelberg } from "./venues/dai-heidelberg";
import { scrapeDeichtorhallen } from "./venues/deichtorhallen";
import { scrapeDenkbar } from "./venues/denkbar";
import { scrapeDeutscheAkademieDarmstadt } from "./venues/deutsche-akademie-darmstadt";
import { scrapeDeutschesApothekenMuseum } from "./venues/deutsches-apotheken-museum";
import { scrapeDeutschesSchauspielhaus } from "./venues/deutsches-schauspielhaus";
import { scrapeDfgFrankfurt } from "./venues/dfg-frankfurt";
import { scrapeDie2teHeimat } from "./venues/die-2te-heimat";
import { scrapeDieKaes } from "./venues/die-kaes";
import { scrapeDieSchmiere } from "./venues/die-schmiere";
import { scrapeDigFrankfurt } from "./venues/dig-frankfurt";
import { scrapeDommuseumMainz } from "./venues/dommuseum-mainz";
import { scrapeDrHochs } from "./venues/dr-hochs";
import { scrapeDramatischeBuehne } from "./venues/dramatische-buehne";
import { scrapeDresdenFrankfurtDanceCompany } from "./venues/dresden-frankfurt-dance-company";
import { scrapeDrpSaarbruecken } from "./venues/drp-saarbruecken";
import { scrapeEnglishTheatreFrankfurt } from "./venues/english-theatre-frankfurt";
import { scrapeEnglishTheatreHamburg } from "./venues/english-theatre-hamburg";
import { scrapeEnjoyJazz } from "./venues/enjoy-jazz";
import { scrapeEnsembleModern } from "./venues/ensemble-modern";
import { scrapeEnsembleResonanz } from "./venues/ensemble-resonanz";
import { scrapeErnstDeutschTheater } from "./venues/ernst-deutsch-theater";
import { scrapeEschbornK } from "./venues/eschborn-k";
import { scrapeEvangelischeAkademie } from "./venues/evangelische-akademie";
import { scrapeFabrik } from "./venues/fabrik";
import { scrapeFesHessen } from "./venues/fes-hessen";
import { scrapeFgzStreitclub } from "./venues/fgz-streitclub";
import { scrapeFilmforumHoechst } from "./venues/filmforum-hoechst";
import { scrapeFilmkreisDarmstadt } from "./venues/filmkreis-darmstadt";
import { scrapeFilmotecaValencia } from "./venues/filmoteca-valencia";
import { scrapeFindeValenciaConciertos } from "./venues/findevalencia-conciertos";
import { scrapeFirstStageTheater } from "./venues/first-stage-theater";
import { scrapeForschungskollegHumanwissenschaften } from "./venues/forschungskolleg-humanwissenschaften";
import { scrapeFrankfurtUas } from "./venues/frankfurt-uas";
import { scrapeFrankfurtUasCoe } from "./venues/frankfurt-uas-coe";
import { scrapeFrankfurterSparkasse } from "./venues/frankfurter-sparkasse";
import { scrapeFreiluftkinoFrankfurt } from "./venues/freiluftkino-frankfurt";
import { scrapeFundacionBancaja } from "./venues/fundacion-bancaja";
import { scrapeFundacionBancajaConciertos } from "./venues/fundacion-bancaja-conciertos";
import { scrapeFundusTheater } from "./venues/fundus-theater";
import { scrapeGalliTheater } from "./venues/galli-theater";
import { scrapeGalliTheaterHamburg } from "./venues/galli-theater-hamburg";
import { scrapeGallusTheater } from "./venues/gallus-theater";
import { scrapeGarageSaarbruecken } from "./venues/garage-saarbruecken";
import { scrapeHafen2 } from "./venues/hafen-2-offenbach";
import { scrapeHalle02 } from "./venues/halle02";
import { scrapeHambacherSchloss } from "./venues/hambacher-schloss";
import { scrapeHamburgerKammeroper } from "./venues/hamburger-kammeroper";
import { scrapeHamburgerKammerspiele } from "./venues/hamburger-kammerspiele";
import { scrapeHamburgerKunsthalle } from "./venues/hamburger-kunsthalle";
import { scrapeHamburgerPuppentheater } from "./venues/hamburger-puppentheater";
import { scrapeHamburgerSprechwerk } from "./venues/hamburger-sprechwerk";
import { scrapeHamburgerStudienbibliothek } from "./venues/hamburger-studienbibliothek";
import { scrapeHamburgischeStaatsoper } from "./venues/hamburgische-staatsoper";
import { scrapeHamburgMusik } from "./venues/hamburgmusik";
import { scrapeHansaTheater } from "./venues/hansa-theater";
import { scrapeHarburgerTheater } from "./venues/harburger-theater";
import { scrapeHauptkircheStJacobi } from "./venues/hauptkirche-st-jacobi";
import { scrapeHauptkircheStKatharinen } from "./venues/hauptkirche-st-katharinen";
import { scrapeHauptkircheStMichaelis } from "./venues/hauptkirche-st-michaelis";
import { scrapeHauptkircheStPetri } from "./venues/hauptkirche-st-petri";
import { scrapeHausAmDom } from "./venues/haus-am-dom";
import { scrapeHdkvHeidelberg } from "./venues/hdkv-heidelberg";
import { scrapeHeidelbergerFruehling } from "./venues/heidelberger-fruehling";
import { scrapeHeizkraftwerkHamburg } from "./venues/heizkraftwerk-hamburg";
import { scrapeHessischesStaatsballett } from "./venues/hessisches-staatsballett";
import { scrapeStaatstheaterWiesbaden } from "./venues/hessisches-staatstheater-wiesbaden";
import { scrapeHfmdk } from "./venues/hfmdk";
import { scrapeHlmdDarmstadt } from "./venues/hlmd-darmstadt";
import { scrapeHoheLuftschiff } from "./venues/hohe-luft-schiff";
import { scrapeHolzhausenschloesschen } from "./venues/holzhausenschloesschen";
import { scrapeHrBigband } from "./venues/hr-bigband";
import { scrapeHrSinfonieorchester } from "./venues/hr-sinfonieorchester";
import { scrapeHsfkFrankfurt } from "./venues/hsfk-frankfurt";
import { scrapeHugenottenhalle } from "./venues/hugenottenhalle";
import { scrapeImdDarmstadt } from "./venues/imd-darmstadt";
import { scrapeImperialTheater } from "./venues/imperial-theater";
import { scrapeInstitutFrancaisFrankfurt } from "./venues/institut-francais-frankfurt";
import { scrapeInstitutFuerSozialforschung } from "./venues/institut-fuer-sozialforschung";
import { scrapeInstitutoCervantesFrankfurt } from "./venues/instituto-cervantes-frankfurt";
import { scrapeInternationalesTheater } from "./venues/internationales-theater";
import { scrapeIvam } from "./venues/ivam";
import { scrapeJardiBotanic } from "./venues/jardi-botanic-valencia";
import { scrapeJazzFrankfurt } from "./venues/jazz-frankfurt";
import { scrapeJazzPalmengarten } from "./venues/jazz-palmengarten";
import { scrapeJazzValencia } from "./venues/jazz-valencia";
import { scrapeJazzinstitutDarmstadt } from "./venues/jazzinstitut-darmstadt";
import { scrapeJazzkeller } from "./venues/jazzkeller";
import { scrapeJuedischeGemeinde } from "./venues/juedische-gemeinde-frankfurt";
import { scrapeKahh } from "./venues/kahh";
import { scrapeKampnagel } from "./venues/kampnagel";
import { scrapeKarlMarxBuchhandlung } from "./venues/karl-marx-buchhandlung";
import { scrapeKarlstorbahnhof } from "./venues/karlstorbahnhof";
import { scrapeKarlstorkino } from "./venues/karlstorkino";
import { scrapeKellertheaterFrankfurt } from "./venues/kellertheater-frankfurt";
import { scrapeKellertheaterHamburg } from "./venues/kellertheater-hamburg";
import { scrapeKinoKoeppern } from "./venues/kino-koeppern";
import { scrapeKirchenmusikDreikoenig } from "./venues/kirchenmusik-dreikoenig";
import { scrapeKlabauterTheater } from "./venues/klabauter-theater";
import { scrapeKoerberStiftung } from "./venues/koerber-stiftung";
import { scrapeKomoedieFrankfurt } from "./venues/komoedie-frankfurt";
import { scrapeKomoedieWinterhuderFaehrhaus } from "./venues/komoedie-winterhuder-faehrhaus";
import { scrapeKronbergAcademy } from "./venues/kronberg-academy";
import { scrapeKulturnetzLandau } from "./venues/kulturnetz-landau";
import { scrapeKunsthalleDarmstadt } from "./venues/kunsthalle-darmstadt";
import { scrapeKunsthalleMainz } from "./venues/kunsthalle-mainz";
import { scrapeKurpfaelzischesMuseum } from "./venues/kurpfaelzisches-museum";
import { scrapeLaNau } from "./venues/la-nau";
import { scrapeLandauDe } from "./venues/landau-de";
import { scrapeLandinsichtBuchladen } from "./venues/landinsicht-buchladen";
import { scrapeLandungsbruecken } from "./venues/landungsbruecken";
import { scrapeLetno } from "./venues/letno";
import { scrapeLichthofTheater } from "./venues/lichthof-theater";
import { scrapeLichtmessKino } from "./venues/lichtmess-kino";
import { scrapeLichtwarkTheater } from "./venues/lichtwark-theater";
import { scrapeLiteraturhausDarmstadt } from "./venues/literaturhaus-darmstadt";
import { scrapeLiteraturhaus } from "./venues/literaturhaus-frankfurt";
import { scrapeLiteraturhausHamburg } from "./venues/literaturhaus-hamburg";
import { scrapeLutherkircheWiesbaden } from "./venues/lutherkirche-wiesbaden";
import { scrapeMainaeppelhausLohrberg } from "./venues/mainaeppelhaus-lohrberg";
import { scrapeMalsehn } from "./venues/malsehn";
import { scrapeMampf } from "./venues/mampf";
import { scrapeMarkkHamburg } from "./venues/markk-hamburg";
import { scrapeMathildenhoehe } from "./venues/mathildenhoehe";
import { scrapeMkgHamburg } from "./venues/mkg-hamburg";
import { scrapeMonsunTheater } from "./venues/monsun-theater";
import { scrapeMousonturm } from "./venues/mousonturm";
import { scrapeMurnauFilmtheater } from "./venues/murnau-filmtheater";
import { scrapeMuseoDeLaSeda } from "./venues/museo-de-la-seda";
import { scrapeMuseoNacionalCeramica } from "./venues/museo-nacional-ceramica";
import { scrapeMuseuDeLesCiencies } from "./venues/museu-de-les-ciencies";
import { scrapeMuseumRe } from "./venues/museum-reinhard-ernst";
import { scrapeMuseumWiesbaden } from "./venues/museum-wiesbaden";
import { scrapeMuseumsuferfest } from "./venues/museumsuferfest";
import { scrapeMusicstarNorderstedt } from "./venues/musicstar-norderstedt";
import { scrapeMusikschuleFrankfurt } from "./venues/musikschule-frankfurt";
import { scrapeMutTheater } from "./venues/mut-theater";
import { scrapeMuvim } from "./venues/muvim";
import { scrapeNaxos } from "./venues/naxos";
import { scrapeNaxosKino } from "./venues/naxos-kino";
import { scrapeNeuesTheaterHoechst } from "./venues/neues-theater-hoechst";
import { scrapeNhmMainz } from "./venues/nhm-mainz";
import { scrapeNipponConnection } from "./venues/nippon-connection";
import { scrapeNormativeOrders } from "./venues/normative-orders";
import { scrapeOcineAquaValencia } from "./venues/ocine-aqua-valencia";
import { scrapeOhnsorgTheater } from "./venues/ohnsorg-theater";
import { scrapeOpenBooks } from "./venues/openbooks-frankfurt";
import { scrapeOperFrankfurt } from "./venues/oper-frankfurt";
import { scrapeOperFrankfurtKonzerte } from "./venues/oper-frankfurt-konzerte";
import { scrapeOpernloft } from "./venues/opernloft";
import { scrapeOrfeosErben } from "./venues/orfeos-erben";
import { scrapePalauDeLaMusicaValencia } from "./venues/palau-de-la-musica-valencia";
import { scrapePalauDeLesArtsValencia } from "./venues/palau-de-les-arts-valencia";
import { scrapePapagenoMusiktheater } from "./venues/papageno-musiktheater";
import { scrapePfalzDe } from "./venues/pfalz-de";
import { scrapePolytechnische } from "./venues/polytechnische";
import { scrapeProgrammkinoRex } from "./venues/programmkino-rex";
import { scrapePupille } from "./venues/pupille";
import { scrapeRheingauFestival } from "./venues/rheingau-festival";
import { scrapeRlsHessen } from "./venues/rls-hessen";
import { scrapeRoemerberggespraeche } from "./venues/roemerberggespraeche";
import { scrapeRoentgenMuseum } from "./venues/roentgen-museum";
import { scrapeRomanfabrik } from "./venues/romanfabrik";
import { scrapeRptuCampuskultur } from "./venues/rptu-campuskultur";
import { scrapeSaarlandmuseum } from "./venues/saarlandmuseum";
import { scrapeSammlungPrinzhorn } from "./venues/sammlung-prinzhorn";
import { scrapeSavoyFilmtheater } from "./venues/savoy-filmtheater";
import { scrapeSchauspielFrankfurt } from "./venues/schauspiel-frankfurt";
import { scrapeSchlachthofWiesbaden } from "./venues/schlachthof-wiesbaden";
import { scrapeSchmidtsTivoli } from "./venues/schmidts-tivoli";
import { scrapeShmhMuseums } from "./venues/shmh-museums";
import { scrapeSigmundFreudInstitut } from "./venues/sigmund-freud-institut";
import { scrapeSperrstunde } from "./venues/sperrstunde-hamburg";
import { scrapeStPauliTheater } from "./venues/st-pauli-theater";
import { scrapeStaatstheaterDarmstadt } from "./venues/staatstheater-darmstadt";
import { scrapeStaatstheaterMainz } from "./venues/staatstheater-mainz";
import { scrapeStaatstheaterSaarland } from "./venues/staatstheater-saarland";
import { scrapeStabiHamburg } from "./venues/stabi-hamburg";
import { scrapeStadtbuechereiFrankfurt } from "./venues/stadtbuecherei-frankfurt";
import { scrapeStalburgTheater } from "./venues/stalburg-theater";
import { scrapeSteifeBrise } from "./venues/steife-brise";
import { scrapeStiftungDemokratieSaarland } from "./venues/stiftung-demokratie-saarland";
import { scrapeStKatharinen } from "./venues/stk-musik";
import { scrapeSuew } from "./venues/suew";
import { scrapeTaeterTheater } from "./venues/taeter-theater";
import { scrapeTaunaleOberursel } from "./venues/taunale-oberursel";
import { scrapeThaliaTheater } from "./venues/thalia-theater";
import { scrapeTheaterAlteBruecke } from "./venues/theater-alte-bruecke";
import { scrapeTheaterDasZimmer } from "./venues/theater-das-zimmer";
import { scrapeTheaterFuerKinder } from "./venues/theater-fuer-kinder";
import { scrapeTheaterHeidelberg } from "./venues/theater-heidelberg";
import { scrapePariserHof } from "./venues/theater-im-pariser-hof";
import { scrapeTheaterLempenfieber } from "./venues/theater-lempenfieber";
import { scrapeTheaterMarschnerstrasse } from "./venues/theater-marschnerstrasse";
import { scrapeTheaterMollerHaus } from "./venues/theater-moller-haus";
import { scrapeTheaterWillyPraml } from "./venues/theater-willy-praml";
import { scrapeTheaterdeck } from "./venues/theaterdeck";
import { scrapeTheaterhausFrankfurt } from "./venues/theaterhaus-frankfurt";
import { scrapeTheaterschiffHamburg } from "./venues/theaterschiff-hamburg";
import { scrapeTigerpalastVariete } from "./venues/tigerpalast-variete";
import { scrapeTipDarmstadt } from "./venues/tip-darmstadt";
import { scrapeTuDarmstadtVortraege } from "./venues/tu-darmstadt-vortraege";
import { scrapeUniHeidelbergRingvorlesung } from "./venues/uni-heidelberg-ringvorlesung";
import { scrapeUnimedizinFrankfurt } from "./venues/unimedizin-frankfurt";
import { scrapeUnionClubFrankfurt } from "./venues/union-club-frankfurt";
import { scrapeUniversitatValenciaConcerts } from "./venues/universitat-valencia-concerts";
import { scrapeVelvetsTheater } from "./venues/velvets-theater";
import { scrapeVolksbuehneFrankfurt } from "./venues/volksbuehne-frankfurt";
import { scrapeVonDerHeydtMuseum } from "./venues/von-der-heydt-museum";
import { scrapeWaggong } from "./venues/waggong";
import { scrapeYpsilonBuchladen } from "./venues/ypsilon-buchladen";
import { scrapeZeiseOpenAir } from "./venues/zeise-open-air";
import { scrapeZimmertheaterHeidelberg } from "./venues/zimmertheater-heidelberg";

/**
 * The set of canonical hub scrapers. Each emits canonical-shaped events
 * with multi-label tags so the hub's classifier pass can augment them
 * before persisting. Apps continue to maintain their own per-venue
 * scrapers during the parallel-run window; this catalogue grows as
 * individual venues migrate over.
 */
export const VENUE_SCRAPERS: ReadonlyArray<{ slug: string; run: VenueScraper }> = [
  { slug: "akademie-der-wissenschaften-hamburg", run: (_ctx: ScraperContext) => scrapeAkademieWissenschaftenHamburg() },
  { slug: "alabama-kino", run: (_ctx: ScraperContext) => scrapeAlabamaKino() },
  { slug: "alsterdorf-sommerkino", run: (_ctx: ScraperContext) => scrapeAlsterdorfSommerkino() },
  { slug: "alma-hoppes-lustspielhaus", run: (_ctx: ScraperContext) => scrapeAlmaHoppesLustspielhaus() },
  { slug: "altonaer-theater", run: (_ctx: ScraperContext) => scrapeAltonaerTheater() },
  { slug: "alte-oper", run: (_ctx: ScraperContext) => scrapeAlteOper() },
  { slug: "andreas-koehs", run: (_ctx: ScraperContext) => scrapeAndreasKoehs() },
  { slug: "arthouse-kinos-frankfurt", run: (_ctx: ScraperContext) => scrapeArthouseKinos() },
  { slug: "astor-frankfurt", run: (_ctx: ScraperContext) => scrapeAstorFrankfurt() },
  { slug: "astor-hafencity", run: (_ctx: ScraperContext) => scrapeAstorHafencity() },
  { slug: "autorenbuchhandlung-marx", run: (_ctx: ScraperContext) => scrapeAutorenbuchhandlungMarx() },
  { slug: "bach-wiesbaden", run: (_ctx: ScraperContext) => scrapeBachWiesbaden() },
  { slug: "bad-homburger-schlosskonzerte", run: (_ctx: ScraperContext) => scrapeBadHomburgSchloss() },
  { slug: "bad-vilbel-open-air-kino", run: (_ctx: ScraperContext) => scrapeBadVilbelOpenAirKino() },
  { slug: "b-movie", run: (_ctx: ScraperContext) => scrapeBMovie() },
  { slug: "bergisch-live", run: (_ctx: ScraperContext) => scrapeBergischLive() },
  { slug: "cinestar-metropolis", run: (_ctx: ScraperContext) => scrapeCinestarMetropolis() },
  { slug: "cinestar-remscheid", run: (_ctx: ScraperContext) => scrapeCinestarRemscheid() },
  { slug: "cinestar-mainz", run: (_ctx: ScraperContext) => scrapeCinestarMainz() },
  { slug: "cinestar-saarbruecken", run: (_ctx: ScraperContext) => scrapeCinestarSaarbruecken() },
  { slug: "filmhaus-saarbruecken", run: (_ctx: ScraperContext) => scrapeFilmhausSaarbruecken() },
  { slug: "camera-zwo", run: (_ctx: ScraperContext) => scrapeCameraZwo() },
  { slug: "halbneun-theater", run: (_ctx: ScraperContext) => scrapeHalbneunTheater() },
  { slug: "kammerspiele-wiesbaden", run: (_ctx: ScraperContext) => scrapeKammerspieleWiesbaden() },
  { slug: "schlachthof-wiesbaden", run: (_ctx: ScraperContext) => scrapeSchlachthofWiesbaden() },
  { slug: "stiftung-demokratie-saarland", run: (_ctx: ScraperContext) => scrapeStiftungDemokratieSaarland() },
  { slug: "roentgen-museum", run: (_ctx: ScraperContext) => scrapeRoentgenMuseum() },
  { slug: "saarlandmuseum", run: (_ctx: ScraperContext) => scrapeSaarlandmuseum() },
  { slug: "von-der-heydt-museum", run: (_ctx: ScraperContext) => scrapeVonDerHeydtMuseum() },
  { slug: "bessunger-knabenschule", run: (_ctx: ScraperContext) => scrapeBessungerKnabenschule() },
  { slug: "botschaft-der-wildtiere", run: (_ctx: ScraperContext) => scrapeBotschaftDerWildtiere() },
  { slug: "bad-soden", run: (_ctx: ScraperContext) => scrapeBadSoden() },
  { slug: "bnai-brith-frankfurt", run: (_ctx: ScraperContext) => scrapeBnaiBrithFrankfurt() },
  { slug: "boell-hessen", run: (_ctx: ScraperContext) => scrapeBoellHessen() },
  { slug: "brotfabrik", run: (ctx: ScraperContext) => scrapeBrotfabrik(ctx.proxy) },
  { slug: "buergeruniversitaet", run: (_ctx: ScraperContext) => scrapeBuergeruniversitaet() },
  { slug: "cafe-mutz", run: (_ctx: ScraperContext) => scrapeCafeMutz() },
  { slug: "caligari-wiesbaden", run: (_ctx: ScraperContext) => scrapeCaligariWiesbaden() },
  { slug: "centralkomitee", run: (_ctx: ScraperContext) => scrapeCentralkomitee() },
  { slug: "citydome-darmstadt", run: (_ctx: ScraperContext) => scrapeCitydomeDarmstadt() },
  { slug: "centralstation-darmstadt", run: (_ctx: ScraperContext) => scrapeCentralstationDarmstadt() },
  { slug: "club-voltaire", run: (_ctx: ScraperContext) => scrapeClubVoltaire() },
  { slug: "comedy-club-frankfurt", run: (_ctx: ScraperContext) => scrapeComedyClubFrankfurt() },
  { slug: "cotton-club", run: (_ctx: ScraperContext) => scrapeCottonClub() },
  { slug: "congresshalle-saarbruecken", run: (_ctx: ScraperContext) => scrapeCongresshalleSaarbruecken() },
  { slug: "crespo-foundation", run: (_ctx: ScraperContext) => scrapeCrespoFoundation() },
  { slug: "dai-heidelberg", run: (_ctx: ScraperContext) => scrapeDaiHeidelberg() },
  { slug: "denkbar-frankfurt", run: (_ctx: ScraperContext) => scrapeDenkbar() },
  { slug: "deutsche-akademie-darmstadt", run: (_ctx: ScraperContext) => scrapeDeutscheAkademieDarmstadt() },
  { slug: "deutsches-apotheken-museum", run: (_ctx: ScraperContext) => scrapeDeutschesApothekenMuseum() },
  { slug: "deutsches-schauspielhaus", run: (_ctx: ScraperContext) => scrapeDeutschesSchauspielhaus() },
  { slug: "dfg-frankfurt", run: (_ctx: ScraperContext) => scrapeDfgFrankfurt() },
  { slug: "die-2te-heimat", run: (_ctx: ScraperContext) => scrapeDie2teHeimat() },
  { slug: "die-kaes", run: (_ctx: ScraperContext) => scrapeDieKaes() },
  { slug: "die-schmiere", run: (_ctx: ScraperContext) => scrapeDieSchmiere() },
  { slug: "dommuseum-mainz", run: (_ctx: ScraperContext) => scrapeDommuseumMainz() },
  { slug: "dig-frankfurt", run: (_ctx: ScraperContext) => scrapeDigFrankfurt() },
  { slug: "dramatische-buehne", run: (_ctx: ScraperContext) => scrapeDramatischeBuehne() },
  { slug: "drp-saarbruecken", run: (_ctx: ScraperContext) => scrapeDrpSaarbruecken() },
  { slug: "dresden-frankfurt-dance-company", run: (_ctx: ScraperContext) => scrapeDresdenFrankfurtDanceCompany() },
  { slug: "dr-hochs-konservatorium", run: (_ctx: ScraperContext) => scrapeDrHochs() },
  { slug: "english-theatre-frankfurt", run: (_ctx: ScraperContext) => scrapeEnglishTheatreFrankfurt() },
  { slug: "english-theatre-hamburg", run: (_ctx: ScraperContext) => scrapeEnglishTheatreHamburg() },
  { slug: "enjoy-jazz", run: (_ctx: ScraperContext) => scrapeEnjoyJazz() },
  { slug: "ensemble-modern", run: (_ctx: ScraperContext) => scrapeEnsembleModern() },
  { slug: "ernst-deutsch-theater", run: (_ctx: ScraperContext) => scrapeErnstDeutschTheater() },
  { slug: "eschborn-k", run: (_ctx: ScraperContext) => scrapeEschbornK() },
  { slug: "evangelische-akademie-frankfurt", run: (_ctx: ScraperContext) => scrapeEvangelischeAkademie() },
  { slug: "fabrik", run: (_ctx: ScraperContext) => scrapeFabrik() },
  { slug: "fes-hessen", run: (_ctx: ScraperContext) => scrapeFesHessen() },
  { slug: "fgz-streitclub", run: (_ctx: ScraperContext) => scrapeFgzStreitclub() },
  { slug: "filmforum-hoechst", run: (_ctx: ScraperContext) => scrapeFilmforumHoechst() },
  { slug: "filmoteca-valencia", run: (_ctx: ScraperContext) => scrapeFilmotecaValencia() },
  { slug: "ocine-aqua-valencia", run: (_ctx: ScraperContext) => scrapeOcineAquaValencia() },
  { slug: "reservaentradas-valencia", run: (ctx: ScraperContext) => scrapeReservaentradasValencia(ctx.proxy) },
  { slug: "conocevalencia-cinemas-valencia", run: (_ctx: ScraperContext) => scrapeConocevalenciaCinemas() },
  { slug: "palau-de-la-musica-valencia", run: (_ctx: ScraperContext) => scrapePalauDeLaMusicaValencia() },
  { slug: "palau-de-les-arts-valencia", run: (_ctx: ScraperContext) => scrapePalauDeLesArtsValencia() },
  { slug: "universitat-valencia-concerts", run: (_ctx: ScraperContext) => scrapeUniversitatValenciaConcerts() },
  { slug: "fundacion-bancaja-conciertos", run: (_ctx: ScraperContext) => scrapeFundacionBancajaConciertos() },
  { slug: "ivam", run: (_ctx: ScraperContext) => scrapeIvam() },
  { slug: "muvim", run: (_ctx: ScraperContext) => scrapeMuvim() },
  { slug: "centre-del-carme", run: (_ctx: ScraperContext) => scrapeCentreDelCarme() },
  { slug: "bombas-gens", run: (_ctx: ScraperContext) => scrapeBombasGens() },
  { slug: "fundacion-bancaja", run: (_ctx: ScraperContext) => scrapeFundacionBancaja() },
  { slug: "museo-nacional-ceramica", run: (_ctx: ScraperContext) => scrapeMuseoNacionalCeramica() },
  { slug: "jardi-botanic-valencia", run: (_ctx: ScraperContext) => scrapeJardiBotanic() },
  { slug: "jazz-valencia", run: (_ctx: ScraperContext) => scrapeJazzValencia() },
  { slug: "findevalencia-conciertos", run: (_ctx: ScraperContext) => scrapeFindeValenciaConciertos() },
  { slug: "cahh", run: (_ctx: ScraperContext) => scrapeCahh() },
  { slug: "la-nau", run: (_ctx: ScraperContext) => scrapeLaNau() },
  { slug: "letno", run: (_ctx: ScraperContext) => scrapeLetno() },
  { slug: "museu-de-les-ciencies", run: (ctx: ScraperContext) => scrapeMuseuDeLesCiencies(ctx) },
  { slug: "museo-de-la-seda", run: (_ctx: ScraperContext) => scrapeMuseoDeLaSeda() },
  { slug: "filmkreis-darmstadt", run: (_ctx: ScraperContext) => scrapeFilmkreisDarmstadt() },
  { slug: "first-stage-theater", run: (ctx: ScraperContext) => scrapeFirstStageTheater(ctx) },
  {
    slug: "forschungskolleg-humanwissenschaften",
    run: (_ctx: ScraperContext) => scrapeForschungskollegHumanwissenschaften(),
  },
  { slug: "frankfurt-uas", run: (_ctx: ScraperContext) => scrapeFrankfurtUas() },
  { slug: "frankfurt-uas-coe", run: (_ctx: ScraperContext) => scrapeFrankfurtUasCoe() },
  { slug: "frankfurter-sparkasse", run: (_ctx: ScraperContext) => scrapeFrankfurterSparkasse() },
  { slug: "freiluftkino-frankfurt", run: (_ctx: ScraperContext) => scrapeFreiluftkinoFrankfurt() },
  { slug: "fundus-theater", run: (_ctx: ScraperContext) => scrapeFundusTheater() },
  { slug: "galli-theater", run: (_ctx: ScraperContext) => scrapeGalliTheater() },
  { slug: "galli-theater-hamburg", run: (_ctx: ScraperContext) => scrapeGalliTheaterHamburg() },
  { slug: "gallus-theater", run: (_ctx: ScraperContext) => scrapeGallusTheater() },
  { slug: "garage-saarbruecken", run: (_ctx: ScraperContext) => scrapeGarageSaarbruecken() },
  { slug: "hafen-2-offenbach", run: (_ctx: ScraperContext) => scrapeHafen2() },
  { slug: "halle02", run: (_ctx: ScraperContext) => scrapeHalle02() },
  { slug: "hambacher-schloss", run: (_ctx: ScraperContext) => scrapeHambacherSchloss() },
  { slug: "hamburgische-staatsoper", run: (_ctx: ScraperContext) => scrapeHamburgischeStaatsoper() },
  { slug: "hamburger-kammeroper", run: (_ctx: ScraperContext) => scrapeHamburgerKammeroper() },
  { slug: "hamburger-kammerspiele", run: (_ctx: ScraperContext) => scrapeHamburgerKammerspiele() },
  { slug: "hamburger-kunsthalle", run: (_ctx: ScraperContext) => scrapeHamburgerKunsthalle() },
  { slug: "hamburger-studienbibliothek", run: (_ctx: ScraperContext) => scrapeHamburgerStudienbibliothek() },
  { slug: "hamburgmusik", run: (_ctx: ScraperContext) => scrapeHamburgMusik() },
  { slug: "hauptkirche-st-michaelis", run: (_ctx: ScraperContext) => scrapeHauptkircheStMichaelis() },
  { slug: "hauptkirche-st-jacobi", run: (_ctx: ScraperContext) => scrapeHauptkircheStJacobi() },
  { slug: "hauptkirche-st-katharinen", run: (_ctx: ScraperContext) => scrapeHauptkircheStKatharinen() },
  { slug: "hauptkirche-st-petri", run: (_ctx: ScraperContext) => scrapeHauptkircheStPetri() },
  { slug: "ensemble-resonanz", run: (_ctx: ScraperContext) => scrapeEnsembleResonanz() },
  { slug: "hamburger-puppentheater", run: (_ctx: ScraperContext) => scrapeHamburgerPuppentheater() },
  { slug: "hamburger-sprechwerk", run: (_ctx: ScraperContext) => scrapeHamburgerSprechwerk() },
  { slug: "hansa-theater", run: (_ctx: ScraperContext) => scrapeHansaTheater() },
  { slug: "harburger-theater", run: (_ctx: ScraperContext) => scrapeHarburgerTheater() },
  { slug: "heidelberger-fruehling", run: (_ctx: ScraperContext) => scrapeHeidelbergerFruehling() },
  { slug: "heizkraftwerk-hamburg", run: (_ctx: ScraperContext) => scrapeHeizkraftwerkHamburg() },
  { slug: "hdkv-heidelberg", run: (_ctx: ScraperContext) => scrapeHdkvHeidelberg() },
  { slug: "hlmd-darmstadt", run: (_ctx: ScraperContext) => scrapeHlmdDarmstadt() },
  { slug: "hohe-luft-schiff", run: (_ctx: ScraperContext) => scrapeHoheLuftschiff() },
  { slug: "imd-darmstadt", run: (_ctx: ScraperContext) => scrapeImdDarmstadt() },
  { slug: "imperial-theater", run: (_ctx: ScraperContext) => scrapeImperialTheater() },
  { slug: "jazzinstitut-darmstadt", run: (_ctx: ScraperContext) => scrapeJazzinstitutDarmstadt() },
  { slug: "kahh", run: (_ctx: ScraperContext) => scrapeKahh() },
  { slug: "karlstorkino", run: (ctx: ScraperContext) => scrapeKarlstorkino(ctx.proxy) },
  { slug: "karlstorbahnhof", run: (_ctx: ScraperContext) => scrapeKarlstorbahnhof() },
  { slug: "koerber-stiftung", run: (_ctx: ScraperContext) => scrapeKoerberStiftung() },
  { slug: "kampnagel", run: (_ctx: ScraperContext) => scrapeKampnagel() },
  { slug: "haus-am-dom", run: (ctx: ScraperContext) => scrapeHausAmDom(ctx.proxy) },
  { slug: "hessisches-staatsballett", run: (_ctx: ScraperContext) => scrapeHessischesStaatsballett() },
  { slug: "hessisches-staatstheater-wiesbaden", run: (_ctx: ScraperContext) => scrapeStaatstheaterWiesbaden() },
  { slug: "hfmdk", run: (_ctx: ScraperContext) => scrapeHfmdk() },
  { slug: "holzhausenschloesschen", run: (_ctx: ScraperContext) => scrapeHolzhausenschloesschen() },
  { slug: "hr-bigband", run: (_ctx: ScraperContext) => scrapeHrBigband() },
  { slug: "hr-sinfonieorchester", run: (_ctx: ScraperContext) => scrapeHrSinfonieorchester() },
  { slug: "hsfk-frankfurt", run: (_ctx: ScraperContext) => scrapeHsfkFrankfurt() },
  { slug: "hugenottenhalle", run: (_ctx: ScraperContext) => scrapeHugenottenhalle() },
  { slug: "institut-francais-frankfurt", run: (_ctx: ScraperContext) => scrapeInstitutFrancaisFrankfurt() },
  { slug: "institut-fuer-sozialforschung", run: (_ctx: ScraperContext) => scrapeInstitutFuerSozialforschung() },
  { slug: "instituto-cervantes-frankfurt", run: (_ctx: ScraperContext) => scrapeInstitutoCervantesFrankfurt() },
  { slug: "internationales-theater", run: (_ctx: ScraperContext) => scrapeInternationalesTheater() },
  { slug: "jazz-frankfurt", run: (_ctx: ScraperContext) => scrapeJazzFrankfurt() },
  { slug: "jazz-palmengarten", run: (_ctx: ScraperContext) => scrapeJazzPalmengarten() },
  { slug: "jazzkeller", run: (_ctx: ScraperContext) => scrapeJazzkeller() },
  { slug: "juedische-gemeinde-frankfurt", run: (_ctx: ScraperContext) => scrapeJuedischeGemeinde() },
  { slug: "karl-marx-buchhandlung", run: (_ctx: ScraperContext) => scrapeKarlMarxBuchhandlung() },
  { slug: "kellertheater-frankfurt", run: (_ctx: ScraperContext) => scrapeKellertheaterFrankfurt() },
  { slug: "kellertheater-hamburg", run: (_ctx: ScraperContext) => scrapeKellertheaterHamburg() },
  { slug: "klabauter-theater", run: (_ctx: ScraperContext) => scrapeKlabauterTheater() },
  { slug: "kunsthalle-mainz", run: (_ctx: ScraperContext) => scrapeKunsthalleMainz() },
  { slug: "kino-koeppern", run: (_ctx: ScraperContext) => scrapeKinoKoeppern() },
  { slug: "kirchenmusik-dreikoenig", run: (_ctx: ScraperContext) => scrapeKirchenmusikDreikoenig() },
  { slug: "komoedie-frankfurt", run: (_ctx: ScraperContext) => scrapeKomoedieFrankfurt() },
  { slug: "komoedie-winterhuder-faehrhaus", run: (_ctx: ScraperContext) => scrapeKomoedieWinterhuderFaehrhaus() },
  { slug: "kronberg-academy", run: (_ctx: ScraperContext) => scrapeKronbergAcademy() },
  { slug: "kulturnetz-landau", run: (_ctx: ScraperContext) => scrapeKulturnetzLandau() },
  { slug: "kunsthalle-darmstadt", run: (_ctx: ScraperContext) => scrapeKunsthalleDarmstadt() },
  { slug: "kurpfaelzisches-museum", run: (_ctx: ScraperContext) => scrapeKurpfaelzischesMuseum() },
  { slug: "landau-de", run: (_ctx: ScraperContext) => scrapeLandauDe() },
  { slug: "landinsicht-buchladen", run: (_ctx: ScraperContext) => scrapeLandinsichtBuchladen() },
  { slug: "landungsbruecken", run: (_ctx: ScraperContext) => scrapeLandungsbruecken() },
  { slug: "lichthof-theater", run: (_ctx: ScraperContext) => scrapeLichthofTheater() },
  { slug: "lichtmess-kino", run: (_ctx: ScraperContext) => scrapeLichtmessKino() },
  { slug: "lichtwark-theater", run: (_ctx: ScraperContext) => scrapeLichtwarkTheater() },
  { slug: "literaturhaus-darmstadt", run: (_ctx: ScraperContext) => scrapeLiteraturhausDarmstadt() },
  { slug: "literaturhaus-frankfurt", run: (_ctx: ScraperContext) => scrapeLiteraturhaus() },
  { slug: "literaturhaus-hamburg", run: (_ctx: ScraperContext) => scrapeLiteraturhausHamburg() },
  { slug: "mainaeppelhaus-lohrberg", run: (_ctx: ScraperContext) => scrapeMainaeppelhausLohrberg() },
  { slug: "lutherkirche-wiesbaden", run: (_ctx: ScraperContext) => scrapeLutherkircheWiesbaden() },
  { slug: "malsehn", run: (_ctx: ScraperContext) => scrapeMalsehn() },
  { slug: "mampf", run: (_ctx: ScraperContext) => scrapeMampf() },
  { slug: "musicstar-norderstedt", run: (_ctx: ScraperContext) => scrapeMusicstarNorderstedt() },
  { slug: "mathildenhoehe", run: (_ctx: ScraperContext) => scrapeMathildenhoehe() },
  { slug: "monsun-theater", run: (_ctx: ScraperContext) => scrapeMonsunTheater() },
  { slug: "mousonturm", run: (_ctx: ScraperContext) => scrapeMousonturm() },
  { slug: "mut-theater", run: (_ctx: ScraperContext) => scrapeMutTheater() },
  { slug: "cineamo-frankfurt-region", run: (_ctx: ScraperContext) => scrapeCineamo() },
  { slug: "kinoheld-frankfurt-region", run: (_ctx: ScraperContext) => scrapeKinoheld() },
  { slug: "museums-frankfurt", run: (ctx: ScraperContext) => scrapeMuseumsFrankfurt(ctx) },
  { slug: "museumsuferfest", run: (_ctx: ScraperContext) => scrapeMuseumsuferfest() },
  { slug: "deichtorhallen", run: (ctx: ScraperContext) => scrapeDeichtorhallen(ctx) },
  { slug: "mkg-hamburg", run: (ctx: ScraperContext) => scrapeMkgHamburg(ctx) },
  { slug: "markk", run: (_ctx: ScraperContext) => scrapeMarkkHamburg() },
  { slug: "museums-hamburg", run: (ctx: ScraperContext) => scrapeShmhMuseums(ctx) },
  { slug: "museum-wiesbaden", run: (_ctx: ScraperContext) => scrapeMuseumWiesbaden() },
  { slug: "museum-reinhard-ernst", run: (_ctx: ScraperContext) => scrapeMuseumRe() },
  { slug: "sammlung-prinzhorn", run: (_ctx: ScraperContext) => scrapeSammlungPrinzhorn() },
  { slug: "staatstheater-darmstadt", run: (_ctx: ScraperContext) => scrapeStaatstheaterDarmstadt() },
  { slug: "staatstheater-mainz", run: (_ctx: ScraperContext) => scrapeStaatstheaterMainz() },
  { slug: "staatstheater-saarland", run: (_ctx: ScraperContext) => scrapeStaatstheaterSaarland() },
  { slug: "stiftung-hg", run: (_ctx: ScraperContext) => scrapeStiftungHg() },
  { slug: "murnau-filmtheater", run: (_ctx: ScraperContext) => scrapeMurnauFilmtheater() },
  { slug: "musikschule-frankfurt", run: (_ctx: ScraperContext) => scrapeMusikschuleFrankfurt() },
  { slug: "naxos-hallenkonzerte", run: (_ctx: ScraperContext) => scrapeNaxos() },
  { slug: "naxos-kino", run: (_ctx: ScraperContext) => scrapeNaxosKino() },
  { slug: "neues-theater-hoechst", run: (_ctx: ScraperContext) => scrapeNeuesTheaterHoechst() },
  { slug: "nhm-mainz", run: (_ctx: ScraperContext) => scrapeNhmMainz() },
  { slug: "nippon-connection", run: (_ctx: ScraperContext) => scrapeNipponConnection() },
  { slug: "normative-orders", run: (_ctx: ScraperContext) => scrapeNormativeOrders() },
  { slug: "openbooks-frankfurt", run: (_ctx: ScraperContext) => scrapeOpenBooks() },
  { slug: "opernloft", run: (_ctx: ScraperContext) => scrapeOpernloft() },
  { slug: "ohnsorg-theater", run: (_ctx: ScraperContext) => scrapeOhnsorgTheater() },
  { slug: "oper-frankfurt", run: (_ctx: ScraperContext) => scrapeOperFrankfurt() },
  { slug: "oper-frankfurt-konzerte", run: (_ctx: ScraperContext) => scrapeOperFrankfurtKonzerte() },
  { slug: "orfeos-erben", run: (_ctx: ScraperContext) => scrapeOrfeosErben() },
  { slug: "papageno-musiktheater", run: (_ctx: ScraperContext) => scrapePapagenoMusiktheater() },
  { slug: "pfalz-de", run: (ctx: ScraperContext) => scrapePfalzDe(ctx.proxy) },
  { slug: "polytechnische-gesellschaft", run: (_ctx: ScraperContext) => scrapePolytechnische() },
  { slug: "programmkino-rex", run: (_ctx: ScraperContext) => scrapeProgrammkinoRex() },
  { slug: "pupille", run: (_ctx: ScraperContext) => scrapePupille() },
  { slug: "rheingau-musikfestival", run: (_ctx: ScraperContext) => scrapeRheingauFestival() },
  { slug: "rls-hessen", run: (_ctx: ScraperContext) => scrapeRlsHessen() },
  { slug: "roemerberggespraeche", run: (_ctx: ScraperContext) => scrapeRoemerberggespraeche() },
  { slug: "romanfabrik", run: (_ctx: ScraperContext) => scrapeRomanfabrik() },
  { slug: "rptu-campuskultur", run: (_ctx: ScraperContext) => scrapeRptuCampuskultur() },
  { slug: "savoy-filmtheater", run: (_ctx: ScraperContext) => scrapeSavoyFilmtheater() },
  { slug: "schauspiel-frankfurt", run: (_ctx: ScraperContext) => scrapeSchauspielFrankfurt() },
  { slug: "schmidts-tivoli", run: (_ctx: ScraperContext) => scrapeSchmidtsTivoli() },
  { slug: "sigmund-freud-institut", run: (_ctx: ScraperContext) => scrapeSigmundFreudInstitut() },
  { slug: "st-pauli-theater", run: (_ctx: ScraperContext) => scrapeStPauliTheater() },
  { slug: "stabi-hamburg", run: (ctx: ScraperContext) => scrapeStabiHamburg(ctx.proxy) },
  { slug: "steife-brise", run: (_ctx: ScraperContext) => scrapeSteifeBrise() },
  { slug: "sperrstunde-hamburg", run: (_ctx: ScraperContext) => scrapeSperrstunde() },
  { slug: "st-katharinen", run: (_ctx: ScraperContext) => scrapeStKatharinen() },
  { slug: "stadtbuecherei-frankfurt", run: (ctx: ScraperContext) => scrapeStadtbuechereiFrankfurt(ctx.proxy) },
  { slug: "stalburg-theater", run: (_ctx: ScraperContext) => scrapeStalburgTheater() },
  { slug: "suew", run: (_ctx: ScraperContext) => scrapeSuew() },
  { slug: "theater-im-pariser-hof", run: (_ctx: ScraperContext) => scrapePariserHof() },
  { slug: "taeter-theater", run: (_ctx: ScraperContext) => scrapeTaeterTheater() },
  { slug: "taunale-oberursel", run: (_ctx: ScraperContext) => scrapeTaunaleOberursel() },
  { slug: "thalia-theater", run: (_ctx: ScraperContext) => scrapeThaliaTheater() },
  { slug: "theater-das-zimmer", run: (_ctx: ScraperContext) => scrapeTheaterDasZimmer() },
  { slug: "theaterdeck", run: (_ctx: ScraperContext) => scrapeTheaterdeck() },
  { slug: "theater-marschnerstrasse", run: (_ctx: ScraperContext) => scrapeTheaterMarschnerstrasse() },
  { slug: "theater-alte-bruecke", run: (_ctx: ScraperContext) => scrapeTheaterAlteBruecke() },
  { slug: "theater-fuer-kinder", run: (_ctx: ScraperContext) => scrapeTheaterFuerKinder() },
  { slug: "theater-heidelberg", run: (_ctx: ScraperContext) => scrapeTheaterHeidelberg() },
  { slug: "theater-lempenfieber", run: (_ctx: ScraperContext) => scrapeTheaterLempenfieber() },
  { slug: "theater-moller-haus", run: (_ctx: ScraperContext) => scrapeTheaterMollerHaus() },
  { slug: "theater-willy-praml", run: (_ctx: ScraperContext) => scrapeTheaterWillyPraml() },
  { slug: "theaterhaus-frankfurt", run: (_ctx: ScraperContext) => scrapeTheaterhausFrankfurt() },
  { slug: "theaterschiff-hamburg", run: (_ctx: ScraperContext) => scrapeTheaterschiffHamburg() },
  { slug: "tigerpalast-variete", run: (_ctx: ScraperContext) => scrapeTigerpalastVariete() },
  { slug: "uni-heidelberg-ringvorlesung", run: (_ctx: ScraperContext) => scrapeUniHeidelbergRingvorlesung() },
  { slug: "tu-darmstadt-vortraege", run: (_ctx: ScraperContext) => scrapeTuDarmstadtVortraege() },
  { slug: "tip-darmstadt", run: (_ctx: ScraperContext) => scrapeTipDarmstadt() },
  { slug: "unimedizin-frankfurt", run: (ctx: ScraperContext) => scrapeUnimedizinFrankfurt(ctx.proxy) },
  { slug: "union-club-frankfurt", run: (ctx: ScraperContext) => scrapeUnionClubFrankfurt(ctx.proxy) },
  { slug: "velvets-theater", run: (_ctx: ScraperContext) => scrapeVelvetsTheater() },
  { slug: "volksbuehne-frankfurt", run: (_ctx: ScraperContext) => scrapeVolksbuehneFrankfurt() },
  { slug: "waggong", run: (_ctx: ScraperContext) => scrapeWaggong() },
  { slug: "wdc2026", run: (ctx: ScraperContext) => scrapeWdc2026(ctx.proxy) },
  { slug: "ypsilon-buchladen", run: (_ctx: ScraperContext) => scrapeYpsilonBuchladen() },
  { slug: "zeise-open-air", run: (_ctx: ScraperContext) => scrapeZeiseOpenAir() },
  { slug: "zimmertheater-heidelberg", run: (_ctx: ScraperContext) => scrapeZimmertheaterHeidelberg() },
];

export {
  scrapeAkademieWissenschaftenHamburg,
  scrapeAlabamaKino,
  scrapeAlmaHoppesLustspielhaus,
  scrapeAlteOper,
  scrapeAltonaerTheater,
  scrapeAndreasKoehs,
  scrapeArthouseKinos,
  scrapeAstorFrankfurt,
  scrapeAstorHafencity,
  scrapeAutorenbuchhandlungMarx,
  scrapeBadHomburgSchloss,
  scrapeBadSoden,
  scrapeBadVilbelOpenAirKino,
  scrapeBergischLive,
  scrapeBessungerKnabenschule,
  scrapeBnaiBrithFrankfurt,
  scrapeBoellHessen,
  scrapeBrotfabrik,
  scrapeBuergeruniversitaet,
  scrapeCaligariWiesbaden,
  scrapeCameraZwo,
  scrapeCentralkomitee,
  scrapeCentralstationDarmstadt,
  scrapeCinestarMainz,
  scrapeCinestarMetropolis,
  scrapeCinestarRemscheid,
  scrapeCinestarSaarbruecken,
  scrapeCitydomeDarmstadt,
  scrapeClubVoltaire,
  scrapeComedyClubFrankfurt,
  scrapeCrespoFoundation,
  scrapeDaiHeidelberg,
  scrapeDeichtorhallen,
  scrapeDenkbar,
  scrapeDeutscheAkademieDarmstadt,
  scrapeDeutschesApothekenMuseum,
  scrapeDeutschesSchauspielhaus,
  scrapeDfgFrankfurt,
  scrapeDie2teHeimat,
  scrapeDieKaes,
  scrapeDieSchmiere,
  scrapeDigFrankfurt,
  scrapeDramatischeBuehne,
  scrapeDresdenFrankfurtDanceCompany,
  scrapeDrHochs,
  scrapeEnglishTheatreFrankfurt,
  scrapeEnglishTheatreHamburg,
  scrapeEnjoyJazz,
  scrapeEnsembleModern,
  scrapeEnsembleResonanz,
  scrapeErnstDeutschTheater,
  scrapeEschbornK,
  scrapeEvangelischeAkademie,
  scrapeFesHessen,
  scrapeFgzStreitclub,
  scrapeFilmforumHoechst,
  scrapeFilmhausSaarbruecken,
  scrapeFilmkreisDarmstadt,
  scrapeFirstStageTheater,
  scrapeForschungskollegHumanwissenschaften,
  scrapeFrankfurterSparkasse,
  scrapeFrankfurtUas,
  scrapeFundusTheater,
  scrapeGalliTheater,
  scrapeGalliTheaterHamburg,
  scrapeGallusTheater,
  scrapeHafen2,
  scrapeHalbneunTheater,
  scrapeHalle02,
  scrapeHambacherSchloss,
  scrapeHamburgerKammeroper,
  scrapeHamburgerKammerspiele,
  scrapeHamburgerKunsthalle,
  scrapeHamburgerPuppentheater,
  scrapeHamburgerSprechwerk,
  scrapeHamburgerStudienbibliothek,
  scrapeHamburgischeStaatsoper,
  scrapeHamburgMusik,
  scrapeHansaTheater,
  scrapeHarburgerTheater,
  scrapeHauptkircheStJacobi,
  scrapeHauptkircheStKatharinen,
  scrapeHauptkircheStMichaelis,
  scrapeHauptkircheStPetri,
  scrapeHausAmDom,
  scrapeHdkvHeidelberg,
  scrapeHeidelbergerFruehling,
  scrapeHeizkraftwerkHamburg,
  scrapeHessischesStaatsballett,
  scrapeHfmdk,
  scrapeHlmdDarmstadt,
  scrapeHoheLuftschiff,
  scrapeHolzhausenschloesschen,
  scrapeHrBigband,
  scrapeHrSinfonieorchester,
  scrapeHsfkFrankfurt,
  scrapeImdDarmstadt,
  scrapeImperialTheater,
  scrapeInstitutFrancaisFrankfurt,
  scrapeInstitutFuerSozialforschung,
  scrapeInstitutoCervantesFrankfurt,
  scrapeInternationalesTheater,
  scrapeJazzFrankfurt,
  scrapeJazzinstitutDarmstadt,
  scrapeJazzkeller,
  scrapeJazzPalmengarten,
  scrapeJuedischeGemeinde,
  scrapeKahh,
  scrapeKammerspieleWiesbaden,
  scrapeKampnagel,
  scrapeKarlMarxBuchhandlung,
  scrapeKarlstorbahnhof,
  scrapeKarlstorkino,
  scrapeKellertheaterFrankfurt,
  scrapeKellertheaterHamburg,
  scrapeKinoKoeppern,
  scrapeKirchenmusikDreikoenig,
  scrapeKlabauterTheater,
  scrapeKoerberStiftung,
  scrapeKomoedieFrankfurt,
  scrapeKomoedieWinterhuderFaehrhaus,
  scrapeKronbergAcademy,
  scrapeKulturnetzLandau,
  scrapeKunsthalleDarmstadt,
  scrapeKurpfaelzischesMuseum,
  scrapeLandauDe,
  scrapeLandinsichtBuchladen,
  scrapeLandungsbruecken,
  scrapeLichthofTheater,
  scrapeLichtwarkTheater,
  scrapeLiteraturhaus,
  scrapeLiteraturhausDarmstadt,
  scrapeLiteraturhausHamburg,
  scrapeMainaeppelhausLohrberg,
  scrapeMalsehn,
  scrapeMampf,
  scrapeMarkkHamburg,
  scrapeMathildenhoehe,
  scrapeMkgHamburg,
  scrapeMonsunTheater,
  scrapeMousonturm,
  scrapeMurnauFilmtheater,
  scrapeMuseumsFrankfurt,
  scrapeMuseumsuferfest,
  scrapeMusikschuleFrankfurt,
  scrapeMutTheater,
  scrapeNaxos,
  scrapeNaxosKino,
  scrapeNeuesTheaterHoechst,
  scrapeNipponConnection,
  scrapeNormativeOrders,
  scrapeOpenBooks,
  scrapeOperFrankfurt,
  scrapeOperFrankfurtKonzerte,
  scrapeOpernloft,
  scrapeOrfeosErben,
  scrapePapagenoMusiktheater,
  scrapePfalzDe,
  scrapePolytechnische,
  scrapeProgrammkinoRex,
  scrapePupille,
  scrapeRheingauFestival,
  scrapeRlsHessen,
  scrapeRoemerberggespraeche,
  scrapeRoentgenMuseum,
  scrapeRomanfabrik,
  scrapeRptuCampuskultur,
  scrapeSaarlandmuseum,
  scrapeSammlungPrinzhorn,
  scrapeSavoyFilmtheater,
  scrapeSchauspielFrankfurt,
  scrapeSchlachthofWiesbaden,
  scrapeSchmidtsTivoli,
  scrapeShmhMuseums,
  scrapeSigmundFreudInstitut,
  scrapeStaatstheaterDarmstadt,
  scrapeStaatstheaterSaarland,
  scrapeStabiHamburg,
  scrapeStadtbuechereiFrankfurt,
  scrapeStalburgTheater,
  scrapeSteifeBrise,
  scrapeStiftungDemokratieSaarland,
  scrapeStKatharinen,
  scrapeStPauliTheater,
  scrapeSuew,
  scrapeTaeterTheater,
  scrapeTaunaleOberursel,
  scrapeThaliaTheater,
  scrapeTheaterAlteBruecke,
  scrapeTheaterDasZimmer,
  scrapeTheaterdeck,
  scrapeTheaterFuerKinder,
  scrapeTheaterHeidelberg,
  scrapeTheaterhausFrankfurt,
  scrapeTheaterLempenfieber,
  scrapeTheaterMarschnerstrasse,
  scrapeTheaterMollerHaus,
  scrapeTheaterschiffHamburg,
  scrapeTheaterWillyPraml,
  scrapeTigerpalastVariete,
  scrapeTipDarmstadt,
  scrapeTuDarmstadtVortraege,
  scrapeUniHeidelbergRingvorlesung,
  scrapeUnimedizinFrankfurt,
  scrapeUnionClubFrankfurt,
  scrapeVolksbuehneFrankfurt,
  scrapeVonDerHeydtMuseum,
  scrapeWaggong,
  scrapeWdc2026,
  scrapeYpsilonBuchladen,
  scrapeZimmertheaterHeidelberg,
};
