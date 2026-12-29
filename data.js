/* العقد / The Necklace — map data. Coordinates are approximate (lat, lon). */
"use strict";
window.IQD_DATA = (function () {
  // Dated sources for every real-world fact on the site.
  const SOURCES = {
    s_gara_eco: {
      pub: "Algérie Eco", date: "2026-02-01",
      title: "Le président Tebboune lance l'exploitation de la ligne ferroviaire Gara Djebilet–Tindouf–Béchar longue de 950 km",
      url: "https://algerie-eco.com/2026/02/01/le-president-tebboune-lance-lexploitation-de-la-ligne-ferroviaire-gara-djebilet-tindouf-bechar-longue-de-950-km/"
    },
    s_gara_uic: {
      pub: "UIC eNews", date: "2026-02-04",
      title: "Algeria inaugurates the new Béchar–Tindouf–Gara Djebilet railway line",
      url: "https://uic.org/com/enews/article/algeria-inaugurates-the-new-bechar-tindouf-gara-djebilet-railway-line"
    },
    s_oran_bechar: {
      pub: "Algérie360", date: "2024-12-20",
      title: "SNTF : Reprise des trains de nuit entre Oran et Béchar",
      url: "https://www.algerie360.com/sntf-reprise-des-trains-de-nuit-entre-oran-et-bechar/"
    },
    s_rocade: {
      pub: "Observ'Algérie", date: "2026-02-09",
      title: "Après Gara Djebilet, l'Algérie attend 7 mégaprojets ferroviaires",
      url: "https://observalgerie.com/2026/02/09/economie/apres-gara-djebilet-lalgerie-attend-7-megaprojets-ferroviaires/"
    },
    s_tam_924: {
      pub: "Algérie360", date: "2026-10-23",
      title: "Train Alger–Tamanrasset : 924 km en chantier",
      url: "https://www.algerie360.com/train-alger-tamanrasset-924-km-chantier/"
    },
    s_tam_aps: {
      pub: "APS", date: "2026-12-15",
      title: "Installation d'un comité de pilotage pour le suivi de la réalisation de la ligne ferroviaire Laghouat–Tamanrasset",
      url: "https://www.aps.dz/fr/economie/habitat-et-infrastructure/mxp1in4k-installation-d-un-comite-de-pilotage-pour-le-suivi-de-la-realisation-de-la-ligne-ferroviaire-laghouat-tamanrasset"
    },
    s_tam_2028: {
      pub: "Dzair Tube", date: "2026-04-20",
      title: "Algeria sets 2028 launch for Algiers–Tamanrasset railway",
      url: "https://www.dzair-tube.dz/en/algeria-sets-2028-launch-for-algiers-tamanrasset-railway-as-strategic-southern-corridor-advances/"
    },
    s_wheat: {
      pub: "USDA Foreign Agricultural Service", date: "2026-12",
      title: "Grain: World Markets and Trade, December 2026 (Algeria wheat: ending stocks 5,156, consumption 12,575 thousand tonnes, 2026/27)",
      url: "https://apps.fas.usda.gov/psdonline/circulars/2026/12/grain.pdf"
    },
    s_water_tsa: {
      pub: "TSA", date: "2026-12-23",
      title: "Dessalement, transferts, barrages : l'Algérie mobilise 894 milliards de dinars pour l'eau (dams about 47% at end 2026; 19 plants, 3.6 million m³/day)",
      url: "https://www.tsa-algerie.com/dessalement-transferts-barrages-lalgerie-mobilise-894-milliards-de-dinars-pour-leau/"
    },
    s_desal_share: {
      pub: "Algérie Eco", date: "2026-04-06",
      title: "Algérie : Le dessalement couvre 42 % des besoins en eau potable",
      url: "https://algerie-eco.com/2026/04/06/algerie-le-dessalement-couvre-42-des-besoins-en-eau-potable/"
    }
  };
  const CHECKED = "2026-12-29"; // date the sources were last read

  // Algeria: places used by the lines (lat, lon, approx).
  const DZ = {
    tlemcen: [34.88, -1.32, "تلمسان", "Tlemcen"],
    oran: [35.70, -0.63, "وهران", "Oran"],
    sba: [35.19, -0.64, "سيدي بلعباس", "Sidi Bel Abbès"],
    naama: [33.27, -0.31, "النعامة", "Naâma"],
    ainsefra: [32.76, -0.58, "عين الصفراء", "Aïn Séfra"],
    bechar: [31.62, -2.22, "بشار", "Béchar"],
    abadla: [31.02, -2.73, "العبادلة", "Abadla"],
    tindouf: [27.67, -8.15, "تندوف", "Tindouf"],
    gara: [26.75, -7.30, "غار جبيلات", "Gara Djebilet"],
    algiers: [36.75, 3.06, "الجزائر العاصمة", "Algiers"],
    blida: [36.47, 2.83, "البليدة", "Blida"],
    ksar: [35.89, 2.75, "قصر البخاري", "Ksar El Boukhari"],
    boughezoul: [35.70, 2.85, "بوغزول", "Boughezoul"],
    djelfa: [34.67, 3.26, "الجلفة", "Djelfa"],
    laghouat: [33.80, 2.86, "الأغواط", "Laghouat"],
    ghardaia: [32.49, 3.67, "غرداية", "Ghardaïa"],
    meniaa: [30.58, 2.88, "المنيعة", "El Meniaa"],
    insalah: [27.19, 2.48, "عين صالح", "In Salah"],
    tam: [22.79, 5.52, "تمنراست", "Tamanrasset"],
    constantine: [36.36, 6.61, "قسنطينة", "Constantine"],
    annaba: [36.90, 7.76, "عنابة", "Annaba"]
  };

  // status: existing | building | planned | unclear
  const LINES = [
    { id: "rocade", status: "existing", path: ["tlemcen", "oran", "algiers", "constantine", "annaba"],
      ar: "الخط الشمالي (شرق–غرب) من تلمسان إلى عنابة، نحو 1250 كم. قائم، وبعض أجزائه قيد التحديث.",
      en: "Northern east–west line, Tlemcen to Annaba, about 1,250 km. In service; some sections are being modernised.",
      src: ["s_rocade"] },
    { id: "oranbechar", status: "existing", path: ["oran", "sba", "naama", "ainsefra", "bechar"],
      ar: "وهران – بشار. قائم، وفيه قطارات ليلية للمسافرين.",
      en: "Oran – Béchar. In service, with night passenger trains.",
      src: ["s_oran_bechar"] },
    { id: "gara", status: "existing", path: ["bechar", "abadla", "tindouf", "gara"],
      ar: "بشار – تندوف – غار جبيلات، 950 كم. افتُتح في 1 فبراير 2026 للبضائع والمسافرين.",
      en: "Béchar – Tindouf – Gara Djebilet, 950 km. Opened on 1 February 2026 for freight and passengers.",
      src: ["s_gara_eco", "s_gara_uic"] },
    { id: "tam_north", status: "unclear", path: ["algiers", "blida", "ksar"],
      ar: "الجزائر – قصر البخاري: المصدر يقول إن القطار يصل الأغواط، لكنه لا يفصّل حالة مقطع الشفة – قصر البخاري.",
      en: "Algiers – Ksar El Boukhari: the source says trains already reach Laghouat, but does not detail the Chiffa – Ksar El Boukhari section.",
      src: ["s_tam_924"] },
    { id: "tam_build", status: "building", path: ["ksar", "boughezoul"],
      ar: "قصر البخاري – بوغزول، 42 كم. قيد الإنجاز.",
      en: "Ksar El Boukhari – Boughezoul, 42 km. Under construction.",
      src: ["s_tam_924"] },
    { id: "tam_open", status: "existing", path: ["boughezoul", "djelfa", "laghouat"],
      ar: "بوغزول – الجلفة – الأغواط، نحو 250 كم. في الخدمة منذ أكتوبر 2023.",
      en: "Boughezoul – Djelfa – Laghouat, about 250 km. In service since October 2023.",
      src: ["s_tam_924"] },
    { id: "tam_plan", status: "planned", path: ["laghouat", "ghardaia", "meniaa", "insalah", "tam"],
      ar: "الأغواط – غرداية – المنيعة – عين صالح – تمنراست. مخطط: لا خط بعد إلى غرداية أو تمنراست، والتشغيل الكامل مستهدف نهاية 2028.",
      en: "Laghouat – Ghardaïa – El Meniaa – In Salah – Tamanrasset. Planned: no line yet to Ghardaïa or Tamanrasset; full service targeted for end 2028.",
      src: ["s_tam_924", "s_tam_aps", "s_tam_2028"] }
  ];

  // Our ideas, never shown as real.
  const PROPOSALS = [
    { id: "water", path: ["oran", "sba", "naama", "ainsefra", "bechar", "abadla", "tindouf"],
      ar: "قطار الماء", en: "Water train" },
    { id: "food", path: ["algiers", "blida", "ksar", "boughezoul", "djelfa", "laghouat"],
      ar: "قطار الغذاء", en: "Food train" },
    { id: "med", path: ["constantine", "algiers", "oran"],
      ar: "قطار الدواء", en: "Medicine train" }
  ];

  // 49 sample beads in 7 groups. Samples only, not members of anything.
  const GROUPS = [
    { id: "g1", ar: "شمال إفريقيا والساحل", en: "North Africa & Sahel", beads: [
      ["الجزائر", "Algiers", 36.75, 3.06], ["تونس", "Tunis", 36.81, 10.18], ["طرابلس", "Tripoli", 32.89, 13.19],
      ["القاهرة", "Cairo", 30.04, 31.24], ["الخرطوم", "Khartoum", 15.50, 32.56], ["نيامي", "Niamey", 13.51, 2.11],
      ["نواكشوط", "Nouakchott", 18.08, -15.98]] },
    { id: "g2", ar: "غرب ووسط إفريقيا", en: "West & Central Africa", beads: [
      ["داكار", "Dakar", 14.72, -17.47], ["باماكو", "Bamako", 12.64, -8.00], ["أبيدجان", "Abidjan", 5.36, -4.01],
      ["أكرا", "Accra", 5.60, -0.19], ["لاغوس", "Lagos", 6.52, 3.38], ["دوالا", "Douala", 4.05, 9.70],
      ["كينشاسا", "Kinshasa", -4.44, 15.27]] },
    { id: "g3", ar: "شرق وجنوب إفريقيا", en: "East & Southern Africa", beads: [
      ["أديس أبابا", "Addis Ababa", 9.03, 38.74], ["نيروبي", "Nairobi", -1.29, 36.82], ["دار السلام", "Dar es Salaam", -6.79, 39.21],
      ["لوساكا", "Lusaka", -15.39, 28.32], ["مابوتو", "Maputo", -25.97, 32.57], ["جوهانسبرغ", "Johannesburg", -26.20, 28.05],
      ["أنتاناناريفو", "Antananarivo", -18.88, 47.51]] },
    { id: "g4", ar: "غرب ووسط آسيا", en: "West & Central Asia", beads: [
      ["إسطنبول", "Istanbul", 41.01, 28.98], ["عمّان", "Amman", 31.95, 35.93], ["الرياض", "Riyadh", 24.71, 46.68],
      ["مسقط", "Muscat", 23.59, 58.41], ["طهران", "Tehran", 35.69, 51.39], ["طشقند", "Tashkent", 41.30, 69.24],
      ["كراتشي", "Karachi", 24.86, 67.01]] },
    { id: "g5", ar: "جنوب وشرق آسيا", en: "South & East Asia", beads: [
      ["دكا", "Dhaka", 23.81, 90.41], ["مومباي", "Mumbai", 19.08, 72.88], ["كوالالمبور", "Kuala Lumpur", 3.14, 101.69],
      ["جاكرتا", "Jakarta", -6.21, 106.85], ["مانيلا", "Manila", 14.60, 120.98], ["شنغهاي", "Shanghai", 31.23, 121.47],
      ["سيول", "Seoul", 37.57, 126.98]] },
    { id: "g6", ar: "أوروبا", en: "Europe", beads: [
      ["لشبونة", "Lisbon", 38.72, -9.14], ["مدريد", "Madrid", 40.42, -3.70], ["مرسيليا", "Marseille", 43.30, 5.37],
      ["روما", "Rome", 41.90, 12.50], ["فيينا", "Vienna", 48.21, 16.37], ["برلين", "Berlin", 52.52, 13.40],
      ["ستوكهولم", "Stockholm", 59.33, 18.07]] },
    { id: "g7", ar: "الأمريكتان وأوقيانوسيا", en: "Americas & Oceania", beads: [
      ["مكسيكو", "Mexico City", 19.43, -99.13], ["بوغوتا", "Bogotá", 4.71, -74.07], ["ليما", "Lima", -12.05, -77.04],
      ["ساو باولو", "São Paulo", -23.55, -46.63], ["بوينس آيرس", "Buenos Aires", -34.60, -58.38], ["مونتريال", "Montréal", 45.50, -73.57],
      ["سيدني", "Sydney", -33.87, 151.21]] }
  ];

  const SECTORS = [
    { id: "water", ar: "الماء", en: "Water", icon: "💧" },
    { id: "food", ar: "الغذاء", en: "Food", icon: "🌾" },
    { id: "health", ar: "الصحة", en: "Health", icon: "✚" },
    { id: "energy", ar: "الطاقة", en: "Energy", icon: "⚡" },
    { id: "housing", ar: "السكن", en: "Housing", icon: "⌂" },
    { id: "education", ar: "التعليم", en: "Education", icon: "✎" },
    { id: "transport", ar: "النقل", en: "Transport", icon: "⇄" }
  ];

  // real national figures for the Algeria bead (see SOURCES); months = ending stocks / (consumption / 12)
  const REAL = { wheatEnd: 5156, wheatUse: 12575, wheatTarget: 6, damsPct: 47, desalShare: 42, desalFlow: 3.6 };
  return { REAL, SOURCES, CHECKED, DZ, LINES, PROPOSALS, GROUPS, SECTORS };
})();
