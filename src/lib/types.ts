export interface Brew {
  date: string | null;
  method: string | null;
  doseG: number | null;
  yieldG: number | null;
  timeS: number | null;
  tempC: number | null;
  grind: string | null;
  notes: string | null;
}

export interface CoffeeData {
  name: string | null;
  description: string | null;
  roastery: string | null;
  origin: string | null;
  region: string | null;
  variety: string | null;
  process: string | null;
  roast: 'light' | 'medium' | 'dark' | null;
  brewMethod: 'filter' | 'espresso' | 'omni' | null;
  packageNotes: string[];
  myNotes: string | null;
  rating: number | null;
  decaf: boolean;
  firstTasted: string | null;
  price: number | null;
  weightG: number | null;
  link: string | null;
  brews: Brew[];
}

export interface Coffee extends CoffeeData {
  slug: string;
}

export const coffeeKeys: (keyof CoffeeData)[] = [
  'name', 'description', 'roastery', 'origin', 'region', 'variety', 'process', 'roast',
  'brewMethod', 'packageNotes', 'myNotes', 'rating', 'decaf', 'firstTasted',
  'price', 'weightG', 'link', 'brews'
];

export function emptyCoffee(): CoffeeData {
  return {
    name: null, description: null, roastery: null, origin: null, region: null, variety: null,
    process: null, roast: null, brewMethod: null, packageNotes: [], myNotes: null,
    rating: null, decaf: false, firstTasted: null, price: null, weightG: null,
    link: null, brews: []
  };
}
