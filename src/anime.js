// Anime and manga set in real history. They work like the traditions in myths.js, which explains the format.
// The source of a year says where the story tells it, and what the records say when the two differ.
// No spoilers: name the place and the event, never who dies, who wins or how it ends. That goes for the real people too.
export const ANIME = [
  ['vinland', 'Vinland Saga', 'Manga by Makoto Yukimura and its anime. Thorfinn, Canute, Thorkell and Sweyn have real people behind them, but much of the story is invented.', [58, -8, 3.4], [
    ['Thors', 'Before the war', [987, 1002, 'Season 1, episodes 1 to 4'], 'Vinland Saga (manga)', [
      ['Sea battle in Norway', 'Battle of Hjörungavágr', [987, 987, 'Season 1, episode 1, fifteen years before 1002. The real battle was fought around 986'], 'Hjørungavåg', 62.353, 6.072],
      ['Thors sails to the Faroe Islands', 'Faroe Islands', [1002, 1002, 'Season 1, episodes 2 to 4'], 'Faroe Islands', 62, -6.783],
    ]],
    ['The war for England', 'Vikings against London', [1013, 1014, 'Season 1, episodes 8 to 24'], 'Vinland Saga (manga)', [
      ['Thorkell holds London Bridge', 'Thorkell the Tall', [1013, 1013, 'Season 1, episodes 8 and 9'], 'London Bridge', 51.508, -0.088],
      ['Canute in Gainsborough', 'Sweyn Forkbeard', [1013, 1014, 'Season 1, episode 19, after the winter march of 1013'], 'Gainsborough, Lincolnshire', 53.402, -0.773],
      ['The council in York', 'Sweyn Forkbeard', [1014, 1014, 'Season 1, episodes 20 to 24. The records place King Sweyn in Gainsborough at this time, not in York'], 'York', 53.96, -1.08],
    ]],
    ['The farm', 'A new life in Denmark', [1016, 1018, '~Placed from two years after the council in York'], 'Vinland Saga (manga)', [
      ['Thorfinn meets Einar', 'Vinland Saga (manga)', [1016, 1016, '~Season 2. Placed two years after the council in York, on a farm somewhere in southern Denmark']],
      ['Canute in Jelling', 'Cnut', [1018, 1018, 'Season 2. The year comes from the life of the real Cnut'], 'Jelling', 55.754, 9.415],
    ]],
    ['Vinland', 'Across the ocean', [1019, 1024, '~Only in the manga. Placed in the years after the farm'], 'Vinland', [
      ['War of the Jomsvikings', 'Jomsvikings', [1019, 1019, '~Only in the manga. Placed soon after the farm']],
      ['The voyage to Vinland', 'Thorfinn Karlsefni', [1022, 1024, "~Only in the manga. Placed a few years after the farm, at the one Norse site found in North America"], "L'Anse aux Meadows", 51.596, -55.533],
    ]],
  ]],
  ['kingdom', 'Kingdom', 'Manga by Yasuhisa Hara and its anime. The kings, most generals and the great wars are real, and their years come from Sima Qian. The battles are told far more freely.', [35.2, 111.5, 5], [
    ['The boy king', 'Xin and Ying Zheng', [-245, -244, 'Season 1, matched to Sima Qian, Records of the Grand Historian 6'], 'Qin Shi Huang', [
      ['Struggle for the throne', 'Qin Shi Huang', [-245, -245, '~Season 1. Placed just before the first campaign of Xin. Sima Qian tells of no such revolt in these years'], 'Xianyang', 34.33, 108.709],
      ['First battle of Xin', 'Li Xin (Qin)', [-245, -245, 'Season 1. Sima Qian has Duke Biao attack the city of Juan in Wei this year (Records of the Grand Historian 6)'], 'Yuanyang County, Henan', 35.066, 113.94],
      ['Wang Qi against Zhao', 'Kingdom (manga)', [-244, -244, 'Season 1. The year comes from a line on the general Wang Yi in Sima Qian (Records of the Grand Historian 6)']],
    ]],
    ['Wei and the coalition', 'Five states against Qin', [-242, -241, 'Seasons 2 and 3, matched to Sima Qian, Records of the Grand Historian 6'], 'Kingdom (manga)', [
      ['Battle of Shanyang', 'Lian Po', [-242, -242, 'Season 2. Sima Qian has Meng Ao attack Shanyang this year, but does not name Lian Po there (Records of the Grand Historian 6)'], 'Shanyang, Jiaozuo', 35.186, 113.266],
      ['Battle of Hangu Pass', 'Hangu Pass', [-241, -241, 'Season 3. Sima Qian has five states attack Qin together this year (Records of the Grand Historian 6)'], 'Hangu Pass', 34.63, 110.92],
      ['Siege of Zui', 'Qin Shi Huang', [-241, -241, 'Season 3. Sima Qian has Pang Nuan of Zhao attack Zui this year (Records of the Grand Historian 43)'], "Lintong, Xi'an", 34.375, 109.218],
    ]],
    ['Power in Qin', 'Zheng comes of age', [-239, -238, 'Season 4, matched to Sima Qian, Records of the Grand Historian 6'], 'Qin Shi Huang', [
      ['Cheng Jiao at Tunliu', 'Qin Shi Huang', [-239, -239, 'Season 4. Sima Qian also has Cheng Jiao at Tunliu this year (Records of the Grand Historian 6)'], 'Tunliu District', 36.315, 112.892],
      ['The crowning at Yong', 'Qin Shi Huang', [-238, -238, 'Season 4. Sima Qian has Zheng crowned at Yong this year (Records of the Grand Historian 6)'], 'Fengxiang District', 34.56, 107.421],
    ]],
    ['War on Zhao', 'Against Li Mu', [-236, -233, 'Sima Qian, Records of the Grand Historian 6 and 43'], 'Li Mu', [
      ['Wang Jian marches on Ye', 'Wang Jian (Qin)', [-236, -236, 'Sima Qian has Wang Jian, Huan Yi and Yang Duanhe attack Ye this year (Records of the Grand Historian 6)'], 'Ye (Hebei)', 36.275, 114.4],
      ['Li Mu against Huan Yi', 'Li Mu', [-233, -233, "Sima Qian has Li Mu fight Qin near Fei this year (Records of the Grand Historian 43)"], 'Shijiazhuang', 38.042, 114.51],
    ]],
  ]],
  ['samurai', 'Elusive Samurai', 'Manga by Yusei Matsui and its anime. Tokiyuki, the last heir of the Hojo, really lived, and little is known about him. The manga puts the year in the title of every chapter.', [35.4, 137.6, 6], [
    ['The runaway heir', 'Hidden in Suwa', [1333, 1335, 'The Elusive Samurai, episodes 1 to 24'], 'The Elusive Samurai', [
      ['Kamakura falls', 'Siege of Kamakura (1333)', [1333, 1333, 'Episode 1. The real siege was in the same year'], 'Kamakura', 35.32, 139.553],
      ['Tokiyuki hides in Suwa', 'Suwa-taisha', [1333, 1333, 'Episode 3. The real Tokiyuki also fled there'], 'Suwa-taisha', 36.075, 138.091],
      ['The plot in Kyoto', 'Kusunoki Masashige', [1335, 1335, 'Episodes 20 to 22, dated by the chapters of the manga'], 'Kyoto', 35.012, 135.768],
      ['Tokiyuki marches on Kamakura', 'Hōjō Tokiyuki', [1335, 1335, 'Chapters of the manga set in 1335. The real Tokiyuki marched on the city that year'], 'Kamakura', 35.32, 139.553],
    ]],
    ['The war of two courts', 'For the south', [1337, 1353, 'Chapters of the manga set in 1337 to 1353'], 'Nanboku-chō period', [
      ['Tokiyuki joins Akiie', 'Kitabatake Akiie', [1337, 1337, 'Chapters of the manga set in 1337. The real Akiie marched from the north that year'], 'Kamakura', 35.32, 139.553],
      ['Akiie near Osaka', 'Kitabatake Akiie', [1338, 1338, 'Chapters of the manga set in 1338. The real Akiie fought there at Ishizu in June'], 'Sakai', 34.573, 135.483],
      ['Return to Kamakura', 'Hōjō Tokiyuki', [1352, 1352, 'Chapters of the manga set in 1352. The real Tokiyuki fought there that year'], 'Kamakura', 35.32, 139.553],
      ['Tokiyuki at Tatsunokuchi', 'Hōjō Tokiyuki', [1353, 1353, 'A chapter of the manga set in 1353 has this name'], 'Fujisawa, Kanagawa', 35.339, 139.49],
    ]],
  ]],
  ['versailles', 'Rose of Versailles', 'Manga by Riyoko Ikeda and its anime. Marie Antoinette and Fersen are real. Oscar, who commands her guard, and André are invented.', [47.6, 1.2, 5.2], [
    ['The young queen', 'Oscar in the Royal Guard', [1770, 1780, 'Episodes 2 to 20, matched to the real years'], 'Marie Antoinette', [
      ['Oscar guards Marie Antoinette', 'Marie Antoinette', [1770, 1770, 'Episodes 1 and 2. The real princess came to France in the same year'], 'Palace of Versailles', 48.805, 2.12],
      ['Fersen meets Antoinette', 'Axel von Fersen the Younger', [1774, 1774, 'Episode 7. The real Fersen met her at a masked ball in January 1774'], 'Paris', 48.857, 2.352],
      ['Fersen leaves for America', 'Axel von Fersen the Younger', [1780, 1780, 'Episode 20. The real Fersen sailed from Brest on 4 May 1780'], 'Brest, France', 48.39, -4.49],
    ]],
    ['Before the storm', 'Debt and scandal', [1784, 1788, 'Episodes 22 to 29, matched to the real years'], 'Affair of the Diamond Necklace', [
      ['The diamond necklace', 'Affair of the Diamond Necklace', [1784, 1785, 'Episodes 22 and 23. The real affair ran through the same years'], 'Palace of Versailles', 48.805, 2.12],
      ['Oscar and the French Guards', 'French Guards Regiment', [1788, 1788, '~Episode 29. Placed in the year before the revolution'], 'Paris', 48.857, 2.352],
    ]],
    ['The revolution', 'Paris rises', [1789, 1793, 'Episodes 33 to 40, matched to the real years'], 'French Revolution', [
      ['Storming of the Bastille', 'Storming of the Bastille', [1789, 1789, 'Episode 40, on the real day, 14 July 1789'], 'Bastille', 48.853, 2.369],
      ['The flight to Varennes', 'Flight to Varennes', [1791, 1791, 'Episode 40 tells of it. The real flight was in June 1791'], 'Varennes-en-Argonne', 49.227, 5.035],
      ['The queen on trial', 'Marie Antoinette', [1793, 1793, 'Episode 40 tells of it. The real trial was in October 1793'], 'Conciergerie', 48.856, 2.346],
    ]],
  ]],
  ['kamuy', 'Golden Kamuy', 'Manga by Satoru Noda and its anime. Soldiers, convicts and an Ainu girl hunt for stolen gold after the war of 1904 and 1905. The gold is invented. The story gives no year, so most years are guesses.', [45.6, 142.5, 4.7], [
    ['The war', 'Sugimoto the soldier', [1904, 1905, 'The years of the Russo-Japanese War'], 'Russo-Japanese War', [
      ['Sugimoto at Hill 203', 'Siege of Port Arthur', [1904, 1904, 'Sugimoto is a veteran of this real battle of late 1904'], 'Hill 203', 38.829, 121.193],
    ]],
    ['The hunt for the gold', 'Tattooed convicts', [1907, 1908, '~Placed some twenty years after Jack the Ripper, as the story says of one convict'], 'Golden Kamuy', [
      ['Sugimoto meets Asirpa', 'Ainu people', [1907, 1907, '~Season 1. Placed some twenty years after Jack the Ripper, as the story says of one convict'], 'Otaru', 43.183, 141],
      ['The army base in Asahikawa', '7th Division (Imperial Japanese Army)', [1907, 1907, '~Season 2, episode 5. Placed in the first year of the hunt'], 'Asahikawa', 43.767, 142.367],
      ['Raid on Abashiri Prison', 'Abashiri Prison', [1907, 1907, '~Season 2, episodes 10 and 11. Placed in the first year of the hunt'], 'Abashiri Prison', 44.017, 144.231],
      ['The prison on Sakhalin', 'Karafuto Prefecture', [1908, 1908, '~Season 3, episode 10. Placed in the winter after the raid on Abashiri'], 'Alexandrovsk-Sakhalinsky (town)', 50.9, 142.15],
      ['The Sapporo brewery', 'Sapporo Breweries', [1908, 1908, '~Season 5, episode 3. Placed in the year after the raid on Abashiri'], 'Sapporo Beer Museum', 43.072, 141.369],
      ['Battle of Goryōkaku', 'Hijikata Toshizō', [1908, 1908, '~Season 5, episode 11. Placed in the last year of the hunt. The real battle for this fort was in 1869'], 'Goryōkaku', 41.797, 140.757],
    ]],
  ]],
];

export const ANIME_SAGAS = {
  vinland: [{
    id: 'vinland-saga', name: 'Vinland Saga', wiki: 'Vinland Saga (manga)', from: 985, to: 1026, home: [57, -8, 3.6],
    note: 'The borders on the map are the real ones, so you can watch the kingdoms behind the story change. The years up to 1014 come from the anime. The later ones are counted from hints in the plot.',
    steps: [
      [987, 'Thors fights with the Jomsvikings in a sea battle in Norway'],
      [1002, 'Thors sails for England, by way of the Faroe Islands'],
      [1013, 'Sweyn of Denmark invades England. Thorkell guards London Bridge'],
      [1014, 'Prince Canute and the band of Askeladd come to York'],
      [1016, 'Thorfinn works on a farm in Denmark and meets Einar', 'guess'],
      [1018, 'Canute goes to Jelling in Denmark'],
      [1019, 'The Jomsvikings are at war', 'guess'],
      [1022, 'The voyage to Vinland', 'guess'],
    ],
  }],
  kingdom: [{
    id: 'kingdom', name: 'Kingdom', wiki: 'Kingdom (manga)', from: -247, to: -219, home: [35, 112, 4.7],
    note: 'The borders on the map are the real ones, so you can watch Qin grow. The years come from Sima Qian. From 230 BC the steps tell what the records say, not the manga.',
    steps: [
      [-245, 'Xin meets the young king Ying Zheng and goes to his first battle', 'guess'],
      [-244, 'The great general Wang Qi leads the war with Zhao'],
      [-242, 'Qin attacks Shanyang in Wei'],
      [-241, 'Five states attack Qin together. They come to Hangu Pass and Zui'],
      [-239, 'Cheng Jiao leads an army to Tunliu'],
      [-238, 'Zheng is crowned at Yong'],
      [-236, 'Wang Jian marches on Ye in Zhao'],
      [-233, 'Li Mu meets the army of Huan Yi'],
      [-230, 'In the records, Qin marches on Han'],
      [-221, 'In the records, the wars of the seven states end'],
    ],
  }],
  samurai: [{
    id: 'elusive-samurai', name: 'The Elusive Samurai', wiki: 'The Elusive Samurai', from: 1331, to: 1355, home: [35.6, 137.6, 6],
    note: 'The years are those in the chapter titles of the manga, and they match the real wars. The anime has told the story up to 1335.',
    steps: [
      [1333, 'Ashikaga Takauji turns on the Hojo and Kamakura falls. Tokiyuki flees to Suwa'],
      [1335, 'Tokiyuki marches on Kamakura with an army'],
      [1337, 'Tokiyuki marches for the southern court with Kitabatake Akiie'],
      [1338, 'The southern army fights near Osaka'],
      [1352, 'The war comes back to Kamakura'],
      [1353, 'Tokiyuki at Tatsunokuchi'],
    ],
  }],
  versailles: [{
    id: 'rose-of-versailles', name: 'The Rose of Versailles', wiki: 'The Rose of Versailles', from: 1768, to: 1795, home: [47.6, 1.2, 5.2],
    note: 'The great events are real and keep their real years. Oscar and André are invented.',
    steps: [
      [1770, 'Marie Antoinette comes to Versailles and Oscar becomes her guard'],
      [1774, 'She meets the Swedish count Fersen at a masked ball, and becomes queen'],
      [1780, 'Fersen leaves for the war in America'],
      [1784, 'The affair of the diamond necklace shakes the court'],
      [1788, 'Oscar and the French Guards, in a restless Paris', 'guess'],
      [1789, 'The revolution begins, and Paris storms the Bastille'],
      [1791, 'The flight of the royal family to Varennes'],
      [1793, 'Marie Antoinette stands trial in Paris'],
    ],
  }],
  kamuy: [{
    id: 'golden-kamuy', name: 'Golden Kamuy', wiki: 'Golden Kamuy', from: 1902, to: 1910, home: [45.6, 142.5, 4.7],
    note: 'Only the war has sure years. The hunt is placed some twenty years after Jack the Ripper, because the story says so of one convict.',
    steps: [
      [1904, 'Sugimoto fights the Russians at Hill 203'],
      [1905, 'The war ends, and Japan gets the south of Sakhalin'],
      [1907, 'Sugimoto and Asirpa hunt for the gold of the Ainu, up to the raid on Abashiri Prison', 'guess'],
      [1908, 'The trail leads to Sakhalin, Sapporo and the fort of Goryōkaku', 'guess'],
    ],
  }],
};
