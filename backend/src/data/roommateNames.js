const { randomFromList } = require("../utils/random");

const buildRandomRoommateName = (index = 0) => {
  const first = randomFromList(ROOMMATE_NAME_PREFIXES);
  const last = randomFromList(ROOMMATE_NAME_SUFFIXES);
  return `${first} ${last} ${index + 1}`;
};

const ROOMMATE_NAME_PREFIXES = [
  "Ari",
  "Nira",
  "Sami",
  "Ray",
  "Lena",
  "Tariq",
  "Mila",
  "Zain",
  "Ira",
  "Nabil",
  "Rafi",
  "Noor",
];

const ROOMMATE_NAME_SUFFIXES = [
  "Rahman",
  "Khan",
  "Ahmed",
  "Chowdhury",
  "Islam",
  "Roy",
  "Hasan",
  "Karim",
  "Iqbal",
  "Akter",
  "Jamil",
  "Sarker",
];

module.exports = {
  ROOMMATE_NAME_PREFIXES,
  ROOMMATE_NAME_SUFFIXES,
  buildRandomRoommateName,
};
