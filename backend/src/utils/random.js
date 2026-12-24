const randomInt = (min, max) => {
  if (!Number.isFinite(min) || !Number.isFinite(max)) {
    return 0;
  }

  const normalizedMin = Math.ceil(Math.min(min, max));
  const normalizedMax = Math.floor(Math.max(min, max));
  return Math.floor(Math.random() * (normalizedMax - normalizedMin + 1)) + normalizedMin;
};

const randomFromList = (values = []) =>
  values[Math.floor(Math.random() * Math.max(values.length, 1))] || "";

const shuffleItems = (items = []) => {
  const result = [...items];

  for (let index = result.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    [result[index], result[randomIndex]] = [result[randomIndex], result[index]];
  }

  return result;
};

module.exports = {
  randomInt,
  randomFromList,
  shuffleItems,
};
