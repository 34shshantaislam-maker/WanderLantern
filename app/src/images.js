// Embedded destination photos. The app tries the remote photo first
// (see api.js) and falls back to these bundled copies when it cannot load.
export const LOCAL_HERO = require('../assets/images/hero.jpg');
export const LOCAL_SPOT_IMAGES = {
  'bandarban': require('../assets/images/spots/bandarban.jpg'),
  'barisal-backwaters': require('../assets/images/spots/barisal-backwaters.jpg'),
  'bichanakandi': require('../assets/images/spots/bichanakandi.jpg'),
  'boga-lake': require('../assets/images/spots/boga-lake.jpg'),
  'char-kukri-mukri': require('../assets/images/spots/char-kukri-mukri.jpg'),
  'coxs-bazar': require('../assets/images/spots/coxs-bazar.jpg'),
  'himchari': require('../assets/images/spots/himchari.jpg'),
  'inani-beach': require('../assets/images/spots/inani-beach.jpg'),
  'jaflong': require('../assets/images/spots/jaflong.jpg'),
  'keokradong': require('../assets/images/spots/keokradong.jpg'),
  'khagrachari': require('../assets/images/spots/khagrachari.jpg'),
  'kuakata': require('../assets/images/spots/kuakata.jpg'),
  'lalakhal': require('../assets/images/spots/lalakhal.jpg'),
  'maheshkhali': require('../assets/images/spots/maheshkhali.jpg'),
  'nijhum-dwip': require('../assets/images/spots/nijhum-dwip.jpg'),
  'nilgiri': require('../assets/images/spots/nilgiri.jpg'),
  'rangamati': require('../assets/images/spots/rangamati.jpg'),
  'ratargul': require('../assets/images/spots/ratargul.jpg'),
  'saint-martin': require('../assets/images/spots/saint-martin.jpg'),
  'sajek': require('../assets/images/spots/sajek.jpg'),
  'sonadia': require('../assets/images/spots/sonadia.jpg'),
  'sreemangal': require('../assets/images/spots/sreemangal.jpg'),
  'sundarbans': require('../assets/images/spots/sundarbans.jpg'),
  'sylhet': require('../assets/images/spots/sylhet.jpg'),
  'tanguar-haor': require('../assets/images/spots/tanguar-haor.jpg'),
};
export const localSpotImage = (spotId) => LOCAL_SPOT_IMAGES[spotId] || null;
