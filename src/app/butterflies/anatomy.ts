// Registration from the four supplied manifest.json files. Atlas rectangles
// are at 1:4. All other coordinates are relative to the 2048 px masters.
export type Part = {
  source: [number, number, number, number];
  reverse?: [number, number];
  destination: [number, number];
  pivot: [number, number];
};
export type Species = 'morpho' | 'monarch' | 'tiger' | 'emperor';
export type Anatomy = {
  span: number;
  anchor: [number, number];
  legs: Part;
  body: Part;
  antennae: [Part, Part];
  forewings: [Part, Part];
  hindwings: [Part, Part];
};

export const anatomy: Record<Species, Anatomy> = {
  morpho: {
    span: 1933,
    anchor: [1024.7, 921.8],
    legs: { source: [931, 201, 90, 103], destination: [844, 808], pivot: [1024.7, 900.8] },
    body: { source: [886, 201, 39, 165], destination: [948, 740], pivot: [1024.7, 921.8] },
    antennae: [
      { source: [886, 376, 65, 94], destination: [772, 400], pivot: [1009.3, 756.25] },
      { source: [955, 376, 64, 94], destination: [1020, 400], pivot: [1042.2, 756.25] },
    ],
    forewings: [
      { source: [3, 2, 245, 191], destination: [44, 276], pivot: [984.8, 885.4], reverse: [515, 2] },
      { source: [259, 2, 245, 192], destination: [1024, 276], pivot: [1063.2, 885.4], reverse: [771, 2] },
    ],
    hindwings: [
      { source: [3, 201, 215, 224], destination: [164, 872], pivot: [984.8, 959.6], reverse: [443, 201] },
      { source: [223, 201, 214, 224], destination: [1024, 872], pivot: [1064.6, 959.6], reverse: [663, 201] },
    ],
  },
  monarch: {
    span: 1938,
    anchor: [1021.9, 965.2],
    legs: { source: [306, 403, 91, 94], destination: [840, 856], pivot: [1022.6, 942.8] },
    body: { source: [965, 82, 46, 179], destination: [932, 732], pivot: [1021.9, 965.2] },
    antennae: [
      { source: [20, 397, 70, 73], destination: [740, 488], pivot: [1000.2, 760.8] },
      { source: [132, 397, 70, 74], destination: [1028, 484], pivot: [1048.5, 760.8] },
    ],
    forewings: [
      { source: [0, 0, 245, 173], destination: [40, 428], pivot: [975, 934.4], reverse: [0, 198] },
      { source: [250, 0, 245, 174], destination: [1028, 424], pivot: [1070.9, 935.24], reverse: [250, 200] },
    ],
    hindwings: [
      { source: [500, 1, 189, 181], destination: [264, 904], pivot: [973.6, 1014.2], reverse: [500, 256] },
      { source: [730, 1, 187, 179], destination: [1028, 904], pivot: [1072.02, 1015.32], reverse: [730, 256] },
    ],
  },
  tiger: {
    span: 1952,
    anchor: [1024.98, 828],
    legs: { source: [306, 403, 108, 79], destination: [808, 728], pivot: [1023.72, 816.8] },
    body: { source: [965, 82, 43, 156], destination: [940, 612], pivot: [1024.98, 828] },
    antennae: [
      { source: [20, 397, 69, 83], destination: [744, 344], pivot: [1002.02, 654.12] },
      { source: [132, 397, 66, 83], destination: [1028, 344], pivot: [1044.72, 654.12] },
    ],
    forewings: [
      { source: [0, 0, 246, 180], destination: [36, 260], pivot: [979.2, 795.8], reverse: [0, 198] },
      { source: [250, 0, 246, 180], destination: [1028, 260], pivot: [1067.4, 795.8], reverse: [250, 200] },
    ],
    hindwings: [
      { source: [500, 1, 182, 251], destination: [292, 760], pivot: [977.8, 867.2], reverse: [500, 256] },
      { source: [730, 1, 182, 251], destination: [1028, 760], pivot: [1070.2, 867.2], reverse: [730, 256] },
    ],
  },
  emperor: {
    span: 1935,
    anchor: [1021.9, 975],
    legs: { source: [306, 403, 92, 105], destination: [840, 848], pivot: [1024, 965.2] },
    body: { source: [965, 82, 54, 193], destination: [916, 704], pivot: [1021.9, 975] },
    antennae: [
      { source: [20, 397, 88, 114], destination: [664, 312], pivot: [993.06, 747.92] },
      { source: [132, 397, 89, 113], destination: [1028, 316], pivot: [1047.1, 747.78] },
    ],
    forewings: [
      { source: [0, 0, 244, 197], destination: [44, 276], pivot: [962.4, 930.62], reverse: [0, 198] },
      { source: [250, 0, 245, 198], destination: [1028, 276], pivot: [1081.4, 931.18], reverse: [250, 200] },
    ],
    hindwings: [
      { source: [500, 1, 224, 217], destination: [124, 892], pivot: [963.8, 1014.9], reverse: [500, 256] },
      { source: [730, 1, 222, 217], destination: [1028, 892], pivot: [1081.4, 1017], reverse: [730, 256] },
    ],
  },
};
