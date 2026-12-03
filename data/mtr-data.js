/**
 * Complete Hong Kong MTR Heavy Rail Dataset
 * 10 Heavy Rail Lines · 98 Unique Stations
 * Coordinates in WGS84 (latitude, longitude)
 */

export const LINES = {
  ISL: {
    code: 'ISL',
    tc: '港島綫',
    en: 'Island Line',
    color: '#0071CE',
    textColor: '#FFFFFF',
    upDest: { tc: '柴灣', en: 'Chai Wan' },
    downDest: { tc: '堅尼地城', en: 'Kennedy Town' },
    stations: [
      'KET', 'HKU', 'SYP', 'SHW', 'CEN', 'ADM', 'WAC', 'CAB', 'TIH',
      'FOH', 'NOP', 'QUB', 'TAK', 'SWH', 'SKW', 'HFC', 'CHW',
    ],
  },
  TWL: {
    code: 'TWL',
    tc: '荃灣綫',
    en: 'Tsuen Wan Line',
    color: '#E2231A',
    textColor: '#FFFFFF',
    upDest: { tc: '荃灣', en: 'Tsuen Wan' },
    downDest: { tc: '中環', en: 'Central' },
    stations: [
      'CEN', 'ADM', 'TST', 'JOR', 'YMT', 'MOK', 'PRE', 'SSP',
      'CSW', 'LCK', 'MEF', 'LAK', 'KWF', 'KWH', 'TWH', 'TSW',
    ],
  },
  KTL: {
    code: 'KTL',
    tc: '觀塘綫',
    en: 'Kwun Tong Line',
    color: '#00AB4E',
    textColor: '#FFFFFF',
    upDest: { tc: '調景嶺', en: 'Tiu Keng Leng' },
    downDest: { tc: '黃埔', en: 'Whampoa' },
    stations: [
      'WHA', 'HOM', 'YMT', 'MOK', 'PRE', 'SKM', 'KOT', 'LOF', 'WTS',
      'DIH', 'CHH', 'KOB', 'NTK', 'KWT', 'LAT', 'YAT', 'TIK',
    ],
  },
  TKL: {
    code: 'TKL',
    tc: '將軍澳綫',
    en: 'Tseung Kwan O Line',
    color: '#7D499D',
    textColor: '#FFFFFF',
    upDest: { tc: '寶琳／康城', en: 'Po Lam / LOHAS Park' },
    downDest: { tc: '北角', en: 'North Point' },
    stations: ['NOP', 'QUB', 'YAT', 'TIK', 'TKO', 'LHP', 'HAH', 'POA'],
  },
  TCL: {
    code: 'TCL',
    tc: '東涌綫',
    en: 'Tung Chung Line',
    color: '#F7943E',
    textColor: '#111827',
    upDest: { tc: '東涌', en: 'Tung Chung' },
    downDest: { tc: '香港', en: 'Hong Kong' },
    stations: ['HOK', 'KOW', 'OLY', 'NAC', 'LAK', 'TSY', 'SUN', 'TUC'],
  },
  EAL: {
    code: 'EAL',
    tc: '東鐵綫',
    en: 'East Rail Line',
    color: '#53B7E8',
    textColor: '#0B1320',
    upDest: { tc: '羅湖／落馬洲', en: 'Lo Wu / Lok Ma Chau' },
    downDest: { tc: '金鐘', en: 'Admiralty' },
    stations: [
      'ADM', 'EXC', 'HUH', 'MKK', 'KOT', 'TAW', 'SHT', 'FOT',
      'RAC', 'UNI', 'TAP', 'TWO', 'FAN', 'SHS', 'LOW', 'LMC',
    ],
  },
  TML: {
    code: 'TML',
    tc: '屯馬綫',
    en: 'Tuen Ma Line',
    color: '#923011',
    textColor: '#FFFFFF',
    upDest: { tc: '屯門', en: 'Tuen Mun' },
    downDest: { tc: '烏溪沙', en: 'Wu Kai Sha' },
    stations: [
      'WKS', 'MOS', 'HEO', 'TSH', 'SHM', 'CIO', 'STW', 'CKT', 'TAW',
      'HIK', 'DIH', 'KAT', 'SUW', 'TKW', 'HOM', 'HUH', 'ETS', 'AUS',
      'NAC', 'MEF', 'TWW', 'KSR', 'YUL', 'LOP', 'TIS', 'SIH', 'TUM',
    ],
  },
  SIL: {
    code: 'SIL',
    tc: '南港島綫',
    en: 'South Island Line',
    color: '#B6BD00',
    textColor: '#111827',
    upDest: { tc: '海怡半島', en: 'South Horizons' },
    downDest: { tc: '金鐘', en: 'Admiralty' },
    stations: ['ADM', 'OCP', 'WCH', 'LET', 'SOH'],
  },
  AEL: {
    code: 'AEL',
    tc: '機場快綫',
    en: 'Airport Express',
    color: '#00888A',
    textColor: '#FFFFFF',
    upDest: { tc: '機場／博覽館', en: 'Airport / AsiaWorld-Expo' },
    downDest: { tc: '香港', en: 'Hong Kong' },
    stations: ['HOK', 'KOW', 'TSY', 'AIR', 'AWE'],
  },
  DRL: {
    code: 'DRL',
    tc: '迪士尼綫',
    en: 'Disneyland Resort Line',
    color: '#F173AC',
    textColor: '#111827',
    upDest: { tc: '欣澳', en: 'Sunny Bay' },
    downDest: { tc: '迪士尼', en: 'Disneyland Resort' },
    stations: ['SUN', 'DIS'],
  },
};

export const LINE_ORDER = ['ISL', 'TWL', 'KTL', 'TKL', 'TCL', 'EAL', 'TML', 'SIL', 'AEL', 'DRL'];

/**
 * Walking-interchange pairs (connected via pedestrian subway)
 */
export const WALKING_LINKS = {
  CEN: 'HOK',
  HOK: 'CEN',
  TST: 'ETS',
  ETS: 'TST',
};

/**
 * All 98 MTR Heavy Rail Stations with WGS84 Coordinates
 */
export const STATIONS = {
  // Island Line (17)
  KET: { code: 'KET', tc: '堅尼地城', en: 'Kennedy Town', lat: 22.2812, lng: 114.1289 },
  HKU: { code: 'HKU', tc: '香港大學', en: 'HKU', lat: 22.2840, lng: 114.1356 },
  SYP: { code: 'SYP', tc: '西營盤', en: 'Sai Ying Pun', lat: 22.2858, lng: 114.1428 },
  SHW: { code: 'SHW', tc: '上環', en: 'Sheung Wan', lat: 22.2869, lng: 114.1518 },
  CEN: { code: 'CEN', tc: '中環', en: 'Central', lat: 22.2819, lng: 114.1582 },
  ADM: { code: 'ADM', tc: '金鐘', en: 'Admiralty', lat: 22.2790, lng: 114.1647 },
  WAC: { code: 'WAC', tc: '灣仔', en: 'Wan Chai', lat: 22.2775, lng: 114.1731 },
  CAB: { code: 'CAB', tc: '銅鑼灣', en: 'Causeway Bay', lat: 22.2802, lng: 114.1850 },
  TIH: { code: 'TIH', tc: '天后', en: 'Tin Hau', lat: 22.2827, lng: 114.1917 },
  FOH: { code: 'FOH', tc: '炮台山', en: 'Fortress Hill', lat: 22.2882, lng: 114.1939 },
  NOP: { code: 'NOP', tc: '北角', en: 'North Point', lat: 22.2913, lng: 114.2007 },
  QUB: { code: 'QUB', tc: '鰂魚涌', en: 'Quarry Bay', lat: 22.2880, lng: 114.2094 },
  TAK: { code: 'TAK', tc: '太古', en: 'Tai Koo', lat: 22.2846, lng: 114.2166 },
  SWH: { code: 'SWH', tc: '西灣河', en: 'Sai Wan Ho', lat: 22.2820, lng: 114.2221 },
  SKW: { code: 'SKW', tc: '筲箕灣', en: 'Shau Kei Wan', lat: 22.2791, lng: 114.2290 },
  HFC: { code: 'HFC', tc: '杏花邨', en: 'Heng Fa Chuen', lat: 22.2768, lng: 114.2397 },
  CHW: { code: 'CHW', tc: '柴灣', en: 'Chai Wan', lat: 22.2643, lng: 114.2371 },

  // Tsuen Wan Line (+14 unique: TST..TSW)
  TST: { code: 'TST', tc: '尖沙咀', en: 'Tsim Sha Tsui', lat: 22.2975, lng: 114.1722 },
  JOR: { code: 'JOR', tc: '佐敦', en: 'Jordan', lat: 22.3049, lng: 114.1717 },
  YMT: { code: 'YMT', tc: '油麻地', en: 'Yau Ma Tei', lat: 22.3130, lng: 114.1707 },
  MOK: { code: 'MOK', tc: '旺角', en: 'Mong Kok', lat: 22.3193, lng: 114.1694 },
  PRE: { code: 'PRE', tc: '太子', en: 'Prince Edward', lat: 22.3245, lng: 114.1683 },
  SSP: { code: 'SSP', tc: '深水埗', en: 'Sham Shui Po', lat: 22.3308, lng: 114.1622 },
  CSW: { code: 'CSW', tc: '長沙灣', en: 'Cheung Sha Wan', lat: 22.3354, lng: 114.1563 },
  LCK: { code: 'LCK', tc: '荔枝角', en: 'Lai Chi Kok', lat: 22.3373, lng: 114.1483 },
  MEF: { code: 'MEF', tc: '美孚', en: 'Mei Foo', lat: 22.3381, lng: 114.1376 },
  LAK: { code: 'LAK', tc: '荔景', en: 'Lai King', lat: 22.3484, lng: 114.1261 },
  KWF: { code: 'KWF', tc: '葵芳', en: 'Kwai Fong', lat: 22.3570, lng: 114.1279 },
  KWH: { code: 'KWH', tc: '葵興', en: 'Kwai Hing', lat: 22.3632, lng: 114.1312 },
  TWH: { code: 'TWH', tc: '大窩口', en: 'Tai Wo Hau', lat: 22.3707, lng: 114.1251 },
  TSW: { code: 'TSW', tc: '荃灣', en: 'Tsuen Wan', lat: 22.3736, lng: 114.1178 },

  // Kwun Tong Line (+14 unique: WHA, HOM, SKM..TIK)
  WHA: { code: 'WHA', tc: '黃埔', en: 'Whampoa', lat: 22.3051, lng: 114.1897 },
  HOM: { code: 'HOM', tc: '何文田', en: 'Ho Man Tin', lat: 22.3092, lng: 114.1827 },
  SKM: { code: 'SKM', tc: '石硤尾', en: 'Shek Kip Mei', lat: 22.3319, lng: 114.1686 },
  KOT: { code: 'KOT', tc: '九龍塘', en: 'Kowloon Tong', lat: 22.3369, lng: 114.1761 },
  LOF: { code: 'LOF', tc: '樂富', en: 'Lok Fu', lat: 22.3381, lng: 114.1872 },
  WTS: { code: 'WTS', tc: '黃大仙', en: 'Wong Tai Sin', lat: 22.3418, lng: 114.1939 },
  DIH: { code: 'DIH', tc: '鑽石山', en: 'Diamond Hill', lat: 22.3400, lng: 114.2017 },
  CHH: { code: 'CHH', tc: '彩虹', en: 'Choi Hung', lat: 22.3350, lng: 114.2089 },
  KOB: { code: 'KOB', tc: '九龍灣', en: 'Kowloon Bay', lat: 22.3235, lng: 114.2142 },
  NTK: { code: 'NTK', tc: '牛頭角', en: 'Ngau Tau Kok', lat: 22.3155, lng: 114.2190 },
  KWT: { code: 'KWT', tc: '觀塘', en: 'Kwun Tong', lat: 22.3122, lng: 114.2264 },
  LAT: { code: 'LAT', tc: '藍田', en: 'Lam Tin', lat: 22.3067, lng: 114.2330 },
  YAT: { code: 'YAT', tc: '油塘', en: 'Yau Tong', lat: 22.2977, lng: 114.2372 },
  TIK: { code: 'TIK', tc: '調景嶺', en: 'Tiu Keng Leng', lat: 22.3043, lng: 114.2525 },

  // Tseung Kwan O Line (+4 unique: TKO, LHP, HAH, POA)
  TKO: { code: 'TKO', tc: '將軍澳', en: 'Tseung Kwan O', lat: 22.3075, lng: 114.2600 },
  LHP: { code: 'LHP', tc: '康城', en: 'LOHAS Park', lat: 22.2958, lng: 114.2689 },
  HAH: { code: 'HAH', tc: '坑口', en: 'Hang Hau', lat: 22.3156, lng: 114.2644 },
  POA: { code: 'POA', tc: '寶琳', en: 'Po Lam', lat: 22.3225, lng: 114.2580 },

  // Tung Chung Line (+7 unique: HOK, KOW, OLY, NAC, TSY, SUN, TUC)
  HOK: { code: 'HOK', tc: '香港', en: 'Hong Kong', lat: 22.2850, lng: 114.1581 },
  KOW: { code: 'KOW', tc: '九龍', en: 'Kowloon', lat: 22.3049, lng: 114.1615 },
  OLY: { code: 'OLY', tc: '奧運', en: 'Olympic', lat: 22.3178, lng: 114.1602 },
  NAC: { code: 'NAC', tc: '南昌', en: 'Nam Cheong', lat: 22.3267, lng: 114.1534 },
  TSY: { code: 'TSY', tc: '青衣', en: 'Tsing Yi', lat: 22.3585, lng: 114.1069 },
  SUN: { code: 'SUN', tc: '欣澳', en: 'Sunny Bay', lat: 22.3318, lng: 114.0289 },
  TUC: { code: 'TUC', tc: '東涌', en: 'Tung Chung', lat: 22.2892, lng: 113.9417 },

  // Airport Express (+2 unique: AIR, AWE)
  AIR: { code: 'AIR', tc: '機場', en: 'Airport', lat: 22.3159, lng: 113.9365 },
  AWE: { code: 'AWE', tc: '博覽館', en: 'AsiaWorld-Expo', lat: 22.3216, lng: 113.9411 },

  // Disneyland Resort Line (+1 unique: DIS)
  DIS: { code: 'DIS', tc: '迪士尼', en: 'Disneyland Resort', lat: 22.3156, lng: 114.0450 },

  // South Island Line (+4 unique: OCP, WCH, LET, SOH)
  OCP: { code: 'OCP', tc: '海洋公園', en: 'Ocean Park', lat: 22.2486, lng: 114.1743 },
  WCH: { code: 'WCH', tc: '黃竹坑', en: 'Wong Chuk Hang', lat: 22.2481, lng: 114.1682 },
  LET: { code: 'LET', tc: '利東', en: 'Lei Tung', lat: 22.2422, lng: 114.1560 },
  SOH: { code: 'SOH', tc: '海怡半島', en: 'South Horizons', lat: 22.2425, lng: 114.1490 },

  // East Rail Line (+14 unique: EXC, HUH, MKK, TAW, SHT, FOT, RAC, UNI, TAP, TWO, FAN, SHS, LOW, LMC)
  EXC: { code: 'EXC', tc: '會展', en: 'Exhibition Centre', lat: 22.2816, lng: 114.1753 },
  HUH: { code: 'HUH', tc: '紅磡', en: 'Hung Hom', lat: 22.3030, lng: 114.1816 },
  MKK: { code: 'MKK', tc: '旺角東', en: 'Mong Kok East', lat: 22.3223, lng: 114.1728 },
  TAW: { code: 'TAW', tc: '大圍', en: 'Tai Wai', lat: 22.3731, lng: 114.1786 },
  SHT: { code: 'SHT', tc: '沙田', en: 'Sha Tin', lat: 22.3826, lng: 114.1879 },
  FOT: { code: 'FOT', tc: '火炭', en: 'Fo Tan', lat: 22.3953, lng: 114.1983 },
  RAC: { code: 'RAC', tc: '馬場', en: 'Racecourse', lat: 22.4001, lng: 114.2028 },
  UNI: { code: 'UNI', tc: '大學', en: 'University', lat: 22.4133, lng: 114.2102 },
  TAP: { code: 'TAP', tc: '大埔墟', en: 'Tai Po Market', lat: 22.4446, lng: 114.1705 },
  TWO: { code: 'TWO', tc: '太和', en: 'Tai Wo', lat: 22.4511, lng: 114.1611 },
  FAN: { code: 'FAN', tc: '粉嶺', en: 'Fanling', lat: 22.4920, lng: 114.1387 },
  SHS: { code: 'SHS', tc: '上水', en: 'Sheung Shui', lat: 22.5011, lng: 114.1279 },
  LOW: { code: 'LOW', tc: '羅湖', en: 'Lo Wu', lat: 22.5283, lng: 114.1133 },
  LMC: { code: 'LMC', tc: '落馬洲', en: 'Lok Ma Chau', lat: 22.5144, lng: 114.0658 },

  // Tuen Ma Line (+21 unique)
  WKS: { code: 'WKS', tc: '烏溪沙', en: 'Wu Kai Sha', lat: 22.4290, lng: 114.2437 },
  MOS: { code: 'MOS', tc: '馬鞍山', en: 'Ma On Shan', lat: 22.4247, lng: 114.2317 },
  HEO: { code: 'HEO', tc: '恆安', en: 'Heng On', lat: 22.4176, lng: 114.2259 },
  TSH: { code: 'TSH', tc: '大水坑', en: 'Tai Shui Hang', lat: 22.4088, lng: 114.2230 },
  SHM: { code: 'SHM', tc: '石門', en: 'Shek Mun', lat: 22.3879, lng: 114.2084 },
  CIO: { code: 'CIO', tc: '第一城', en: 'City One', lat: 22.3827, lng: 114.2036 },
  STW: { code: 'STW', tc: '沙田圍', en: 'Sha Tin Wai', lat: 22.3771, lng: 114.1949 },
  CKT: { code: 'CKT', tc: '車公廟', en: 'Che Kung Temple', lat: 22.3748, lng: 114.1862 },
  HIK: { code: 'HIK', tc: '顯徑', en: 'Hin Keng', lat: 22.3644, lng: 114.1707 },
  KAT: { code: 'KAT', tc: '啟德', en: 'Kai Tak', lat: 22.3303, lng: 114.1995 },
  SUW: { code: 'SUW', tc: '宋皇臺', en: 'Sung Wong Toi', lat: 22.3257, lng: 114.1912 },
  TKW: { code: 'TKW', tc: '土瓜灣', en: 'To Kwa Wan', lat: 22.3173, lng: 114.1875 },
  ETS: { code: 'ETS', tc: '尖東', en: 'East Tsim Sha Tsui', lat: 22.2956, lng: 114.1753 },
  AUS: { code: 'AUS', tc: '柯士甸', en: 'Austin', lat: 22.3048, lng: 114.1664 },
  TWW: { code: 'TWW', tc: '荃灣西', en: 'Tsuen Wan West', lat: 22.3686, lng: 114.1097 },
  KSR: { code: 'KSR', tc: '錦上路', en: 'Kam Sheung Road', lat: 22.4347, lng: 114.0633 },
  YUL: { code: 'YUL', tc: '元朗', en: 'Yuen Long', lat: 22.4461, lng: 114.0352 },
  LOP: { code: 'LOP', tc: '朗屏', en: 'Long Ping', lat: 22.4478, lng: 114.0252 },
  TIS: { code: 'TIS', tc: '天水圍', en: 'Tin Shui Wai', lat: 22.4481, lng: 114.0049 },
  SIH: { code: 'SIH', tc: '兆康', en: 'Siu Hong', lat: 22.4119, lng: 113.9788 },
  TUM: { code: 'TUM', tc: '屯門', en: 'Tuen Mun', lat: 22.3953, lng: 113.9731 },
};

// Build reverse index: stationCode -> array of lineCodes in LINE_ORDER
export const STATION_LINES = {};
for (const code of Object.keys(STATIONS)) {
  STATION_LINES[code] = [];
}
for (const lineCode of LINE_ORDER) {
  for (const staCode of LINES[lineCode].stations) {
    if (STATION_LINES[staCode] && !STATION_LINES[staCode].includes(lineCode)) {
      STATION_LINES[staCode].push(lineCode);
    }
  }
}

export const ALL_STATION_CODES = Object.keys(STATIONS);

export function getStationName(code, lang = 'tc') {
  const sta = STATIONS[code];
  if (!sta) return code || '—';
  return lang === 'en' ? sta.en : sta.tc;
}

export function getLineName(lineCode, lang = 'tc') {
  const line = LINES[lineCode];
  if (!line) return lineCode || '—';
  return lang === 'en' ? line.en : line.tc;
}
