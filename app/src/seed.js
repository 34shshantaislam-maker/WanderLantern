// Offline seed catalog copied from ../shared/data.js by scripts/sync-seed.mjs.
// Used when the API is unreachable so tours still browse offline.
// WanderLantern seed data — 25 spots, 75 packages (3 per spot), blog, reviews, offers.
// Shared by web and server. Prices in BDT per person.
export const SPOTS = [
 {
  "id": "coxs-bazar",
  "name": "Cox's Bazar",
  "nameBn": "কক্সবাজার",
  "region": "Chattogram",
  "type": "sea",
  "lat": 21.4272,
  "lon": 91.985,
  "basePrice": 4500,
  "baseDays": 3,
  "rating": 4.8,
  "desc": "The world's longest natural sea beach — sunrise walks, Laboni to Himchari marine drive and fresh seafood.",
  "descBn": "বিশ্বের দীর্ঘতম প্রাকৃতিক সমুদ্র সৈকত — সূর্যোদয়, মেরিন ড্রাইভ আর তাজা সি-ফুড।",
  "highlights": [
   "Laboni Beach sunrise",
   "Marine Drive",
   "Himchari waterfall",
   "Seafood dinner"
  ],
  "seed": 1
 },
 {
  "id": "saint-martin",
  "name": "Saint Martin",
  "nameBn": "সেন্ট মার্টিন",
  "region": "Chattogram",
  "type": "island",
  "lat": 20.627,
  "lon": 92.322,
  "basePrice": 6500,
  "baseDays": 3,
  "rating": 4.9,
  "desc": "Bangladesh's only coral island — crystal water, coconut groves and Chhera Dwip boat trips.",
  "descBn": "বাংলাদেশের একমাত্র প্রবাল দ্বীপ — স্বচ্ছ পানি, নারকেল বাগান আর ছেঁড়া দ্বীপ।",
  "highlights": [
   "Coral beach",
   "Chhera Dwip boat",
   "Coconut grove",
   "Sunset point"
  ],
  "seed": 2
 },
 {
  "id": "sajek",
  "name": "Sajek",
  "nameBn": "সাজেক",
  "region": "Rangamati",
  "type": "hill",
  "lat": 23.3819,
  "lon": 92.2938,
  "basePrice": 5500,
  "baseDays": 3,
  "rating": 4.8,
  "desc": "Sea of clouds above the hills of Rangamati, tribal villages and Konglak peak views.",
  "descBn": "মেঘের সাগর, পাহাড়ি গ্রাম আর কংলাক পাহাড়ের দৃশ্য।",
  "highlights": [
   "Sea of clouds",
   "Konglak peak",
   "Tribal village",
   "Helipad sunset"
  ],
  "seed": 3
 },
 {
  "id": "bandarban",
  "name": "Bandarban",
  "nameBn": "বান্দরবান",
  "region": "Chattogram",
  "type": "hill",
  "lat": 22.1953,
  "lon": 92.2184,
  "basePrice": 6000,
  "baseDays": 4,
  "rating": 4.7,
  "desc": "Nilachal, Meghla and hill roads through Bangladesh's most scenic hill district.",
  "descBn": "নীলাচল, মেঘলা আর পাহাড়ি পথের সবচেয়ে সুন্দর জেলা।",
  "highlights": [
   "Nilachal",
   "Meghla",
   "Golden Temple",
   "Hill road drive"
  ],
  "seed": 4
 },
 {
  "id": "rangamati",
  "name": "Rangamati",
  "nameBn": "রাঙামাটি",
  "region": "Chattogram",
  "type": "river",
  "lat": 22.7324,
  "lon": 92.2985,
  "basePrice": 4000,
  "baseDays": 2,
  "rating": 4.6,
  "desc": "Kaptai Lake boat rides, hanging bridge and indigenous culture by the water.",
  "descBn": "কাপ্তাই লেকে নৌকা, ঝুলন্ত ব্রিজ আর পাহাড়ি সংস্কৃতি।",
  "highlights": [
   "Kaptai Lake boat",
   "Hanging bridge",
   "Tribal market",
   "Rajban Bihar"
  ],
  "seed": 5
 },
 {
  "id": "sylhet",
  "name": "Sylhet",
  "nameBn": "সিলেট",
  "region": "Sylhet",
  "type": "tea",
  "lat": 24.9045,
  "lon": 91.8611,
  "basePrice": 4200,
  "baseDays": 3,
  "rating": 4.6,
  "desc": "Tea gardens, shrines and green hills in the land of two leaves and a bud.",
  "descBn": "চা বাগান, মাজার আর সবুজ পাহাড়ের শহর।",
  "highlights": [
   "Tea garden walk",
   "Shah Jalal shrine",
   "Ratargul day trip",
   "Seven-colour tea"
  ],
  "seed": 6
 },
 {
  "id": "sundarbans",
  "name": "Sundarbans",
  "nameBn": "সুন্দরবন",
  "region": "Khulna",
  "type": "forest",
  "lat": 21.9497,
  "lon": 89.1833,
  "basePrice": 8500,
  "baseDays": 4,
  "rating": 4.9,
  "desc": "The world's largest mangrove forest — boat safari, deer, crocodiles and Royal Bengal tiger country.",
  "descBn": "বিশ্বের বৃহত্তম ম্যানগ্রোভ বন — নৌকা সাফারি, হরিণ আর বাঘের রাজ্য।",
  "highlights": [
   "Boat safari",
   "Kotka beach",
   "Wildlife watch",
   "Mangrove canal"
  ],
  "seed": 7
 },
 {
  "id": "kuakata",
  "name": "Kuakata",
  "nameBn": "কুয়াকাটা",
  "region": "Barisal",
  "type": "sea",
  "lat": 21.8136,
  "lon": 90.1188,
  "basePrice": 3800,
  "baseDays": 2,
  "rating": 4.5,
  "desc": "Daughter of the sea — watch both sunrise and sunset from one beach.",
  "descBn": "সাগরকন্যা — একই সৈকতে সূর্যোদয় ও সূর্যাস্ত।",
  "highlights": [
   "Sunrise + sunset",
   "Rakhine village",
   "Fishing boats",
   "Lal Kakrar Char"
  ],
  "seed": 8
 },
 {
  "id": "sreemangal",
  "name": "Sreemangal",
  "nameBn": "শ্রীমঙ্গল",
  "region": "Sylhet",
  "type": "tea",
  "lat": 24.3065,
  "lon": 91.7296,
  "basePrice": 3600,
  "baseDays": 2,
  "rating": 4.7,
  "desc": "Tea capital of Bangladesh — Lawachara rainforest, Madhabpur Lake and seven-layer tea.",
  "descBn": "বাংলাদেশের চা রাজধানী — লাউয়াছড়া বন আর সাত রঙের চা।",
  "highlights": [
   "Lawachara forest",
   "Madhabpur Lake",
   "Tea estate",
   "Seven-layer tea"
  ],
  "seed": 9
 },
 {
  "id": "tanguar-haor",
  "name": "Tanguar Haor",
  "nameBn": "টাঙ্গুয়ার হাওর",
  "region": "Sunamganj",
  "type": "haor",
  "lat": 25.1667,
  "lon": 91.0833,
  "basePrice": 4800,
  "baseDays": 2,
  "rating": 4.8,
  "desc": "Vast wetland under Meghalaya hills — houseboat nights, clear water and migratory birds.",
  "descBn": "মেঘালয় পাহাড়ের নিচে বিশাল হাওর — হাউসবোট আর স্বচ্ছ পানি।",
  "highlights": [
   "Houseboat night",
   "Watch tower",
   "Clear-water swim",
   "Bird watching"
  ],
  "seed": 10
 },
 {
  "id": "jaflong",
  "name": "Jaflong",
  "nameBn": "জাফলং",
  "region": "Sylhet",
  "type": "river",
  "lat": 25.1633,
  "lon": 92.0167,
  "basePrice": 3200,
  "baseDays": 1,
  "rating": 4.6,
  "desc": "Piyain river, stone collection boats and Khasi hills on the border.",
  "descBn": "পিয়াইন নদী, পাথর তোলা নৌকা আর খাসিয়া পাহাড়।",
  "highlights": [
   "Piyain river",
   "Khasi village",
   "Tea garden",
   "Border hills"
  ],
  "seed": 11
 },
 {
  "id": "ratargul",
  "name": "Ratargul",
  "nameBn": "রাতারগুল",
  "region": "Sylhet",
  "type": "forest",
  "lat": 25.0167,
  "lon": 91.9333,
  "basePrice": 3000,
  "baseDays": 1,
  "rating": 4.7,
  "desc": "Bangladesh's only freshwater swamp forest — silent boat rides under green canopy.",
  "descBn": "বাংলাদেশের একমাত্র মিঠাপানির জলাবন — নীরব নৌকা ভ্রমণ।",
  "highlights": [
   "Swamp forest boat",
   "Bird calls",
   "Green canopy",
   "Village walk"
  ],
  "seed": 12
 },
 {
  "id": "bichanakandi",
  "name": "Bichanakandi",
  "nameBn": "বিছনাকান্দি",
  "region": "Sylhet",
  "type": "waterfall",
  "lat": 25.1833,
  "lon": 91.9,
  "basePrice": 3400,
  "baseDays": 1,
  "rating": 4.6,
  "desc": "River, stones and waterfalls pouring from Meghalaya hills.",
  "descBn": "নদী, পাথর আর মেঘালয়ের ঝরনা।",
  "highlights": [
   "Stone river",
   "Waterfall view",
   "Boat ride",
   "Hill backdrop"
  ],
  "seed": 13
 },
 {
  "id": "lalakhal",
  "name": "Lalakhal",
  "nameBn": "লালাখাল",
  "region": "Sylhet",
  "type": "river",
  "lat": 25.1,
  "lon": 92.2333,
  "basePrice": 3300,
  "baseDays": 1,
  "rating": 4.5,
  "desc": "Emerald-green river between tea gardens and hills near the border.",
  "descBn": "চা বাগান আর পাহাড়ের মাঝে সবুজ নদী।",
  "highlights": [
   "Emerald river",
   "Boat ride",
   "Tea garden banks",
   "Hill view"
  ],
  "seed": 14
 },
 {
  "id": "khagrachari",
  "name": "Khagrachari",
  "nameBn": "খাগড়াছড়ি",
  "region": "Chattogram",
  "type": "hill",
  "lat": 23.1193,
  "lon": 91.9847,
  "basePrice": 4200,
  "baseDays": 3,
  "rating": 4.5,
  "desc": "Alutila cave, Risang waterfall and calm hill-town mornings.",
  "descBn": "আলুটিলা গুহা, রিসাং ঝরনা আর শান্ত পাহাড়ি শহর।",
  "highlights": [
   "Alutila cave",
   "Risang waterfall",
   "Horticulture park",
   "Tribal culture"
  ],
  "seed": 15
 },
 {
  "id": "nilgiri",
  "name": "Nilgiri",
  "nameBn": "নীলগিরি",
  "region": "Bandarban",
  "type": "hill",
  "lat": 21.8833,
  "lon": 92.3167,
  "basePrice": 5800,
  "baseDays": 2,
  "rating": 4.8,
  "desc": "One of Bangladesh's highest resorts — clouds below your balcony.",
  "descBn": "মেঘের উপরে থাকার অভিজ্ঞতা — বাংলাদেশের উঁচু রিসোর্ট।",
  "highlights": [
   "Cloud view",
   "Sunrise deck",
   "Hill road",
   "Starry night"
  ],
  "seed": 16
 },
 {
  "id": "boga-lake",
  "name": "Boga Lake",
  "nameBn": "বগা লেক",
  "region": "Bandarban",
  "type": "hill",
  "lat": 21.9833,
  "lon": 92.4833,
  "basePrice": 5200,
  "baseDays": 3,
  "rating": 4.7,
  "desc": "A mysterious crater lake high in the hills, reached by jeep and trek.",
  "descBn": "পাহাড়ের উঁচুতে রহস্যময় লেক — জিপ আর ট্রেকিং।",
  "highlights": [
   "Crater lake",
   "Jeep ride",
   "Tribal village",
   "Trek trail"
  ],
  "seed": 17
 },
 {
  "id": "keokradong",
  "name": "Keokradong",
  "nameBn": "কেওক্রাডং",
  "region": "Bandarban",
  "type": "hill",
  "lat": 21.95,
  "lon": 92.5167,
  "basePrice": 6800,
  "baseDays": 4,
  "rating": 4.8,
  "desc": "Trek to one of Bangladesh's highest peaks for a sea-of-clouds sunrise.",
  "descBn": "বাংলাদেশের অন্যতম উঁচু চূড়ায় ট্রেকিং ও মেঘের সূর্যোদয়।",
  "highlights": [
   "Summit trek",
   "Sea of clouds",
   "Boga Lake route",
   "Village stay"
  ],
  "seed": 18
 },
 {
  "id": "inani-beach",
  "name": "Inani Beach",
  "nameBn": "ইনানী সৈকত",
  "region": "Cox's Bazar",
  "type": "sea",
  "lat": 21.1833,
  "lon": 92.05,
  "basePrice": 4000,
  "baseDays": 2,
  "rating": 4.7,
  "desc": "Coral-stone beach on the marine drive — quieter than Cox's Bazar town.",
  "descBn": "মেরিন ড্রাইভের প্রবাল পাথরের শান্ত সৈকত।",
  "highlights": [
   "Coral stones",
   "Marine drive",
   "Quiet beach",
   "Sunset"
  ],
  "seed": 19
 },
 {
  "id": "himchari",
  "name": "Himchari",
  "nameBn": "হিমছড়ি",
  "region": "Cox's Bazar",
  "type": "waterfall",
  "lat": 21.3333,
  "lon": 92.0167,
  "basePrice": 3500,
  "baseDays": 1,
  "rating": 4.5,
  "desc": "Waterfall, hilltop sea view and forest trail minutes from Cox's Bazar.",
  "descBn": "ঝরনা, পাহাড় থেকে সমুদ্র আর বনপথ।",
  "highlights": [
   "Waterfall",
   "Hilltop viewpoint",
   "Forest trail",
   "Beach walk"
  ],
  "seed": 20
 },
 {
  "id": "maheshkhali",
  "name": "Maheshkhali",
  "nameBn": "মহেশখালী",
  "region": "Cox's Bazar",
  "type": "island",
  "lat": 21.5333,
  "lon": 91.9667,
  "basePrice": 3800,
  "baseDays": 2,
  "rating": 4.4,
  "desc": "Island of betel leaf, salt fields, Adinath temple and mangrove channels.",
  "descBn": "পান, লবণ মাঠ, আদিনাথ মন্দির আর ম্যানগ্রোভ খাল।",
  "highlights": [
   "Adinath temple",
   "Salt fields",
   "Boat channel",
   "Island life"
  ],
  "seed": 21
 },
 {
  "id": "sonadia",
  "name": "Sonadia",
  "nameBn": "সোনাদিয়া",
  "region": "Cox's Bazar",
  "type": "island",
  "lat": 21.5,
  "lon": 91.9,
  "basePrice": 4200,
  "baseDays": 2,
  "rating": 4.6,
  "desc": "Untouched island beach, mangroves and migratory birds near Cox's Bazar.",
  "descBn": "নির্জন দ্বীপ সৈকত, ম্যানগ্রোভ আর পরিযায়ী পাখি।",
  "highlights": [
   "Wild beach",
   "Mangrove walk",
   "Bird watching",
   "Camp night"
  ],
  "seed": 22
 },
 {
  "id": "nijhum-dwip",
  "name": "Nijhum Dwip",
  "nameBn": "নিঝুম দ্বীপ",
  "region": "Noakhali",
  "type": "island",
  "lat": 22.0667,
  "lon": 91.0167,
  "basePrice": 4600,
  "baseDays": 3,
  "rating": 4.6,
  "desc": "Silent island of deer, mangrove forest and endless green meadows.",
  "descBn": "হরিণ, ম্যানগ্রোভ আর সবুজ মাঠের নীরব দ্বীপ।",
  "highlights": [
   "Deer spotting",
   "Mangrove forest",
   "Meadow walk",
   "Boat journey"
  ],
  "seed": 23
 },
 {
  "id": "char-kukri-mukri",
  "name": "Char Kukri-Mukri",
  "nameBn": "চর কুকরী-মুকরী",
  "region": "Bhola",
  "type": "island",
  "lat": 21.9167,
  "lon": 90.65,
  "basePrice": 4400,
  "baseDays": 3,
  "rating": 4.5,
  "desc": "Mangrove char island with deer, birds and river-sea horizons.",
  "descBn": "ম্যানগ্রোভ চর, হরিণ আর নদী-সমুদ্রের দিগন্ত।",
  "highlights": [
   "Mangrove char",
   "Deer and birds",
   "River cruise",
   "Village life"
  ],
  "seed": 24
 },
 {
  "id": "barisal-backwaters",
  "name": "Barisal Backwaters",
  "nameBn": "বরিশাল ব্যাকওয়াটার",
  "region": "Barisal",
  "type": "river",
  "lat": 22.7,
  "lon": 90.3667,
  "basePrice": 3900,
  "baseDays": 2,
  "rating": 4.6,
  "desc": "Floating guava markets, canals and green villages of the Venice of Bengal.",
  "descBn": "ভাসমান পেয়ারা বাজার, খাল আর সবুজ গ্রাম।",
  "highlights": [
   "Floating guava market",
   "Canal boat",
   "Village tour",
   "Local food"
  ],
  "seed": 25
 }
];

const TIER = {
  budget:   { mult: 1,   label: 'Budget',   labelBn: 'বাজেট' },
  standard: { mult: 1.8, label: 'Standard', labelBn: 'স্ট্যান্ডার্ড' },
  luxury:   { mult: 3.4, label: 'Luxury',   labelBn: 'লাক্সারি' },
};
const TYPES = ['group','private','family','honeymoon','corporate'];
const INCLUSIONS = {
  budget:   ['Shared transport from Dhaka','Budget hotel / guesthouse (shared room)','Local guide','Entry tickets','Breakfast'],
  standard: ['AC transport from Dhaka','3-star hotel (twin share)','Experienced guide','All entry tickets + boat rides','Breakfast + lunch','Welcome drinks'],
  luxury:   ['Private AC car / premium transport','4-5 star resort (private room)','Senior private guide','All tickets, boats and activities','All meals + BBQ dinner','Airport/station pickup','Travel insurance assistance'],
};
const EXCLUSIONS = {
  budget:   ['Lunch and dinner','Personal expenses','Tips'],
  standard: ['Dinner (except mentioned)','Personal expenses','Tips'],
  luxury:   ['Personal shopping','Tips','Anything not mentioned'],
};
function departures(seed) {
  const out = []; const now = new Date();
  for (let i = 0; i < 6; i++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 7 + i * 7 + (seed % 5));
    out.push({ date: d.toISOString().slice(0, 10), seatsTotal: 20 + (seed * 7 + i * 3) % 21, seatsLeft: 3 + (seed * 11 + i * 5) % 18 });
  }
  return out;
}
function itinerary(spot, days, tier) {
  const acts = spot.highlights;
  return Array.from({ length: days }, (_, i) => ({
    day: i + 1,
    title: i === 0 ? `Dhaka to ${spot.name}` : i === days - 1 && days > 1 ? `${spot.name} to Dhaka` : acts[i % acts.length],
    titleBn: i === 0 ? `ঢাকা থেকে ${spot.nameBn}` : i === days - 1 && days > 1 ? `${spot.nameBn} থেকে ঢাকা` : acts[i % acts.length],
    desc: i === 0
      ? `Morning departure from Dhaka, scenic journey to ${spot.name}, check in and evening at leisure${tier === 'luxury' ? ' with welcome dinner' : ''}.`
      : i === days - 1 && days > 1
      ? `Breakfast, last sightseeing at ${spot.name}, then return journey to Dhaka by evening.`
      : `Full day exploring ${spot.name}: ${acts[i % acts.length].toLowerCase()}, local food, photos and guided sightseeing with free time.`,
  }));
}
export const PACKAGES = SPOTS.flatMap((spot, si) =>
  Object.entries(TIER).map(([tier, cfg], ti) => {
    const days = Math.max(1, Math.min(7, spot.baseDays + (ti === 2 ? 1 : 0)));
    const price = Math.round(spot.basePrice * cfg.mult / 100) * 100;
    return {
      id: `${spot.id}-${tier}`, spotId: spot.id, tier,
      name: `${spot.name} ${cfg.label} Tour`, nameBn: `${spot.nameBn} ${cfg.labelBn} ট্যুর`,
      type: TYPES[(si + ti) % TYPES.length], days, price,
      discount: (si + ti) % 4 === 0 ? 15 : (si + ti) % 4 === 1 ? 10 : 0,
      rating: Math.min(5, +(spot.rating + (ti - 1) * 0.1).toFixed(1)),
      reviews: 24 + ((si * 13 + ti * 29) % 180),
      inclusions: INCLUSIONS[tier], exclusions: EXCLUSIONS[tier],
      itinerary: itinerary(spot, days, tier),
      departures: departures(spot.seed + ti * 3),
      groupSize: tier === 'luxury' ? '2-10' : tier === 'standard' ? '6-20' : '10-40',
    };
  })
);
export const spotById = (id) => SPOTS.find((s) => s.id === id);
export const pkgById = (id) => PACKAGES.find((p) => p.id === id);

export const REVIEWS = [
  { name: 'Ariful Islam', place: 'Dhaka', tour: "Cox's Bazar Standard Tour", rating: 5, text: 'Booking was super easy, paid 20% advance and rest on tour day. Hotel and guide both were great for the price.' },
  { name: 'Sharmin Akter', place: 'Chattogram', tour: 'Sajek Luxury Tour', rating: 5, text: 'Sea of clouds from our resort balcony — best honeymoon memory. Team confirmed everything by email.' },
  { name: 'Tanvir Hasan', place: 'Khulna', tour: 'Sundarbans Standard Tour', rating: 5, text: 'Boat, food, guide — everything planned. Saw deer and crocodiles. Worth every taka.' },
  { name: 'Farhana Rahman', place: 'Sylhet', tour: 'Tanguar Haor Budget Tour', rating: 4, text: 'Houseboat night under the hills was magical. Clear water, good food, friendly crew.' },
  { name: 'Mehedi Chowdhury', place: 'Rajshahi', tour: 'Saint Martin Standard Tour', rating: 5, text: 'Coral island trip with family. Seats and dates were exactly as shown on the website.' },
  { name: 'Nusrat Jahan', place: 'Dhaka', tour: 'Sreemangal Budget Tour', rating: 5, text: 'Tea garden, Lawachara forest and seven-layer tea in two days. Perfect weekend escape.' },
];
export const OFFERS = [
  { id: 'coupon', title: 'Coupon codes', titleBn: 'কুপন কোড', desc: 'Use WANDER10 for 10% off advance booking on selected packages.', code: 'WANDER10' },
  { id: 'seasonal', title: 'Seasonal offers', titleBn: 'সিজনাল অফার', desc: 'Winter sea tours and monsoon haor trips with up to 15% discount.', code: 'SEASON15' },
  { id: 'early', title: 'Early bird', titleBn: 'আর্লি বার্ড', desc: 'Book 30+ days before departure and save extra on every package.', code: 'EARLYBIRD' },
  { id: 'group', title: 'Group discount', titleBn: 'গ্রুপ ডিসকাউন্ট', desc: 'More people, less price — 6+ travellers get group pricing automatically.', code: 'GROUP6' },
  { id: 'referral', title: 'Referral reward', titleBn: 'রেফারেল রিওয়ার্ড', desc: 'Invite friends; both of you earn tour credit after their first trip.', code: 'REFER' },
];
export const BLOG = [
  { id: 'sajek-guide', title: 'Sajek Travel Guide: Sea of Clouds, Best Time & Cost', titleBn: 'সাজেক ভ্রমণ গাইড: মেঘের সাগর, সেরা সময় ও খরচ', cat: 'Guide', mins: 6, excerpt: 'When to go, how to reach from Dhaka, where to stay and what a 3-day Sajek trip really costs.', body: ['Sajek is famous for its sea of clouds — early morning the valleys fill with white cloud while the hilltops stay clear. October to February gives the best cloud and clear sky together.', 'From Dhaka, take a night bus to Khagrachari or Dighinala, then a jeep (chander gari) up the hill road to Sajek. The last stretch is steep and scenic; keep motion-sickness medicine handy.', 'Stay at least two nights. One night is too rushed: you arrive tired, and the best sunrise is usually on the second morning. Budget travellers can share rooms; couples should book a valley-view resort early in winter.', 'Carry cash, a light jacket and a power bank. Mobile network works, but card payment rarely does. Book your return jeep the day before to avoid morning chaos.'] },
  { id: 'coxs-bazar-packing', title: "Cox's Bazar Packing List: Beach Trip Essentials", titleBn: 'কক্সবাজার প্যাকিং লিস্ট: সৈকত ভ্রমণের প্রয়োজনীয় জিনিস', cat: 'Packing', mins: 4, excerpt: 'Sunscreen to sandals — the complete packing list for a 3-day beach trip.', body: ['Pack light, breathable clothes, swimwear, a hat and strong sunscreen. The sea breeze feels cool but UV is harsh between 11am and 3pm.', 'Bring sandals for the beach and walking shoes for Himchari and marine drive stops. A dry bag protects your phone on boat rides to Maheshkhali or Sonadia.', 'Carry a small first-aid kit, ORS, and any regular medicine. Keep copies of your NID and booking confirmation on your phone and in print.', 'Leave valuables at the hotel safe. Carry small cash for beach snacks, horse rides and local transport.'] },
  { id: 'sundarbans-tips', title: 'Sundarbans Boat Safari: 10 Tips Before You Go', titleBn: 'সুন্দরবন নৌকা সাফারি: যাওয়ার আগে ১০টি টিপস', cat: 'Tips', mins: 7, excerpt: 'Permits, best season, what to wear and how to spot wildlife in the mangrove forest.', body: ['The Sundarbans is a permit-only forest. Travel with a licensed operator who arranges forest permission, guide and armed guard where required.', 'November to February is the best season: calm rivers, migratory birds and the highest chance of deer and crocodile sightings. Tiger sightings are rare — enjoy the forest itself.', 'Wear earth-colour clothes, carry binoculars, and keep voices low at watch towers. Early morning and late afternoon are prime wildlife hours.', 'There is almost no mobile network deep inside. Tell family your itinerary, carry cash, and download offline maps before boarding.'] },
  { id: 'budget-travel-bd', title: 'Bangladesh on a Budget: 7 Trips Under ৳5,000', titleBn: 'বাজেটে বাংলাদেশ: ৫,০০০ টাকার নিচে ৭টি ট্রিপ', cat: 'Budget', mins: 5, excerpt: 'Jaflong, Ratargul, Sreemangal and more — big trips that respect a small wallet.', body: ['Day trips from Sylhet — Jaflong, Ratargul, Bichanakandi and Lalakhal — are the cheapest big experiences in Bangladesh, especially in a group sharing boat costs.', 'Sreemangal is perfect for a budget weekend: train from Dhaka, tea garden walks are free, and Lawachara entry is cheap.', 'Travel on weekdays, book early-bird seats, and eat where locals eat. Group tours cut transport cost per person dramatically.', 'Always keep 20% of your budget as emergency reserve. Cheap should never mean unsafe — choose verified operators.'] },
  { id: 'haor-houseboat', title: 'Tanguar Haor Houseboat: A Night on Clear Water', titleBn: 'টাঙ্গুয়ার হাওরে হাউসবোট: স্বচ্ছ পানিতে এক রাত', cat: 'Guide', mins: 6, excerpt: 'Monsoon haor magic — houseboats, watch towers and swimming in crystal water.', body: ['In monsoon, Tanguar Haor becomes a vast inland sea under the Meghalaya hills. Houseboats anchor near the watch tower where the water turns glass-clear.', 'The best months are July to October. Book a houseboat with a rooftop deck — sunrise and starry nights are the real show.', 'Swim only where the crew says it is safe, wear a life jacket on small boats, and carry a dry bag for electronics.', 'Combine the haor with Niladri Lake and Lakmachhara for a complete Sunamganj circuit in two days.'] },
  { id: 'honeymoon-spots', title: 'Best Honeymoon Spots in Bangladesh for Couples', titleBn: 'দম্পতিদের জন্য বাংলাদেশের সেরা হানিমুন স্পট', cat: 'Honeymoon', mins: 5, excerpt: 'Saint Martin, Sajek, Nilgiri and Sreemangal — romantic escapes for every budget.', body: ['Saint Martin offers barefoot luxury: coral beach walks, coconut groves and seafood dinners under the stars. Book a beachfront resort in winter.', 'Sajek and Nilgiri give couples the sea-of-clouds sunrise — choose a valley-view room and wake up above the clouds together.', 'Sreemangal is the quiet romantic option: tea garden cycling, Lawachara forest and slow mornings with seven-layer tea.', 'Whichever you choose, book private or luxury packages for privacy, and tell the operator it is your honeymoon — small surprises follow.'] },
];
