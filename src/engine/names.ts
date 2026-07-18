import type { Rng } from "./rng";

/**
 * All names in the game world are fictional and generated here.
 * Player names combine common given names with syllable-built surnames,
 * flavored by broad (fictional) regions — never real players or clubs.
 */

export type Region = "north" | "south" | "east" | "west";

export const REGIONS: readonly Region[] = ["north", "south", "east", "west"];

const FIRST_NAMES: Record<Region, readonly string[]> = {
  north: [
    "Lars", "Sven", "Erik", "Henrik", "Jonas", "Nils", "Bjorn", "Anders",
    "Finn", "Magnus", "Olaf", "Torben", "Kai", "Jens", "Mikkel", "Rasmus",
  ],
  south: [
    "Marco", "Luca", "Diego", "Rafael", "Sergio", "Pablo", "Matteo", "Andrés",
    "Bruno", "Tiago", "Emilio", "Dario", "Nino", "Alvaro", "Enzo", "Fabio",
  ],
  east: [
    "Milan", "Tomas", "Janek", "Petr", "Andrej", "Viktor", "Bogdan", "Marek",
    "Zoltan", "Radek", "Stefan", "Dragan", "Ivo", "Karol", "Miro", "Vlado",
  ],
  west: [
    "Tom", "Ben", "Jack", "Liam", "Owen", "Harry", "Sam", "Callum",
    "Pierre", "Julien", "Thierry", "Antoine", "Hugo", "Louis", "Theo", "Remi",
  ],
};

const SURNAME_PARTS: Record<Region, { starts: readonly string[]; ends: readonly string[] }> = {
  north: {
    starts: ["Berg", "Lind", "Holm", "Ny", "Ström", "Dahl", "Eng", "Fors", "Sand", "Wik"],
    ends: ["strom", "berg", "sen", "qvist", "lund", "gaard", "mark", "dal"],
  },
  south: {
    starts: ["Ferra", "Monta", "Cala", "Bella", "Ros", "Del", "Santi", "Vara", "Mora", "Lo"],
    ends: ["ri", "no", "res", "lini", "tore", "vez", "so", "randa"],
  },
  east: {
    starts: ["Nova", "Kova", "Zele", "Hor", "Mora", "Dub", "Vla", "Sta", "Bre", "Kra"],
    ends: ["cek", "vic", "szki", "nov", "sky", "chal", "ric", "zar"],
  },
  west: {
    starts: ["Ash", "Whit", "Har", "Black", "Mill", "Ford", "Clay", "Went", "Bro", "Stan"],
    ends: ["field", "worth", "ton", "wood", "brook", "combe", "well", "more"],
  },
};

const CITY_PARTS = {
  starts: [
    "Alder", "Bram", "Cold", "Dun", "Eber", "Fal", "Grim", "Haver", "Iron",
    "Kes", "Lang", "Mor", "North", "Oster", "Quell", "Ravens", "Stein",
    "Thorn", "Ulm", "Vester", "Wolf", "Zell",
  ],
  ends: [
    "bach", "berg", "bridge", "burgh", "by", "dale", "feld", "ford", "hafen",
    "haven", "heim", "holt", "mouth", "port", "stadt", "stead", "ton", "wick",
  ],
};

const CLUB_PREFIXES = [
  "FC", "SC", "SV", "AC", "United", "City", "Athletic", "Sporting", "Real",
  "Dynamo", "Union", "Rovers", "Wanderers", "Olympic", "Victoria", "Fortuna",
];

const COUNTRY_NAMES = [
  "Nordmark", "Vestland", "Ostaria", "Sudonia", "Meridia", "Caldora",
  "Brevania", "Altenland", "Koronia", "Silvania", "Vandria", "Estmere",
];

export function playerName(rng: Rng, region: Region): { first: string; last: string } {
  const parts = SURNAME_PARTS[region];
  return {
    first: rng.pick(FIRST_NAMES[region]),
    last: rng.pick(parts.starts) + rng.pick(parts.ends),
  };
}

export function cityName(rng: Rng): string {
  return rng.pick(CITY_PARTS.starts) + rng.pick(CITY_PARTS.ends);
}

/** e.g. "FC Ravensburgh" or "Thornfeld United". */
export function clubName(rng: Rng, city: string): string {
  const prefix = rng.pick(CLUB_PREFIXES);
  // Short tags go in front ("FC Thornfeld"), word-like ones behind ("Thornfeld Rovers").
  return prefix.length <= 3 ? `${prefix} ${city}` : `${city} ${prefix}`;
}

export function countryName(rng: Rng): string {
  return rng.pick(COUNTRY_NAMES);
}
