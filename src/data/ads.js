/* The languages an ad can be localised into, and the example ad shown in each. */
export const AD_LANGUAGES = [
  { id: 'en', name: 'English', sample: { headline: 'Slow mornings, better tea', line: 'Whole leaf blends, packed the week you order.', button: 'Shop now' } },
  { id: 'de', name: 'German', sample: { headline: 'Ruhige Morgen, besserer Tee', line: 'Ganze Blätter, frisch in der Bestellwoche verpackt.', button: 'Jetzt kaufen' } },
  { id: 'fr', name: 'French', sample: { headline: 'Des matins doux, un meilleur thé', line: 'Feuilles entières, emballées la semaine de votre commande.', button: 'Acheter' } },
  { id: 'ja', name: 'Japanese', sample: { headline: 'ゆったりした朝に、おいしいお茶を', line: 'ご注文の週に袋詰めする茶葉です。', button: '今すぐ購入' } },
  { id: 'hi', name: 'Hindi', sample: { headline: 'सुकून भरी सुबह, बेहतर चाय', line: 'पूरी पत्तियाँ, ऑर्डर वाले हफ़्ते में पैक।', button: 'अभी खरीदें' } },
  { id: 'te', name: 'Telugu', sample: { headline: 'ప్రశాంతమైన ఉదయం, మంచి టీ', line: 'మీరు ఆర్డర్ చేసిన వారంలోనే ప్యాక్ చేస్తాం.', button: 'ఇప్పుడే కొనండి' } },
  { id: 'es', name: 'Spanish', sample: { headline: 'Mañanas lentas, mejor té', line: 'Hojas enteras, envasadas la semana de tu pedido.', button: 'Comprar' } },
  { id: 'ta', name: 'Tamil', sample: { headline: 'அமைதியான காலை, சிறந்த தேநீர்', line: 'ஆர்டர் செய்த வாரமே பேக் செய்கிறோம்.', button: 'இப்போதே வாங்கு' } },
  { id: 'it', name: 'Italian', sample: { headline: 'Mattine lente, tè migliore', line: 'Foglie intere, confezionate la settimana dell’ordine.', button: 'Acquista' } }
];

export const AD_SIZES = [
  { id: 'square', label: 'Square 1:1', width: 1080, height: 1080 },
  { id: 'feed', label: 'Feed 4:5', width: 1080, height: 1350 },
  { id: 'story', label: 'Story 9:16', width: 1080, height: 1920 },
  { id: 'wide', label: 'Wide 1.91:1', width: 1200, height: 628 }
];

/* The layouts an ad can be drawn in (lib/adArt.js). */
export const AD_STYLES = [
  { id: 'classic', label: 'Classic' },
  { id: 'series', label: 'Series' },
  { id: 'spot', label: 'Spotlight' },
  { id: 'pop', label: 'Pop' },
  { id: 'bloom', label: 'Bloom' },
  { id: 'split', label: 'Split' },
  { id: 'type', label: 'Big type' }
];

/* One example ad for each style beyond Classic, each for a different made-up business and with its own picture. */
const ex = (style, picture, brand, headline, line, button = '') => ({ style, picture, copy: { brand, headline, line, button } });
export const AD_EXAMPLES = [
  ex('series', 'Van', 'Haulwell', 'Deliver', 'verb. To reach your door the week it was packed.', 'Free delivery on every box.'),
  ex('spot', 'Café', 'Corner Café', 'Your next coffee is close', 'Open early, two minutes from the station.', 'Get directions'),
  ex('pop', 'Red cup', 'Sipzy', 'Every café, one card', 'Gift a coffee to anyone in seconds.', 'Send a gift'),
  ex('bloom', 'Teapot', 'For life on earth', 'Turning waste into warmth', 'Spent tea leaves from our kitchen now feed two community gardens.'),
  ex('split', 'Record player', 'Vinyl Room', 'Hear the whole record', 'Listening nights every Friday.', 'Book a seat'),
  ex('type', 'Wallet', 'Pocketful', 'Spend less, smile more', 'A budget that takes two minutes a day.', 'Start today')
];

export const AD_PLATFORMS = [
  { label: 'Meta', url: 'https://adsmanager.facebook.com/' },
  { label: 'Google', url: 'https://ads.google.com/' },
  { label: 'LinkedIn', url: 'https://www.linkedin.com/campaignmanager/' }
];

/* The photographs behind the example ads (src/assets/ads), cropped, with the sky extended. From Wikimedia Commons. */
export const AD_PHOTOS = [
  {"place": "Taj Mahal", "by": "Yann; edited by King of Hearts", "licence": "CC BY-SA 4.0", "url": "https://commons.wikimedia.org/wiki/File:Taj_Mahal,_Agra,_India_edit2.jpg"},
  {"place": "Hawa Mahal", "by": "Chainwit.", "licence": "CC BY-SA 4.0", "url": "https://commons.wikimedia.org/wiki/File:East_facade_Hawa_Mahal_Jaipur_from_ground_level_(July_2022)_-_img_01.jpg"},
  {"place": "Charminar", "by": "Joydeep", "licence": "CC BY-SA 3.0", "url": "https://commons.wikimedia.org/wiki/File:Charminar_12032013.jpg"},
  {"place": "Temple tower", "by": "Matthew T Rader", "licence": "CC BY-SA 4.0", "url": "https://commons.wikimedia.org/wiki/File:Sri_Kailasanathar_Temple_gopuram_in_Tharamangalam,_Tamil_Nadu,_India.jpg"},
  {"place": "India Gate", "by": "Subeesh Balan സുഭീഷ് ബാലൻ", "licence": "CC BY-SA 3.0", "url": "https://commons.wikimedia.org/wiki/File:India_Gate_1_(New_Delhi).jpg"},
  {"place": "Kulhad chai", "by": "Gkm563", "licence": "CC0", "url": "https://commons.wikimedia.org/wiki/File:Masala_chai_served_in_two_earthen_kulhad_cups_on_tray.jpg"},
  {"place": "Tea gardens", "by": "www.eatoutzone.com", "licence": "CC BY 3.0", "url": "https://commons.wikimedia.org/wiki/File:Tea_plantations_in_Munnar.jpg"},
  {"place": "Cutting chai", "by": "Dev Jadiya", "licence": "CC BY-SA 4.0", "url": "https://commons.wikimedia.org/wiki/File:Hand_holding_a_cutting_glass_of_Indian_masala_chai_at_a_roadside_tea_stall_in_India.jpg"},
  {"place": "Palace window", "by": "Jakub Hałun", "licence": "CC BY-SA 4.0", "url": "https://commons.wikimedia.org/wiki/File:Hawa_Mahal_(The_Palace_of_Winds)_in_Jaipur,_20191218_1201_9174.jpg"}
];
