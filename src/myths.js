// Myths that can be laid over real history. Every one has a year, and every year says where it comes from.
// A story is [name, Wikipedia article, when, place, latitude, longitude].
//   when: [from, to, source]. Without it, the story takes the years of its age. A source that starts with ~ means that nobody
//   recorded a date and the year is our own estimate, with the reason after the ~. The page marks those as "estimated".
//   Without a place it happens outside this world, or nobody knows where.
// An age is [name, note, when, Wikipedia article, stories].
// The kingdoms are in realms.js.
import { LAST, formatYear, rangeFor } from './time.js';
import { REALMS, SAGAS } from './realms.js';
import { ANIME, ANIME_SAGAS } from './anime.js';
import { area } from './geo.js';
import SHAPES from './shapes.json' with { type: 'json' };

const LIST = [
  ['greek', 'Greek', 'The five ages follow Hesiod. The first gods come from his Theogony.', [38.2, 23.7, 4.8], [
    ['First gods', 'Out of Chaos', [-9400, -5000, '~Placed after the last ice age, long before the first dated legend'], 'Theogony', [
      ['Gaia', 'Gaia', 'Delphi', 38.482, 22.501],
      ['Birth of Aphrodite', 'Aphrodite', 'Paphos', 34.664, 32.627],
      ['The Titans', 'Titans', 'Mount Othrys', 39.017, 22.683],
      ['Chaos', 'Chaos (cosmogony)'],
    ]],
    ['Golden Age', 'Under Cronus', [-5000, -3500, '~Hesiod gives the order of the ages but no years'], 'Golden Age', [
      ['Cronus', 'Cronus', 'Olympia, Greece', 37.638, 21.63],
      ['Birth of Zeus', 'Zeus', 'Psychro Cave', 35.163, 25.445],
      ['War of the Titans', 'Titanomachy', 'Mount Olympus', 40.086, 22.359],
    ]],
    ['Silver Age', 'Under Zeus', [-3500, -2000, '~Hesiod gives the order of the ages but no years'], 'Ages of Man', [
      ['Prometheus', 'Prometheus', 'Mount Kazbek', 42.697, 44.518],
      ['Typhon', 'Typhon', 'Mount Etna', 37.751, 14.993],
      ['Persephone', 'Persephone', 'Eleusis', 38.041, 23.539],
      ['Birth of Apollo', 'Apollo', 'Delos', 37.396, 25.269],
    ]],
    ['Bronze Age', 'Ended by a flood', [-2000, -1500, '~Placed around the dated legends of Cadmus and the flood'], 'Ages of Man', [
      ["Deucalion's flood", 'Deucalion', [-1528, -1528, 'Parian Chronicle'], 'Mount Parnassus', 38.536, 22.622],
      ['Lycaon', 'Lycaon (king of Arcadia)', 'Mount Lykaion', 37.45, 21.987],
      ['Europa', 'Europa (consort of Zeus)', [-2000, -1950, '~Placed with her brother Cadmus'], 'Tyre, Lebanon', 33.27, 35.196],
      ['Cadmus', 'Cadmus', [-2000, -1950, 'Herodotus'], 'Thebes, Greece', 38.319, 23.317],
    ]],
    ['Heroic Age', 'Up to the fall of Troy', [-1400, -1180, '~Placed in the generations before the Trojan War'], 'Greek Heroic Age', [
      ['Trojan War', 'Trojan War', [-1194, -1184, 'Eratosthenes'], 'Troy', 39.957, 26.239],
      ['Perseus', 'Perseus', 'Mycenae', 37.731, 22.756],
      ['Labours of Hercules', 'Labours of Hercules', [-1300, -1290, 'Herodotus, 900 years before his own time'], 'Tiryns', 37.599, 22.8],
      ['The Minotaur', 'Minotaur', 'Knossos', 35.298, 25.163],
      ['The Argonauts', 'Argonauts', [-1300, -1290, '~Placed a generation or more before the Trojan War'], 'Kutaisi', 42.267, 42.7],
      ['Oedipus', 'Oedipus', 'Thebes, Greece', 38.319, 23.317],
      ['The Odyssey', 'Odyssey', [-1184, -1174, 'Ten years, counted from the fall of Troy'], 'Ithaca (island)', 38.367, 20.717],
    ]],
    ['Iron Age', "The poet's own time", [-1180, -146, '~From the fall of Troy to the Roman conquest'], 'Ages of Man', [
      ['Hesiod', 'Hesiod', [-750, -650, 'Historians, from his poems'], 'Ascra', 38.327, 23.074],
      ['The oracle', 'Pythia', [-800, 390, 'Historical record'], 'Delphi', 38.482, 22.501],
      ['Eleusinian Mysteries', 'Eleusinian Mysteries', [-1400, 392, '~The beginning is uncertain. Its roots may be Mycenaean'], 'Eleusis', 38.041, 23.539],
      ['Olympic Games', 'Ancient Olympic Games', [-776, -776, 'Traditional date of the first games'], 'Olympia, Greece', 37.638, 21.63],
    ]],
  ]],
  ['roman', 'Roman', 'The order follows Virgil and Livy.', [41.5, 12.6, 5], [
    ['Age of Saturn', 'Before Rome', [-1500, -1200, '~Placed before Aeneas came to Italy'], 'Saturn (mythology)', [
      ['Saturn', 'Saturn (mythology)', 'Capitoline Hill', 41.893, 12.483],
      ['Janus', 'Janus', 'Janiculum', 41.891, 12.461],
      ['Evander', 'Evander of Pallantium', [-1254, -1244, 'Tradition, sixty years before the Trojan War'], 'Palatine Hill', 41.889, 12.487],
      ['Hercules and Cacus', 'Cacus', [-1250, -1240, '~Placed in the time of Evander'], 'Aventine Hill', 41.883, 12.48],
    ]],
    ['Voyage of Aeneas', 'From Troy to Italy', [-1184, -1151, 'Roman tradition, counted from the fall of Troy'], 'Aeneid', [
      ['Aeneas', 'Aeneas', 'Troy', 39.957, 26.239],
      ['Dido', 'Dido', [-825, -814, 'Timaeus, who dates Carthage to 814 BC'], 'Carthage', 36.853, 10.323],
      ['The Sibyl', 'Cumaean Sibyl', 'Cumae', 40.849, 14.054],
      ['Latinus', 'Latinus', 'Laurentum', 41.711, 12.347],
    ]],
    ['Alba Longa', 'Sons of Aeneas', [-1151, -753, 'Roman tradition'], 'Alba Longa', [
      ['Ascanius', 'Ascanius', [-1176, -1138, 'Traditional reign'], 'Alba Longa', 41.747, 12.65],
      ['Rhea Silvia', 'Rhea Silvia', [-794, -752, 'Roman tradition'], 'Alba Longa', 41.747, 12.65],
      ['Numitor', 'Numitor', [-794, -752, 'Roman tradition'], 'Alba Longa', 41.747, 12.65],
    ]],
    ['Founding of Rome', 'Traditionally 753 BC', [-753, -716, 'Roman tradition, after Varro'], 'Founding of Rome', [
      ['Romulus and Remus', 'Romulus and Remus', [-753, -753, 'Varro'], 'Palatine Hill', 41.889, 12.487],
      ['The Sabine women', 'Rape of the Sabine women', [-752, -752, 'Roman triumph lists'], 'Circus Maximus', 41.886, 12.485],
      ['Tarpeia', 'Tarpeia', [-752, -745, 'Roman tradition'], 'Tarpeian Rock', 41.891, 12.482],
    ]],
    ['Seven kings', 'Traditionally to 509 BC', [-753, -509, 'Roman tradition'], 'Roman Kingdom', [
      ['Numa Pompilius', 'Numa Pompilius', [-715, -672, 'Traditional reign'], 'Rome', 41.893, 12.483],
      ['Egeria', 'Egeria (mythology)', [-715, -672, 'The traditional reign of Numa'], 'Lake Nemi', 41.713, 12.703],
      ['Lucretia', 'Lucretia', [-510, -508, 'Roman tradition'], 'Collatia', 41.93, 12.66],
      ['Horatius at the bridge', 'Horatius Cocles', [-508, -508, 'Roman tradition'], 'Pons Sublicius', 41.886, 12.475],
    ]],
  ]],
  ['norse', 'Norse', 'The order follows the Voluspa, with the sagas added. Much of it happens outside our world.', [61, 5, 3.6], [
    ['Creation', 'From ice and fire', [-9500, -8000, '~Placed at the end of the last ice age, because the story begins with melting ice'], 'Norse cosmology', [
      ['The Prose Edda', 'Prose Edda', [1220, 1220, 'The year it was written, about'], 'Reykholt, Western Iceland', 64.665, -21.292],
      ['Ymir', 'Ymir'],
      ['Ginnungagap', 'Ginnungagap'],
      ['Yggdrasil', 'Yggdrasil'],
      ['Ask and Embla', 'Ask and Embla'],
    ]],
    ['Age of the gods', 'Aesir and Vanir', [-2000, 300, '~Placed before the heroes. The sources give no years'], 'Æsir', [
      ['Odin', 'Odin', 'Odense', 55.396, 10.388],
      ['Thor', 'Thor', 'Tórshavn', 62.011, -6.774],
      ['Freyr', 'Freyr', 'Gamla Uppsala', 59.898, 17.633],
      ['Gefjon', 'Gefjon', 'Zealand', 55.5, 11.75],
      ['War of the gods', 'Æsir–Vanir War'],
      ['The mead of poetry', 'Mead of poetry'],
    ]],
    ['Age of heroes', 'The sagas', [400, 900, '~Placed in the centuries in which the sagas are set'], 'Legendary saga', [
      ['Sigurd', 'Sigurd', [450, 575, '~Placed with the kings of the 5th and 6th centuries whom the story echoes'], 'Drachenfels (Siebengebirge)', 50.665, 7.21],
      ['Beowulf', 'Beowulf', [450, 550, 'Set in the 5th and 6th centuries'], 'Lejre', 55.605, 11.97],
      ['Wayland the Smith', 'Wayland the Smith', "Wayland's Smithy", 51.567, -1.595],
      ['The endless battle', 'Hjaðningavíg', 'Hoy', 58.85, -3.3],
      ['Ragnar Lodbrok', 'Ragnar Lodbrok', [800, 870, 'Set in the 9th century'], 'Northumbria', 55, -2.5],
    ]],
    ['Death of Baldr', 'The first loss', [500, 535, '~Placed just before Ragnarok'], 'Baldr', [
      ['Baldr', 'Baldr'],
      ['Loki', 'Loki'],
      ['Hel', 'Hel (mythological being)'],
      ['Ride to the dead', 'Hermóðr'],
    ]],
    ['Ragnarok', 'Doom of the gods', [536, 550, '~Placed at the long winter of AD 536, which may have shaped the story'], 'Ragnarök', [
      ['Surtr', 'Surtr', 'Surtshellir', 64.783, -20.717],
      ['Víðarr', 'Víðarr', 'Gosforth Cross', 54.419, -3.432],
      ['Fenrir', 'Fenrir'],
      ['The Midgard serpent', 'Jörmungandr'],
      ['The long winter', 'Fimbulwinter'],
    ]],
    ['World reborn', 'Green again', [551, 600, '~Placed right after Ragnarok'], 'Ragnarök', [
      ['Líf and Lífþrasir', 'Líf and Lífþrasir'],
      ['Gimlé', 'Gimlé'],
      ['Iðavöllr', 'Iðavöllr'],
    ]],
  ]],
  ['indian', 'Indian', 'The four yugas of Hindu tradition, which repeat in a cycle.', [22.5, 80, 4], [
    ['Satya Yuga', '1,728,000 years', [-3891102, -2163102, 'The traditional count of the yugas'], 'Satya Yuga', [
      ['Churning of the ocean', 'Samudra Manthana', 'Mandar Hill', 24.841, 87.036],
      ['Manu and the fish', 'Matsya', 'Manali, Himachal Pradesh', 32.243, 77.189],
      ['Narasimha', 'Narasimha', 'Ahobilam', 15.133, 78.717],
      ["Daksha's sacrifice", 'Daksha yajna', 'Kankhal', 29.93, 78.15],
    ]],
    ['Treta Yuga', '1,296,000 years', [-2163102, -867102, 'The traditional count of the yugas'], 'Treta Yuga', [
      ['Rama', 'Rama', 'Ayodhya', 26.799, 82.204],
      ['Sita', 'Sita', 'Janakpur', 26.73, 85.926],
      ['Hanuman', 'Hanuman', 'Hampi', 15.335, 76.462],
      ['Bridge to Lanka', "Adam's Bridge", 'Rameswaram', 9.288, 79.313],
      ['Ravana', 'Ravana', 'Sri Lanka', 7.2, 80.8],
      ['Descent of the Ganges', 'Bhagiratha', 'Gangotri', 30.98, 78.93],
      ['Vamana', 'Vamana', 'Thrikkakara', 10.035, 76.329],
    ]],
    ['Dvapara Yuga', '864,000 years', [-867102, -3102, 'The traditional count of the yugas'], 'Dvapara Yuga', [
      ['Krishna', 'Krishna', [-3227, -3102, 'The Bhagavata Purana, 125 years up to his death in 3102 BC'], 'Mathura', 27.492, 77.674],
      ['Fall of Kansa', 'Kamsa', [-3216, -3216, 'The Bhagavata Purana, after eleven years of Krishna in the cowherd village'], 'Mathura', 27.492, 77.674],
      ['Kurukshetra War', 'Kurukshetra War', [-3138, -3138, 'The epic, thirty-six years before the death of Krishna in 3102 BC'], 'Kurukshetra', 29.966, 76.837],
      ['Draupadi', 'Draupadi', [-3186, -3102, '~Her wedding is placed just before the Kuru land was divided'], 'Kampil', 27.615, 79.28],
      ['The Pandavas', 'Pandava', [-3228, -3102, '~Their birth is placed next to that of Krishna'], 'Hastinapur', 29.17, 78.02],
      ["Krishna's city", 'Dvārakā', [-3200, -3102, '~Placed after the attacks of Jarasandha on Mathura'], 'Dwarka', 22.24, 68.97],
    ]],
    ['Kali Yuga', 'Traditionally since 3102 BC', [-3102, 428899, 'The traditional count of the yugas'], 'Kali Yuga', [
      ['Death of Krishna', 'Bhalka', [-3102, -3102, 'Puranic tradition'], 'Veraval', 20.9, 70.37],
      ['Parikshit', 'Parikshit', [-3102, -3042, 'The epic, a reign of sixty years'], 'Hastinapur', 29.17, 78.02],
      ['Kalki, still to come', 'Kalki', [428899, 428899, 'The end of the Kali Yuga'], 'Sambhal', 28.58, 78.55],
    ]],
  ]],
  ['egyptian', 'Egyptian', 'Each city told its own version of the beginning.', [26.8, 31.5, 5], [
    ['Creation', 'Out of the waters', [-9800, -9000, '~Placed before the gods ruled Egypt'], 'Ancient Egyptian creation myths', [
      ['Atum', 'Atum', 'Heliopolis (ancient Egypt)', 30.129, 31.307],
      ['The Eight', 'Ogdoad (Egyptian)', 'Hermopolis', 27.782, 30.804],
      ['Ptah', 'Ptah', 'Memphis, Egypt', 29.845, 31.251],
      ['Khnum', 'Khnum', 'Elephantine', 24.085, 32.887],
    ]],
    ['Reign of Ra', 'Gods on Earth', [-9000, -6500, '~King lists put the gods before the first kings, without a year'], 'Ra', [
      ['Ra', 'Ra', 'Heliopolis (ancient Egypt)', 30.129, 31.307],
      ['The angry goddess', 'Sekhmet', 'Memphis, Egypt', 29.845, 31.251],
      ['Hathor', 'Hathor', 'Dendera', 26.142, 32.67],
      ['The heavenly cow', 'Book of the Heavenly Cow', 'Valley of the Kings', 25.74, 32.602],
    ]],
    ['Osiris and Isis', 'The murdered king', [-6500, -5000, '~King lists put the gods before the first kings, without a year'], 'Osiris myth', [
      ['Osiris', 'Osiris', 'Abydos, Egypt', 26.185, 31.919],
      ['Isis', 'Isis', 'Philae', 24.025, 32.884],
      ['Search for the coffin', 'Osiris myth', 'Byblos', 34.119, 35.646],
      ['Childhood of Horus', 'Harpocrates', 'Buto', 31.196, 30.745],
    ]],
    ['Horus and Set', 'War for the throne', [-5000, -3100, '~Placed before the first kings, about 3100 BC'], 'The Contendings of Horus and Seth', [
      ['Horus', 'Horus', 'Edfu', 24.978, 32.873],
      ['Set', 'Set (deity)', 'Naqada', 25.902, 32.725],
      ['Thoth', 'Thoth', 'Hermopolis', 27.782, 30.804],
    ]],
    ['The afterlife', 'Judging the dead', [-2400, -50, '~Placed in the centuries in which these beliefs were written down'], 'Duat', [
      ['Book of the Dead', 'Book of the Dead', [-1550, -50, 'The time it was in use'], 'Valley of the Kings', 25.74, 32.602],
      ['Anubis', 'Anubis', 'Saqqara', 29.871, 31.216],
      ['Apep', 'Apep'],
      ['The Duat', 'Duat'],
    ]],
  ]],
  ['mesopotamian', 'Mesopotamian', 'The order follows the Sumerian King List and the epics.', [32.5, 45, 5.2], [
    ['Creation', 'Order from the sea', [-300000, -244100, '~Placed before the first kings of the Sumerian King List'], 'Enūma Eliš', [
      ['Marduk', 'Marduk', 'Babylon', 32.542, 44.421],
      ['Enki', 'Enki', 'Eridu', 30.816, 45.996],
      ['Enlil', 'Enlil', 'Nippur', 32.127, 45.231],
      ['Tiamat', 'Tiamat'],
    ]],
    ['Before the flood', 'Kings of vast age', [-244100, -2900, '~The Sumerian King List counts 241,200 years up to the flood, which is placed at about 2900 BC here'], 'Sumerian King List', [
      ['Adapa', 'Adapa', 'Eridu', 30.816, 45.996],
      ['Dumuzid', 'Dumuzid', [-107300, -71300, '~The Sumerian King List makes him the last king of Bad-tibira, for 36,000 years'], 'Bad-tibira', 31.383, 45.999],
      ['The seven sages', 'Apkallu', 'Eridu', 30.816, 45.996],
    ]],
    ['The great flood', 'The gods regret', [-2900, -2850, '~Placed at a real flood in Shuruppak, about 2900 BC'], 'Gilgamesh flood myth', [
      ['Ziusudra', 'Ziusudra', 'Shuruppak', 31.777, 45.51],
      ['Atrahasis', 'Atra-Hasis', 'Sippar', 33.059, 44.252],
      ['Utnapishtim', 'Utnapishtim', 'Dilmun', 26.03, 50.55],
    ]],
    ['Age of heroes', 'After the flood', [-2850, -2600, '~Placed after the flood, when historians think Gilgamesh may have lived'], 'Epic of Gilgamesh', [
      ['Gilgamesh', 'Gilgamesh', [-2800, -2600, '~Placed when historians think he may have lived'], 'Uruk', 31.324, 45.637],
      ['Humbaba', 'Humbaba', 'Mount Lebanon', 34.3, 36.117],
      ['Etana', 'Etana', 'Kish (Sumer)', 32.54, 44.605],
      ['Descent of Inanna', 'Descent of Inanna into the Underworld', 'Kutha', 32.76, 44.613],
      ['Enmerkar', 'Enmerkar', [-2825, -2800, '~Placed between Etana and Gilgamesh, as in the Sumerian King List'], 'Uruk', 31.324, 45.637],
    ]],
  ]],
  ['chinese', 'Chinese', 'Old texts give several orders. This is a common one.', [34.5, 112, 4], [
    ['Creation', 'The cosmic egg', [-9000, -2953, '~Placed before the first ruler'], 'Chinese creation myths', [
      ['Nüwa', 'Nüwa', 'She County, Hebei', 36.585, 113.673],
      ['Fuxi', 'Fuxi', [-2952, -2838, 'Traditional chronology, after Martini'], 'Tianshui', 34.581, 105.725],
      ['Pangu', 'Pangu'],
    ]],
    ['Sovereigns', 'Gods who taught', [-2952, -2255, 'Traditional chronology'], 'Three Sovereigns and Five Emperors', [
      ['Shennong', 'Shennong', [-2838, -2699, '~Placed between Fuxi and the Yellow Emperor'], 'Shennongjia', 31.745, 110.676],
      ['Yellow Emperor', 'Yellow Emperor', [-2697, -2597, 'Traditional reign'], 'Xinzheng', 34.396, 113.74],
      ['Battle of Zhuolu', 'Battle of Zhuolu', [-2600, -2500, 'Traditionally the 26th century BC'], 'Zhuolu County', 40.379, 115.205],
      ['Emperor Yao', 'Emperor Yao', [-2356, -2255, 'Traditional reign'], 'Linfen', 36.088, 111.519],
      ['The ten suns', 'Hou Yi', [-2356, -2255, '~Placed in the reign of Emperor Yao']],
      ["Chang'e", "Chang'e", [-2356, -2255, '~Placed in the reign of Emperor Yao']],
    ]],
    ['The great flood', 'Two generations', [-2300, -2200, 'Traditional chronology'], 'Great Flood (China)', [
      ['Yu the Great', 'Yu the Great', [-2205, -2195, 'Traditional start of the Xia dynasty'], 'Shaoxing', 29.997, 120.584],
      ['Nine cauldrons', 'Nine Tripod Cauldrons', [-2205, -2195, '~Placed in the reign of Yu'], 'Erlitou', 34.693, 112.69],
    ]],
    ['Later legends', 'Folk tales', [-221, 1279, '~Placed in the dynasties in which the tales are set'], 'Chinese mythology', [
      ['Monkey King', 'Sun Wukong', [629, 645, '~Placed at the real journey of the monk Xuanzang'], 'Lianyungang', 34.597, 119.222],
      ['Eight Immortals', 'Eight Immortals', [618, 1279, 'Said to have lived in the Tang and Song dynasties'], 'Penglai, Shandong', 37.811, 120.759],
      ['White Snake', 'Legend of the White Snake', [1127, 1279, '~Placed in the Southern Song dynasty'], 'West Lake', 30.243, 120.147],
      ['Lady Meng Jiang', 'Lady Meng Jiang', [-221, -207, 'Set in the Qin dynasty'], 'Shanhai Pass', 40.009, 119.754],
    ]],
  ]],
  ['japanese', 'Japanese', 'The order follows the Kojiki.', [34.6, 134.8, 4.8], [
    ['Birth of the land', 'Izanagi and Izanami', [-9000, -5000, '~The chronicles put it before the first emperor, without a clear year'], 'Kuniumi', [
      ['Izanagi', 'Izanagi', 'Awaji Island', 34.4, 134.85],
      ['Izanami', 'Izanami', 'Higashiizumo', 35.428, 133.15],
      ['Amaterasu', 'Amaterasu', 'Ise, Mie', 34.488, 136.709],
      ['The rock cave', 'Ama-no-Iwato', 'Takachiho, Miyazaki', 32.712, 131.308],
    ]],
    ['Izumo', 'Storm god and heirs', [-5000, -2000, '~The chronicles put it before the first emperor, without a clear year'], 'Susanoo-no-Mikoto', [
      ['Eight-headed serpent', 'Yamata no Orochi', 'Okuizumo, Shimane', 35.197, 133.003],
      ['Okuninushi', 'Ōkuninushi', 'Izumo-taisha', 35.402, 132.685],
      ['Hare of Inaba', 'Hare of Inaba', 'Tottori (city)', 35.501, 134.235],
    ]],
    ['Descent from heaven', 'The grandson of the sun', [-2000, -661, '~The chronicles put it before the first emperor, without a clear year'], 'Tenson kōrin', [
      ['Ninigi', 'Ninigi-no-Mikoto', 'Takachiho, Miyazaki', 32.712, 131.308],
      ['Blossom princess', 'Konohanasakuya-hime', 'Mount Fuji', 35.361, 138.727],
      ['Hoori', 'Hoori', 'Udo Shrine', 31.65, 131.466],
    ]],
    ['First emperors', 'Traditionally from 660 BC', [-660, 269, 'Traditional reigns'], 'Emperor Jimmu', [
      ['Jimmu', 'Emperor Jimmu', [-660, -585, 'Traditional reign'], 'Kashihara', 34.509, 135.793],
      ['Yamato Takeru', 'Yamato Takeru', [72, 114, 'Traditional dates'], 'Kameyama, Mie', 34.856, 136.452],
      ['Empress Jingu', 'Empress Jingū', [201, 269, 'Traditional reign'], 'Fukuoka', 33.59, 130.402],
    ]],
  ]],
  ['celtic', 'Celtic', 'The four groups in which scholars sort Irish and Welsh tales.', [53.2, -6.2, 5.2], [
    ['Invasions', 'Gods take Ireland', [-2680, -1700, 'Annals of the Four Masters'], 'Mythological Cycle', [
      ['Tuatha Dé Danann', 'Tuatha Dé Danann', [-1897, -1700, 'Annals of the Four Masters'], 'Hill of Tara', 53.579, -6.612],
      ['Battle of Moytura', 'Cath Maige Tuired', [-1870, -1870, 'Annals of the Four Masters, the end of the reign of Nuada'], 'Lough Arrow', 54.06, -8.33],
      ['The Dagda', 'The Dagda', [-1830, -1750, 'Annals of the Four Masters'], 'Newgrange', 53.695, -6.476],
      ['The Milesians', 'Milesians (Irish)', [-1700, -1690, 'Annals of the Four Masters'], 'Kenmare River', 51.75, -9.98],
    ]],
    ['Ulster heroes', 'Red Branch', [-50, 50, 'Irish tradition, which sets the tales in the 1st century'], 'Ulster Cycle', [
      ['Cu Chulainn', 'Cú Chulainn', [-25, 1, 'The Irish annals date his death to AD 1'], 'Navan Fort', 54.348, -6.697],
      ['The Cattle Raid', 'Táin Bó Cúailnge', 'Cooley Peninsula', 54.02, -6.25],
      ['Queen Medb', 'Medb', 'Rathcroghan', 53.802, -8.304],
    ]],
    ['Fianna', 'Finn and his band', [200, 300, 'Irish tradition, in the time of King Cormac'], 'Fenian Cycle', [
      ['Finn McCool', 'Fionn mac Cumhaill', 'Hill of Allen', 53.221, -6.861],
      ["The Giant's Causeway", "Giant's Causeway", "Giant's Causeway", 55.241, -6.512],
      ['Diarmuid and Grainne', 'The Pursuit of Diarmuid and Gráinne', 'Benbulbin', 54.366, -8.471],
      ['Land of Youth', 'Tír na nÓg'],
    ]],
    ['Welsh tales', 'Mabinogion and Arthur', [-300, 600, '~The tales give no years'], 'Mabinogion', [
      ['Bran the Blessed', 'Brân the Blessed', 'Harlech Castle', 52.86, -4.109],
      ['Pwyll', 'Pwyll', 'Narberth, Pembrokeshire', 51.799, -4.742],
      ['King Arthur', 'King Arthur', [500, 539, 'Welsh Annals, for his battles'], 'Tintagel Castle', 50.668, -4.759],
      ['Merlin', 'Merlin', [500, 573, '~Placed between Arthur and the battle of Arfderydd'], 'Dinas Emrys', 53.023, -4.079],
    ]],
  ]],
  ['aztec', 'Aztec', 'The world has ended four times. This is the fifth.', [19.6, -98.9, 5.6], [
    ['First Sun', 'Ended by jaguars', [-955, -279, '~Counted back from the length of each sun on the Aztec sun stone'], 'Five Suns', [
      ['Tezcatlipoca', 'Tezcatlipoca', 'Texcoco, State of Mexico', 19.51, -98.88],
      ['Ometeotl', 'Ōmeteōtl'],
    ]],
    ['Second Sun', 'Ended by wind', [-279, 86, '~Counted back from the length of each sun on the Aztec sun stone'], 'Five Suns', [
      ['Quetzalcoatl', 'Quetzalcōātl', 'Cholula (Mesoamerican site)', 19.058, -98.302],
      ['Lord of the wind', 'Ehecatl', 'Calixtlahuaca', 19.334, -99.691],
    ]],
    ['Third Sun', 'Ended by fiery rain', [86, 398, '~Counted back from the length of each sun on the Aztec sun stone'], 'Five Suns', [
      ['Tlaloc', 'Tláloc', 'Mount Tlaloc', 19.412, -98.712],
    ]],
    ['Fourth Sun', 'Ended by flood', [398, 1074, '~Counted back from the length of each sun on the Aztec sun stone'], 'Five Suns', [
      ['Chalchiuhtlicue', 'Chalchiuhtlicue', 'Teotihuacan', 19.692, -98.844],
    ]],
    ['Fifth Sun', 'The present world', [1074, LAST, '~Counted back from the length of each sun on the Aztec sun stone'], 'Five Suns', [
      ['Birth of the sun', 'Tonatiuh', 'Teotihuacan', 19.692, -98.844],
      ['Huitzilopochtli', 'Huītzilōpōchtli', [1325, 1521, '~Placed in the time of the Aztec capital'], 'Templo Mayor', 19.435, -99.131],
      ['The lost homeland', 'Aztlán', [1064, 1065, 'Aztec tradition, matched to our calendar']],
      ['The two volcanoes', 'Popocatépetl and Iztaccíhuatl', 'Iztaccihuatl', 19.179, -98.642],
      ['Topiltzin', 'Topiltzin Quetzalcoatl', [843, 895, 'Annals of Cuauhtitlan. Other counts give 895 to 947'], 'Tula (Mesoamerican site)', 20.064, -99.341],
    ]],
  ]],
];

export const COLOURS = {
  greek: '#57b8ff', roman: '#c58bff', norse: '#eef4ff', indian: '#ff9d3c', egyptian: '#ffe04a',
  mesopotamian: '#d3b48c', chinese: '#ff5f6e', japanese: '#ff9ecb', celtic: '#5fe37d', aztec: '#2fe0c8',
  vinland: '#8f9dff', kingdom: '#c6ea3a', samurai: '#4f7dff', versailles: '#ff5fd2', kamuy: '#c98a4b',
};

export const slugOf = (text) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replaceAll('þ', 'th').replaceAll('ð', 'd').replaceAll('œ', 'oe').replaceAll("'", '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

let serial = 0; // the map wants numbers as ids
const dated = ([from, to, source]) => ({ from, to, estimated: source.startsWith('~'), source: source.replace(/^~/, '') });
const entry = (t, age, [name, wiki, ...rest]) => {
  const own = Array.isArray(rest[0]) && rest.shift();
  const [place, lat, lng, km, more] = rest;
  return { n: ++serial, id: slugOf(name), t, age, name, wiki, ...dated(own || age.when), at: place, place: place?.replace(/(, .*| \([^)]*\))$/, ''), lat, lng, km, ...land(more) };
};
// The drawn land of a kingdom, if its sources say how far it reached.
function land({ shape, edges, kind = 'Kingdom' } = {}) {
  if (!shape) return { kind };
  const coordinates = [shape].flat().flatMap((name) => (SHAPES[name].type === 'Polygon' ? [SHAPES[name].coordinates] : SHAPES[name].coordinates));
  const geometry = { type: 'MultiPolygon', coordinates };
  return { kind, edges, shape: geometry, middle: SHAPES[[shape].flat()[0]].middle, area: area(geometry) };
}

// Anime set in real history comes last. It is ticked like a tradition, but it is never called a myth.
export const TRADITIONS = [...LIST, ...ANIME].map(([id, name, order, [lat, lng, zoom], ages]) => {
  const t = { id, name, order, anime: id in ANIME_SAGAS, colour: COLOURS[id], home: { lat, lng, zoom } };
  t.ages = ages.map(([title, note, when, wiki, stories]) => {
    const age = { title, note, wiki, when, ...dated(when) };
    age.stories = stories.map((s) => entry(t, age, s));
    return age;
  });
  t.realms = (REALMS[id] ?? []).map((r) => entry(t, null, r));
  // Where one kingdom ends as another begins, the year belongs to the new one, so the map never shows both.
  // Not addYears, which stops where recorded history does. There is no year 0.
  for (const s of t.realms) s.until = s.from < s.to && t.realms.some((o) => o.from === s.to) ? s.to - 1 || -1 : s.to;
  t.sagas = (SAGAS[id] ?? ANIME_SAGAS[id] ?? []).map((s) => ({ ...s, t, steps: s.steps.map(([year, text, ...rest]) => (year ? { year, text, estimated: rest[0] === 'guess' } : { text, lat: rest[0], lng: rest[1] })) }));
  t.all = [...t.realms, ...t.ages.flatMap((a) => a.stories)];
  return t;
});

export const MYTHS = TRADITIONS.filter((t) => !t.anime);
// What to call one story and many: "Norse myth", "Vinland Saga anime".
export const oneOf = (t) => `${t.name} ${t.anime ? 'anime' : 'myth'}`;
export const manyOf = (t) => `${t.name} ${t.anime ? 'stories' : 'myths'}`;
export const kindsIn = (list) => [list.some((s) => !s.t.anime) && 'myths', list.some((s) => s.t.anime) && 'anime'].filter(Boolean).join(' and ');

export const traditionOf = (id) => TRADITIONS.find((t) => t.id === id) ?? null;
export const mythOf = (tradition, id) => traditionOf(tradition)?.all.find((s) => s.id === id) ?? null;

// The timeline stretches back to hold every ticked myth, however old it is. See rangeFor in time.js.
export const mythRange = (ids) => rangeFor(TRADITIONS.filter((t) => ids.has(t.id)).flatMap((t) => [...t.all, ...t.ages]));
// A story shows a little before and after its years. A kingdom keeps to them, so that its map changes on the right one.
// A myth that is still to come has a card but no place on the timeline, which ends in the present.
export const isAhead = (s) => s.from > LAST;
export const mythActive = (s, year, span = 0) => (s.km && s.from < s.to ? year >= s.from && year <= s.until : year >= s.from - span && year <= s.to + span);
// Every kingdom that was ruled from the same seat, in order.
export const lineOf = (s) => (s.km ? s.t.realms.filter((o) => o.at === s.at).sort((a, b) => a.from - b.from || a.to - b.to) : []);

export const sagaOf = (id) => TRADITIONS.flatMap((t) => t.sagas).find((s) => s.id === id) ?? null;
// The step of a story that a year belongs to, or -1 before the first one.
export const stepAt = (saga, year) => saga.steps.findLastIndex((s) => s.year <= year);

export function mythWhen({ from, to, estimated }) {
  const about = estimated ? 'about ' : '';
  if (isAhead({ from })) return `still to come, ${about}${from === to ? `in ${formatYear(from)}` : `${formatYear(from)} to ${formatYear(to)}`}`;
  if (from === to) return about + formatYear(from);
  return `${about}${formatYear(from)} to ${to === LAST ? 'today' : formatYear(to)}`;
}
