// The kingdoms of myth, and how they grew, split and fell.
// A kingdom is [name, Wikipedia article, when, place, latitude, longitude, size of its circle in km, more].
//   when: [from, to, source], as in myths.js. A source that starts with ~ means the year is our own estimate.
//   more.shape: its land in shapes.json. more.edges: the words that shape follows, and where they come from.
// A kingdom without a shape stays a circle, because no source says how far it reached.
// The same land in another time is a kingdom of its own, so the map changes as the timeline moves.

const FOUR = 'Drawn around the towns that Homer names in the Catalogue of Ships';
const KURU = 'From the Ganges to the Sarasvati (Wikipedia, Kuru kingdom), with Panchala, Matsya and Surasena as neighbours (Mahabharata, Virata Parva 1)';
const SURASENA = 'On the Yamuna around Mathura, between Panchala and Matsya (Mahabharata, Virata Parva 5). No text gives an exact line';
const CHEDI = 'On the south bank of the Yamuna, between the Chambal and the Son (Wikipedia, Cedī (tribe)). The epic names only the capital and its river Shuktimati (Mahabharata, Adi Parva 63), which the scholar Pargiter puts near Banda';
const GANDHARA = 'Both sides of the Indus, from Taxila to Pushkalavati (Wikipedia, Taxila). The epic places it beyond the five rivers and gives no border (Mahabharata, Ashvamedhika Parva 83)';
const SAGA = 'The sagas name the lands but not their borders';

export const REALMS = {
  greek: [
    ['Atlantis', 'Atlantis', [-9400, -9400, 'Plato, 9,000 years before his own time'], 'Beyond Gibraltar', 35.5, -12, 330],
    ['Colchis of Aeetes', 'Aeëtes', [-1350, -1250, '~Placed with the Argonauts'], 'Kutaisi', 42.267, 42.7, 130, { shape: 'colchis', edges: 'From the Black Sea to the Lesser Caucasus, along the river Phasis (Wikipedia, Colchis)' }],
    ['Mycenae of Perseus', 'Perseus', [-1350, -1250, '~Placed four generations before the Trojan War'], 'Mycenae', 37.731, 22.756, 25],
    ['Crete of Minos', 'Minos', [-1300, -1280, '~Three generations before the Trojan War'], 'Knossos', 35.25, 24.9, 130, { shape: 'crete', edges: 'The whole island' }],
    ['Sea realm of Minos', 'Thalassocracy', [-1280, -1250, '~Three generations before the Trojan War'], 'Knossos', 35.25, 24.9, 260, { shape: 'minosSea', edges: 'Thucydides says his navy ruled the Cyclades and the Aegean Sea (Wikipedia, Thalassocracy)' }],
    ['Athens of Theseus', 'Theseus', [-1250, -1205, '~Placed a generation before the Trojan War'], 'Athens', 37.984, 23.728, 45, { shape: 'attica', edges: 'All of Attica, which Theseus joined into one state (Wikipedia, Synoecism)' }],
    ['Thebes of Oedipus', 'Oedipus', [-1250, -1215, '~Placed two generations before the Trojan War'], 'Thebes, Greece', 38.319, 23.317, 45, { shape: 'boeotia', edges: 'Drawn as Boeotia, the land around Thebes. The myths give no border' }],
    ['Mycenae of Atreus', 'Atreus', [-1250, -1210, '~Placed one generation before Agamemnon'], 'Mycenae', 37.731, 22.756, 60, { shape: 'mycenae', edges: 'Drawn like the later realm of his son' }],
    ['Troy of Priam', 'Priam', [-1250, -1184, '~Only the fall has a date, 1184 BC, by Eratosthenes'], 'Troy', 39.957, 26.239, 110, { shape: 'troad', edges: 'From the Dardanelles and the Aegean to Mount Ida (Wikipedia, Troad)' }],
    ['Mycenae of Agamemnon', 'Agamemnon', [-1210, -1184, '~Up to the fall of Troy'], 'Mycenae', 37.731, 22.756, 100, { shape: 'mycenae', edges: `${FOUR}: Mycenae, Corinth, Sicyon, Aegium and others` }],
    ['Sparta of Menelaus', 'Menelaus', [-1210, -1170, '~Placed around the Trojan War'], 'Sparta', 37.074, 22.43, 60, { shape: 'laconia', edges: `${FOUR}, in Laconia` }],
    ['Argos of Diomedes', 'Diomedes', [-1210, -1184, '~Up to the fall of Troy'], 'Argos, Peloponnese', 37.616, 22.727, 50, { shape: 'argos', edges: `${FOUR}: Argos, Tiryns, Troezen, Epidaurus and Aegina` }],
    ['Pylos of Nestor', 'Nestor (mythology)', [-1230, -1170, '~Placed around the Trojan War'], 'Palace of Nestor', 37.027, 21.695, 60, { shape: 'pylos', edges: `${FOUR}, up to the river Alpheus` }],
    ['Phthia of Achilles', 'Phthia', [-1220, -1184, '~Up to the Trojan War'], 'Farsala', 39.29, 22.38, 50, { shape: 'phthia', edges: `${FOUR}, in southern Thessaly` }],
    ['Ithaca of Odysseus', "Homer's Ithaca", [-1215, -1150, '~Placed around the Trojan War'], 'Ithaca (island)', 38.367, 20.717, 50, { shape: 'ithaca', edges: 'Ithaca, Same and Zacynthus in the Catalogue of Ships, drawn as today\'s Ithaca, Cephalonia and Zakynthos' }],
    ['Crete of Idomeneus', 'Idomeneus', [-1210, -1170, '~Placed around the Trojan War'], 'Knossos', 35.25, 24.9, 130, { shape: 'crete', edges: 'The whole island' }],
    ['Peloponnese of Orestes', 'Orestes', [-1176, -1104, '~From eight years after Troy until the sons of Heracles return'], 'Mycenae', 37.731, 22.756, 110, { shape: 'peloponnese', edges: 'He joined Argos, Laconia and Arcadia to Mycenae and became ruler of all the Peloponnese (Wikipedia, Orestes)' }],
    ['Argos of Temenus', 'Temenus', [-1104, -1050, 'Tradition, eighty years after Troy. The end is rounded'], 'Argos, Peloponnese', 37.616, 22.727, 60, { shape: 'argosTemenus', edges: 'His share when the Peloponnese was divided by lot. Drawn as the north-east' }],
    ['Sparta of the two kings', 'Aristodemus', [-1104, -1050, 'Tradition, eighty years after Troy. The end is rounded'], 'Sparta', 37.074, 22.43, 60, { shape: 'laconia', edges: 'Laconia, the share of the twin sons of Aristodemus (Wikipedia, Temenus)' }],
    ['Messenia of Cresphontes', 'Cresphontes', [-1104, -1050, 'Tradition, eighty years after Troy. The end is rounded'], 'Messenia', 37.18, 21.9, 60, { shape: 'messenia', edges: 'His share when the Peloponnese was divided by lot' }],
  ],
  roman: [
    ['Kingdom of Evander', 'Pallantium', [-1254, -1184, 'Tradition, sixty years before the Trojan War'], 'Palatine Hill', 41.889, 12.487, 12],
    ['Latium of Latinus', 'Latinus', [-1210, -1181, '~Placed before Aeneas came'], 'Laurentum', 41.7, 12.41, 45, { shape: 'latium', edges: 'From the Tiber to Monte Circeo, and from the sea to the Apennines (Wikipedia, Latium Vetus)' }],
    ['Lavinium of Aeneas', 'Lavinium', [-1181, -1151, 'Tradition, thirty years before Alba Longa'], 'Lavinium', 41.66, 12.48, 20],
    ['Kingdom of Alba Longa', 'Alba Longa', [-1151, -650, 'Roman tradition'], 'Alba Longa', 41.747, 12.65, 60, { shape: 'latium', edges: 'It led about thirty Latin towns, so this is Old Latium (Wikipedia, Alba Longa and Latium Vetus)' }],
    ['Rome of Romulus', 'Romulus', [-753, -716, 'Traditional reign'], 'Palatine Hill', 41.889, 12.487, 18, { shape: 'romeFirst', edges: 'He took Caenina, Antemnae, Crustumerium and Fidenae (Wikipedia, Romulus)' }],
    ['Rome of Numa and Tullus', 'Tullus Hostilius', [-716, -650, 'Traditional reigns, up to the fall of Alba Longa'], 'Palatine Hill', 41.889, 12.487, 18, { shape: 'romeFirst', edges: 'Drawn as the land that Romulus left' }],
    ['Rome after Alba Longa', 'Tullus Hostilius', [-650, -640, '~Alba Longa fell around the middle of the century'], 'Palatine Hill', 41.889, 12.487, 25, { shape: 'romeAlba', edges: 'With the Alban Hills, after Tullus destroyed Alba Longa (Wikipedia, Tullus Hostilius)' }],
    ['Rome of Ancus Marcius', 'Ancus Marcius', [-640, -616, 'Traditional reign'], 'Palatine Hill', 41.889, 12.487, 30, { shape: 'romeSea', edges: 'Down to the sea, where he founded Ostia, and the forest north of the Tiber (Wikipedia, Ancus Marcius)' }],
    ['Rome of Tarquin the Elder', 'Lucius Tarquinius Priscus', [-616, -578, 'Traditional reign'], 'Palatine Hill', 41.889, 12.487, 35, { shape: 'romeTarquin', edges: 'With Corniculum, Cameria, Medullia, Nomentum and other towns that submitted to him (Wikipedia, Lucius Tarquinius Priscus)' }],
    ['Rome of Servius Tullius', 'Servius Tullius', [-578, -534, 'Traditional reign'], 'Palatine Hill', 41.889, 12.487, 35, { shape: 'romeTarquin', edges: 'Drawn as the land of the king before him. He mostly enlarged the city' }],
    ['Rome of Tarquin the Proud', 'Lucius Tarquinius Superbus', [-534, -509, 'Traditional reign'], 'Palatine Hill', 41.889, 12.487, 60, { shape: 'latium', edges: 'With his Latin allies, and colonies as far as Circeii and Signia (Wikipedia, Lucius Tarquinius Superbus)' }],
  ],
  norse: [
    ['Uppsala of the Ynglings', 'Yngling', [300, 640, '~The sagas give the kings but no years'], 'Gamla Uppsala', 59.898, 17.633, 110, { shape: 'uppland', edges: 'Drawn as Uppland, the province around Uppsala' }],
    ['Hall of the Scyldings', 'Scylding', [450, 550, 'Set in the 5th and 6th centuries'], 'Lejre', 55.605, 11.97, 80, { shape: 'zealand', edges: 'Drawn as Zealand, the island of their hall at Lejre' }],
    ['Land of the Geats', 'Geats', [500, 660, '~Placed around the time of Beowulf'], 'Västergötland', 58.3, 13.5, 130, { shape: 'geats', edges: 'Drawn as West and East Götaland' }],
    ['Sweden of Ingjald', 'Ingjald', [640, 660, '~Placed one generation before Ivar'], 'Gamla Uppsala', 59.898, 17.633, 170, { shape: 'svealand', edges: 'Uppsala with the lands of the kings he burned: Fjädrundaland, Attundaland, Närke and Södermanland (Wikipedia, Ingjald)' }],
    ['Realm of Ivar Vidfamne', 'Ivar Vidfamne', [660, 700, '~He is said to have died about 700. The start is rounded'], 'Scania', 55.8, 13.6, 500, { shape: 'ivar', edges: `Sweden, Denmark, part of Saxony and Northumbria. ${SAGA} (Wikipedia, Ivar Vidfamne)` }],
    ['Realm of Harald Wartooth', 'Harald Wartooth', [705, 750, '~Placed between Ivar and the Battle of Brávellir'], 'Lejre', 55.605, 11.97, 500, { shape: 'ivar', edges: `He won back all that Ivar had ruled. ${SAGA} (Wikipedia, Sigurd Ring)` }],
    ['Denmark of Harald', 'Harald Wartooth', [750, 770, '~Placed just before the Battle of Brávellir'], 'Lejre', 55.605, 11.97, 250, { shape: 'denmarkHarald', edges: 'Denmark and East Götaland (Wikipedia, Battle of Brávellir)' }],
    ['Sweden of Sigurd Ring', 'Sigurd Ring', [750, 770, '~Placed just before the Battle of Brávellir'], 'Gamla Uppsala', 59.898, 17.633, 250, { shape: 'swedenRing', edges: 'Sweden and West Götaland (Wikipedia, Battle of Brávellir)' }],
    ['Realm of Sigurd Ring', 'Sigurd Ring', [770, 804, '~From the Battle of Brávellir until he died'], 'Gamla Uppsala', 59.898, 17.633, 350, { shape: 'ring', edges: 'All of Sweden and Denmark, after he won at Brávellir (Wikipedia, Battle of Brávellir)' }],
    ['Realm of Ragnar Lodbrok', 'Ragnar Lodbrok', [804, 865, '~From his father up to the war of his sons in England'], 'Lejre', 55.605, 11.97, 350, { shape: 'ring', edges: `Sweden and Denmark. ${SAGA}` }],
    ['Sweden of Björn Ironside', 'Björn Ironside', [865, 900, '~Placed after the death of Ragnar'], 'Gamla Uppsala', 59.898, 17.633, 250, { shape: 'swedenBjorn', edges: 'Uppsala and Sweden, his share when the brothers divided the realm (Wikipedia, Björn Ironside)' }],
    ['Zealand of Sigurd Snake-in-the-Eye', 'Sigurd Snake-in-the-Eye', [865, 900, '~Placed after the death of Ragnar'], 'Lejre', 55.605, 11.97, 150, { shape: 'danishIslands', edges: 'Zealand, Scania, Halland and the Danish islands (Wikipedia, Sigurd Snake-in-the-Eye). He also got Viken, which is not drawn' }],
  ],
  indian: [
    ['Ayodhya of Rama', 'Ayodhya (Ramayana)', [-2163102, -867102, 'The traditional count of the yugas'], 'Ayodhya', 26.799, 82.204, 190, { shape: 'kosala', edges: 'On the Sarayu. Rama crosses the Gomti and the Sai, and only then leaves Kosala (Ramayana, Book II, 49 and 50). The other sides follow the Sadanira, the upper Gomti and the Nepal hills (Wikipedia, Kosala)' }],
    ['Videha of Janaka', 'Videha', [-2163102, -867102, 'The traditional count of the yugas'], 'Janakpur', 26.73, 85.926, 130, { shape: 'videha', edges: 'The Shatapatha Brahmana, a Vedic text, makes the river Sadanira the line towards Kosala (Wikipedia, Videgha Mathava). The Ganges, the Kaushiki and the Himalaya close the other sides (Wikipedia, Videha)' }],
    ['Vishala of Sumati', 'Vaishali (ancient city)', [-2163102, -867102, 'The traditional count of the yugas'], 'Vaishali (ancient city)', 26.0137, 85.109, 50, { shape: 'vishala', edges: 'North of the Ganges, one day short of Mithila, with a king of its own (Ramayana, Book I, 45 to 48). The line towards Videha is a guess' }],
    ['Dandaka forest', 'Dandakaranya', [-2163102, -867102, 'The traditional count of the yugas'], 'Dandakaranya', 19.6, 79.6, 350, { shape: 'dandaka', kind: 'Forest', edges: 'Rama walks into it soon after Chitrakuta and lives in it at Panchavati (Ramayana, Books II and III). The scholar Pargiter takes it down to the river Krishna' }],
    ['Kishkindha', 'Kishkindha', [-2163102, -867102, 'The traditional count of the yugas'], 'Hampi', 15.335, 76.462, 90],
    ['Lanka of Ravana', 'Lanka', [-2163102, -867102, 'The traditional count of the yugas'], 'Sri Lanka', 7.6, 80.8, 210, { shape: 'lanka', edges: "An island a hundred leagues long (Ramayana, Book III, 55). Tradition takes it for today's Sri Lanka, and some scholars look for it elsewhere (Wikipedia, Lanka)" }],

    ['Kuru of Shantanu', 'Shantanu', [-3315, -3275, '~Placed so that his grandson Pandu is grown before the Pandavas are born'], 'Hastinapur', 29.17, 78.02, 160, { shape: 'kuru', edges: KURU }],
    ['Kuru of Vichitravirya', 'Vichitravirya', [-3275, -3256, '~He came to the throne as a boy and died seven years after his wedding'], 'Hastinapur', 29.17, 78.02, 160, { shape: 'kuru', edges: KURU }],
    ['Kuru in the care of Bhishma', 'Bhishma', [-3256, -3237, '~Until Pandu was old enough to be king'], 'Hastinapur', 29.17, 78.02, 160, { shape: 'kuru', edges: KURU }],
    ['Conquests of Pandu', 'Pandu', [-3237, -3230, '~Placed just before the Pandavas were born'], 'Hastinapur', 29.17, 78.02, 160, { shape: ['kuru', 'dasharna', 'magadha', 'videha', 'kashi', 'suhma', 'pundra'], edges: 'The Kuru land and the ones he beat: Dasharna, Magadha, Videha, Kashi, Suhma and Pundra (Mahabharata, Adi Parva 113). The epic names them and gives no borders' }],
    ['Kuru of Dhritarashtra', 'Dhritarashtra', [-3230, -3185, '~From Pandu up to the division'], 'Hastinapur', 29.17, 78.02, 160, { shape: 'kuru', edges: KURU }],
    ['Hastinapura of the Kauravas', 'Hastinapur', [-3185, -3151, '~From the division up to the game of dice'], 'Hastinapur', 29.17, 78.02, 110, { shape: 'hastinapura', edges: 'The half that Dhritarashtra kept (Mahabharata, Adi Parva 209). The epic never says where the line ran, so it is a guess between the two capitals' }],
    ['Indraprastha of the Pandavas', 'Indraprastha', [-3185, -3154, '~Placed before the twelve years of Arjuna in the forest and the fire of Khandava'], 'Purana Qila', 28.61, 77.244, 100, { shape: 'indraprastha', edges: 'Half of the kingdom, and the wild half, around Khandavaprastha (Mahabharata, Adi Parva 209). The epic never says where the line ran' }],
    ['Empire of Yudhishthira', 'Sabha Parva', [-3154, -3151, '~Just before the thirteen years of exile'], 'Purana Qila', 28.61, 77.244, 160, { shape: 'empire', edges: 'His brothers took tribute from Kashmir and the Kambojas in the north to the Pandyas in the south, and from the sea in the west to Vanga in the east (Mahabharata, Sabha Parva 25 to 31). These kings paid him and kept their own lands' }],
    ['Kuru of Duryodhana', 'Duryodhana', [-3151, -3138, 'The epic, thirteen years of exile before the war'], 'Hastinapur', 29.17, 78.02, 160, { shape: 'kuru', edges: `Both halves again, won at dice. ${KURU}` }],
    ['Kuru of Yudhishthira', 'Yudhishthira', [-3138, -3102, 'The epic, thirty-six years from the war to the death of Krishna'], 'Hastinapur', 29.17, 78.02, 160, { shape: 'kuru', edges: KURU }],
    ['Kuru of Parikshit', 'Parikshit', [-3102, -3042, 'The epic, a reign of sixty years'], 'Hastinapur', 29.17, 78.02, 110, { shape: 'hastinapura', edges: 'Hastinapura only, because Indraprastha went to Vajra (Mahabharata, Mahaprasthanika Parva 1). The line between them is a guess' }],
    ['Indraprastha of Vajra', 'Mausala Parva', [-3102, -3042, '~It starts at the death of Krishna, and the end is placed with that of Parikshit'], 'Purana Qila', 28.61, 77.244, 100, { shape: 'indraprastha', edges: 'Given to the last heir of Krishna (Mahabharata, Mausala Parva 7). The Bhagavata Purana makes him king of the Surasenas at Mathura instead. The line towards Hastinapura is a guess' }],
    ['Kuru of Janamejaya', 'Janamejaya', [-3042, -2980, '~Placed right after Parikshit'], 'Hastinapur', 29.17, 78.02, 160, { shape: 'kuruTaxila', edges: 'The Kuru land, stretched to Takshashila, from which he came back victorious (Mahabharata, Adi Parva 3). The way there is a guess' }],
    ['Kuru of the heirs of Janamejaya', 'Hastinapur', [-2980, -2900, '~Three kings, from Shatanika to Adhisimakrishna'], 'Hastinapur', 29.17, 78.02, 160, { shape: 'kuru', edges: `The Vishnu Purana names the kings and no borders (Book IV, 21). ${KURU}` }],
    ['Kaushambi of Nichakshu', 'Kosambi', [-2900, -2860, '~The fourth king after Janamejaya'], 'Kosambi', 25.339, 81.393, 90, { shape: 'vatsa', edges: 'He moved here when the Ganges took Hastinapura (Vishnu Purana, Book IV, 21). The land around the city is a guess' }],

    ['Mathura of Ugrasena', 'Ugrasena', [-3255, -3240, '~Up to the year his son Kansa took the throne'], 'Mathura', 27.492, 77.674, 80, { shape: 'surasena', edges: SURASENA }],
    ['Mathura of Kansa', 'Kamsa', [-3240, -3216, '~From before the birth of Krishna until Krishna killed him'], 'Mathura', 27.492, 77.674, 80, { shape: 'surasena', edges: SURASENA }],
    ['Mathura of Ugrasena, restored', 'Ugrasena', [-3216, -3200, '~From the death of Kansa up to the move to Dvaraka'], 'Mathura', 27.492, 77.674, 80, { shape: 'surasena', edges: SURASENA }],
    ['Dvaraka is founded', 'Dvārakā', [-3200, -3195, '~Placed after the attacks of Jarasandha on Mathura'], 'Dwarka', 22.24, 68.97, 30],
    ['Dvaraka of Krishna', 'Anarta kingdom', [-3195, -3102, '~Up to the death of Krishna, 3102 BC by tradition'], 'Dwarka', 22.24, 68.97, 130, { shape: 'anarta', edges: "The land of Anarta, with Dvaraka on the site of its old capital Kushasthali (Mahabharata, Sabha Parva 14, and Vishnu Purana, Book IV, 1). No text gives a border, so it is drawn as the north and the peninsula of today's Gujarat (Wikipedia, Anarta kingdom)" }],

    ['Panchala of Drupada', 'Panchala', [-3230, -3208, '~Up to the defeat of Drupada'], 'Kampil', 27.615, 79.28, 110, { shape: 'panchala', edges: 'On both sides of the Ganges and down to the Chambal (Mahabharata, Adi Parva 140). The Gomti as the eastern edge comes from later sources (Wikipedia, Panchala)' }],
    ['North Panchala of Drona', 'Ahichchhatra', [-3208, -3138, '~From the defeat of Drupada up to the war'], 'Ahichchhatra', 28.371, 79.136, 90, { shape: 'panchalaNorth', edges: 'All of Panchala north of the Ganges, ruled from Ahichchhatra (Mahabharata, Adi Parva 140)' }],
    ['South Panchala of Drupada', 'Drupada', [-3208, -3138, '~From his defeat up to the war'], 'Kampil', 27.615, 79.28, 90, { shape: 'panchalaSouth', edges: 'From the Ganges down to the Chambal, ruled from Kampilya (Mahabharata, Adi Parva 140)' }],
    ['Magadha of Jarasandha', 'Jarasandha', [-3235, -3155, '~Up to his death just before the great sacrifice'], 'Rajgir', 25.03, 85.42, 110, { shape: 'magadha', edges: 'Krishna crosses the Ganges and the Son to reach it, and its capital lies between five hills (Mahabharata, Sabha Parva 20 and 21). The south is a guess' }],
    ['Anga of Karna', 'Karna', [-3209, -3138, '~From his crowning up to the war'], 'Champapuri', 25.24, 86.93, 80, { shape: 'anga', edges: 'East of Magadha, with Champa, which Jarasandha gave him later (Mahabharata, Shanti Parva 5). The epic gives no border' }],
    ['Matsya of Virata', 'Virata', [-3175, -3138, '~Up to the war'], 'Viratnagar', 27.44, 76.18, 90, { shape: 'matsya', edges: 'South of the Yamuna, reached through the land of the Surasenas (Mahabharata, Virata Parva 5). The epic gives no border' }],
    ['Kashi', 'Kāśī (kingdom)', [-3263, -3138, '~From the wedding of Vichitravirya to its princesses up to the war'], 'Varanasi', 25.3189, 83.0128, 100, { shape: 'kashi', edges: 'Ruled from Varanasi (Mahabharata, Adi Parva 102). The epic gives no border, so the Sai in the north and the Son in the east come from the later kingdom (Wikipedia, Kāśī (kingdom))' }],
    ['Chedi of Shishupala', 'Shishupala', [-3210, -3154, '~Up to his death at the royal sacrifice of Yudhishthira'], 'Banda, Uttar Pradesh', 25.4833, 80.3333, 90, { shape: 'chedi', edges: CHEDI }],
    ['Chedi of Dhrishtaketu', 'Dhrishtaketu', [-3154, -3138, '~From the death of his father up to the war'], 'Banda, Uttar Pradesh', 25.4833, 80.3333, 90, { shape: 'chedi', edges: CHEDI }],
    ['Madra of Shalya', 'Shalya', [-3237, -3138, '~From the wedding of his sister to Pandu up to his death in the war'], 'Sagala', 32.5053, 74.5342, 90, { shape: 'madra', edges: 'Around the city of Shakala (Mahabharata, Sabha Parva 31). The scholar Raychaudhuri puts the land west of the Ravi. The Chenab as the other side is a guess' }],
    ['Gandhara of Subala', 'Gandhāra Kingdom', [-3240, -3154, '~From the wedding of his daughter Gandhari up to the royal sacrifice'], 'Taxila', 33.7458, 72.7875, 100, { shape: 'gandhara', edges: GANDHARA }],
    ['Gandhara of Shakuni', 'Shakuni', [-3154, -3138, '~From the last time his father is called king up to the war'], 'Taxila', 33.7458, 72.7875, 100, { shape: 'gandhara', edges: GANDHARA }],
    ['Sindhu of Jayadratha', 'Jayadratha', [-3205, -3138, '~From about his wedding to the sister of the Kauravas up to his death in the war'], 'Aror', 27.65, 68.9833, 150, { shape: 'sindhu', edges: 'He is lord of both Sindhu and Sauvira (Mahabharata, Stri Parva 22), so it is drawn along the lower Indus. The epic gives no border and no capital. The seat is Aror, the old capital of Sauvira (Wikipedia, Aror)' }],
    ['Vidarbha of Bhishmaka', 'Bhishmaka', [-3205, -3138, '~Placed around the wedding of his daughter Rukmini to Krishna, and up to the war'], 'Kaundinyapur', 20.98, 78.14, 120, { shape: 'vidarbha', edges: 'Beyond the Vindhya, with Kundina as its capital (Mahabharata, Vana Parva 61 and 73). The Payoshni in the north and the Wainganga in the east come from the later land (Wikipedia, Vidarbha (tribe)). His son Rukmi built a second capital, Bhojakata' }],
  ],
  egyptian: [
    ['Kingdom of Horus', 'Horus', [-5000, -3150, '~Placed before the first kings, about 3100 BC'], 'Buto', 31.196, 30.745, 130, { shape: 'lowerEgypt', edges: 'Lower Egypt, the Nile Delta (Wikipedia, Shabaka Stone)' }],
    ['Kingdom of Set', 'Set (deity)', [-5000, -3150, '~Placed before the first kings, about 3100 BC'], 'Naqada', 25.902, 32.725, 150, { shape: 'upperEgypt', edges: 'Upper Egypt, the Nile valley up to Aswan (Wikipedia, Shabaka Stone)' }],
    ['Both Lands of Horus', 'Shabaka Stone', [-3150, -3100, '~Placed before the first kings, about 3100 BC'], 'Memphis, Egypt', 29.845, 31.251, 150, { shape: ['lowerEgypt', 'upperEgypt'], edges: 'Both halves, after Geb gave Upper Egypt to Horus as well (Wikipedia, Shabaka Stone)' }],
  ],
  mesopotamian: [
    ['Eridu, the first city of kings', 'Eridu', [-244100, -2900, '~The Sumerian King List counts 241,200 years up to the flood, which is placed at about 2900 BC here'], 'Eridu', 30.816, 45.996, 80],
    ['Kish of Etana', 'Etana', [-2850, -2750, '~Placed after the flood, as in the Sumerian King List'], 'Kish (Sumer)', 32.54, 44.605, 90],
    ['Uruk of Gilgamesh', 'Gilgamesh', [-2800, -2600, '~Placed when historians think he may have lived'], 'Uruk', 31.324, 45.637, 100],
  ],
  chinese: [
    ['Realm of the Yellow Emperor', 'Yellow Emperor', [-2697, -2597, 'Traditional reign'], 'Xinzheng', 34.396, 113.74, 230, { shape: 'yellowEmperor', edges: 'To the sea in the east and the Yangtze in the south, and north to Zhuolu (Wikipedia, Yellow Emperor). The west is a guess' }],
    ['Realm of Yao', 'Emperor Yao', [-2356, -2255, 'Traditional reign'], 'Linfen', 36.088, 111.519, 230],
    ['Xia of Yu the Great', 'Xia dynasty', [-2205, -1766, 'Traditional chronology'], 'Erlitou', 34.693, 112.69, 230],
  ],
  japanese: [
    ['Izumo of Okuninushi', 'Ōkuninushi', [-5000, -2000, '~The chronicles put it before the first emperor, without a clear year'], 'Izumo-taisha', 35.3, 132.9, 60, { shape: 'izumo', edges: 'Drawn as the old province of Izumo, the east of Shimane (Wikipedia, Izumo Province)' }],
    ['Yamato of Jimmu', 'Emperor Jimmu', [-660, -585, 'Traditional reign'], 'Kashihara', 34.509, 135.793, 60, { shape: 'yamato', edges: 'Drawn as the old province of Yamato, today Nara (Wikipedia, Yamato Province)' }],
  ],
  celtic: [
    ['Kingdom of the Fir Bolg', 'Fir Bolg', [-1934, -1897, 'Annals of the Four Masters'], 'Hill of Tara', 53.579, -6.612, 200, { shape: 'ireland', edges: 'All of Ireland, which they split into five provinces (Wikipedia, Fir Bolg)' }],
    ['Kingdom of the Tuatha Dé', 'Tuatha Dé Danann', [-1897, -1700, 'Annals of the Four Masters'], 'Hill of Tara', 53.579, -6.612, 200, { shape: 'ireland', edges: 'All of Ireland, won from the Fir Bolg (Wikipedia, Tuatha Dé Danann)' }],
    ['Ulster of Conchobar', 'Conchobar mac Nessa', [-50, 50, 'Irish tradition, which sets the tales in the 1st century'], 'Navan Fort', 54.348, -6.697, 110, { shape: 'ulster', edges: 'The north, down to the Drowes in the west and the Boyne in the east (Wikipedia, Ulaid)' }],
    ['Connacht of Medb', 'Connachta', [-50, 50, 'Irish tradition, which sets the tales in the 1st century'], 'Rathcroghan', 53.802, -8.6, 100, { shape: 'connacht', edges: 'Drawn as the later province of Connacht, west of the Shannon' }],
  ],
  aztec: [
    ['Tollan of Topiltzin', 'Tollan', [923, 947, 'Traditional reign'], 'Tula (Mesoamerican site)', 20.064, -99.341, 120],
  ],
};

// Stories to slide through. The timeline zooms in on the years, and the card lists the turning points.
//   A step is [year, what happened, 'guess' if the year is our estimate]. Without a year it is a place: [null, what happened, latitude, longitude].
export const SAGAS = {
  indian: [
    {
      id: 'mahabharata', name: 'The Mahabharata', wiki: 'Mahabharata', from: -3325, to: -2850, home: [26, 77, 4.4],
      note: 'Tradition dates the death of Krishna to 3102 BC. The epic counts back from there: thirty-six years to the war, thirteen more to the game of dice, and thirty-three from the war to the fire of Khandava. The Bhagavata Purana gives Krishna 125 years, eleven of them before Kansa fell. All other years are estimates in the right order.',
      steps: [
        [-3315, 'Shantanu rules the Kurus from Hastinapura', 'guess'],
        [-3275, 'His young son Vichitravirya becomes king', 'guess'],
        [-3256, 'Vichitravirya dies without a child. Bhishma looks after the kingdom', 'guess'],
        [-3240, 'Kansa takes the throne of Mathura from his father Ugrasena', 'guess'],
        [-3237, 'Pandu is king and conquers eastwards, from Dasharna to Pundra', 'guess'],
        [-3230, 'Pandu leaves for the forest and blind Dhritarashtra rules', 'guess'],
        [-3227, 'Krishna is born in Mathura and hidden from Kansa in Gokul'],
        [-3216, 'Krishna kills Kansa and gives Mathura back to Ugrasena'],
        [-3208, 'The Pandavas defeat Drupada for their teacher Drona, and Panchala is split in two', 'guess'],
        [-3200, 'Jarasandha drives the Yadavas out of Mathura. Krishna leads them west and founds Dvaraka', 'guess'],
        [-3195, 'Dvaraka is the capital of Anarta', 'guess'],
        [-3185, 'The Kuru land is divided. The Pandavas build Indraprastha', 'guess'],
        [-3171, 'Arjuna and Krishna burn the Khandava forest'],
        [-3154, 'Yudhishthira becomes emperor with his royal sacrifice', 'guess'],
        [-3151, 'The Pandavas lose everything at dice and go into exile'],
        [-3138, 'The Kurukshetra War. The Kuru land is one again under Yudhishthira'],
        [-3102, 'Krishna dies and the sea takes Dvaraka. Parikshit gets Hastinapura and Vajra gets Indraprastha'],
        [-3042, 'Janamejaya follows Parikshit and conquers Takshashila', 'guess'],
        [-2900, 'The Ganges takes Hastinapura. Nichakshu moves to Kaushambi', 'guess'],
      ],
    },
    {
      id: 'ramayana', name: "The Ramayana, Rama's journey", wiki: 'Ramayana', from: -2163102, to: -867102, year: -1200000, home: [17.5, 79.5, 4.3], route: true,
      note: 'Tradition puts Rama in the Treta Yuga but gives no year within it, so the journey is told by place. The dashed line only joins the stops. Nobody recorded the road between them.',
      steps: [
        [null, 'Rama is sent away from Ayodhya for fourteen years', 26.799, 82.204],
        [null, 'He crosses the Ganges at Shringaverpur', 25.584, 81.639],
        [null, 'He lives on the hill of Chitrakuta', 25.17, 80.86],
        [null, 'Ravana takes Sita from Panchavati', 20.008, 73.792],
        [null, 'Hanuman and the king of Kishkindha become his allies', 15.335, 76.462],
        [null, 'The army builds a bridge at Rameswaram', 9.288, 79.313],
        [null, 'Rama defeats Ravana in Lanka and brings Sita home', 7.6, 80.8],
      ],
    },
  ],
  greek: [
    {
      id: 'age-of-heroes', name: 'Age of heroes', wiki: 'Greek Heroic Age', from: -1360, to: -1040, home: [37.9, 23.8, 5.6],
      note: 'Eratosthenes dated the fall of Troy to 1184 BC, and tradition puts the return of the sons of Heracles eighty years later. The other years are counted in generations from there, so they are estimates.',
      steps: [
        [-1350, 'Perseus founds Mycenae, and Aeetes rules Colchis', 'guess'],
        [-1300, 'Minos rules Crete', 'guess'],
        [-1280, 'The navy of Minos rules the islands of the Aegean', 'guess'],
        [-1250, 'Theseus joins Attica into one state. Atreus takes the throne of Mycenae', 'guess'],
        [-1210, 'Agamemnon, Menelaus and the kings who will sail to Troy', 'guess'],
        [-1194, 'The Trojan War begins'],
        [-1184, 'Troy falls'],
        [-1176, 'Orestes unites the Peloponnese', 'guess'],
        [-1104, 'The sons of Heracles return and divide the Peloponnese by lot into three'],
      ],
    },
  ],
  roman: [
    {
      id: 'troy-to-rome', name: 'From Aeneas to the last king', wiki: 'Founding of Rome', from: -1265, to: -500, home: [41.8, 12.6, 8],
      note: 'Roman writers gave most of these events a year. Historians doubt that the early kings lived, but the dates are the traditional ones.',
      steps: [
        [-1254, 'Evander settles on the Palatine Hill'],
        [-1181, 'Aeneas founds Lavinium'],
        [-1151, 'His son Ascanius founds Alba Longa'],
        [-753, 'Romulus founds Rome and takes the towns next to it'],
        [-650, 'Rome destroys Alba Longa', 'guess'],
        [-640, 'Ancus Marcius reaches the sea and founds Ostia'],
        [-616, 'Tarquin the Elder wins the Latin towns to the north-east'],
        [-534, 'Tarquin the Proud leads all of Old Latium'],
        [-509, 'The last king is driven out'],
      ],
    },
  ],
  norse: [
    {
      id: 'saga-kings', name: 'Kings of the sagas', wiki: 'Ynglinga saga', from: 280, to: 910, home: [57.6, 13.5, 4.3],
      note: 'The sagas give the order of the kings but no years. Every year here is an estimate, except the time in which Beowulf is set.',
      steps: [
        [300, 'The Ynglings rule from Uppsala', 'guess'],
        [450, 'The Scyldings build their hall at Lejre'],
        [500, 'Beowulf comes from the land of the Geats', 'guess'],
        [640, 'Ingjald burns the other kings of Sweden in his hall and takes their lands', 'guess'],
        [660, 'Ivar Vidfamne conquers Sweden, Denmark and lands across the sea', 'guess'],
        [700, 'Ivar dies and his realm falls apart', 'guess'],
        [705, 'Harald Wartooth wins it all back', 'guess'],
        [750, 'Harald keeps Denmark, and Sigurd Ring rules Sweden under him', 'guess'],
        [770, 'Sigurd wins the Battle of Brávellir and rules both', 'guess'],
        [804, 'Ragnar Lodbrok follows his father', 'guess'],
        [865, 'The sons of Ragnar divide the realm', 'guess'],
      ],
    },
  ],
};
