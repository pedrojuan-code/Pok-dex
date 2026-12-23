const STORAGE_KEY = 'pokedex-favorites';

function readFavorites() {
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    return new Set(Array.isArray(value) ? value.filter(Number.isInteger) : []);
  } catch {
    return new Set();
  }
}

let favorites = readFavorites();

function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify([...favorites]));
  window.dispatchEvent(new CustomEvent('favoriteschange', { detail: getFavorites() }));
}

export function getFavorites() {
  return [...favorites].sort((a, b) => a - b);
}

export function isFavorite(id) {
  return favorites.has(Number(id));
}

export function toggleFavorite(id) {
  const numericId = Number(id);
  if (favorites.has(numericId)) favorites.delete(numericId);
  else favorites.add(numericId);
  save();
  return favorites.has(numericId);
}
