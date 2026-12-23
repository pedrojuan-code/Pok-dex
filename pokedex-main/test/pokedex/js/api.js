const API_BASE = 'https://pokeapi.co/api/v2';
const cache = new Map();

export async function fetchJson(url) {
  if (cache.has(url)) return cache.get(url);
  const pending = fetch(url).catch(error => {
    throw new Error(`Falha de rede ao acessar ${url}: ${error.message}`);
  }).then(async response => {
    if (!response.ok) throw new Error(`PokéAPI respondeu com HTTP ${response.status} em ${url}`);
    return response.json();
  });
  cache.set(url, pending);
  try {
    return await pending;
  } catch (error) {
    cache.delete(url);
    throw error;
  }
}

export function getPokemon(idOrName) {
  return fetchJson(`${API_BASE}/pokemon/${encodeURIComponent(String(idOrName).toLowerCase())}`);
}

export function getSpecies(idOrName) {
  return fetchJson(`${API_BASE}/pokemon-species/${encodeURIComponent(String(idOrName).toLowerCase())}`);
}

export function getEvolutionChain(url) {
  return fetchJson(url);
}

export async function getCatalog() {
  const data = await fetchJson(`${API_BASE}/pokemon-species?limit=2000`);
  return data.results.map(item => {
    const id = Number(item.url.match(/\/pokemon-species\/(\d+)\/?$/)?.[1]);
    return { id, name: item.name };
  }).filter(item => Number.isFinite(item.id)).sort((a, b) => a.id - b.id);
}

export async function getTypes() {
  const data = await fetchJson(`${API_BASE}/type`);
  const excluded = new Set(['unknown', 'shadow']);
  return data.results.filter(type => !excluded.has(type.name));
}

export async function getTypePokemon(typeName) {
  const data = await fetchJson(`${API_BASE}/type/${encodeURIComponent(typeName)}`);
  return new Set(data.pokemon.map(entry => entry.pokemon.name));
}

export async function getGenerations() {
  const data = await fetchJson(`${API_BASE}/generation?limit=20`);
  return Promise.all(data.results.map(async (generation, index) => {
    const details = await fetchJson(generation.url);
    return { id: index + 1, name: generation.name, species: new Set(details.pokemon_species.map(species => species.name)) };
  }));
}

export function officialArtwork(id) {
  return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${id}.png`;
}

export function pokemonArtwork(detail) {
  return detail.sprites.other?.['official-artwork']?.front_default || officialArtwork(detail.id);
}

export function typeColor(typeName) {
  const colors = {
    normal: '#a8a77a', fire: '#ee8130', water: '#6390f0', electric: '#f7d02c',
    grass: '#7ac74c', ice: '#96d9d6', fighting: '#c22e28', poison: '#a33ea1',
    ground: '#e2bf65', flying: '#a98ff3', psychic: '#f95587', bug: '#a6b91a',
    rock: '#b6a136', ghost: '#735797', dragon: '#6f35fc', dark: '#705746',
    steel: '#b7b7ce', fairy: '#d685ad', stellar: '#6f78b9'
  };
  return colors[typeName] || '#91a6b6';
}

export const TYPE_LABELS = {
  normal: 'Normal', fire: 'Fogo', water: 'Água', electric: 'Elétrico',
  grass: 'Planta', ice: 'Gelo', fighting: 'Lutador', poison: 'Veneno',
  ground: 'Terra', flying: 'Voador', psychic: 'Psíquico', bug: 'Inseto',
  rock: 'Pedra', ghost: 'Fantasma', dragon: 'Dragão', dark: 'Sombrio',
  steel: 'Aço', fairy: 'Fada', stellar: 'Estelar'
};

export function localizedType(typeName) {
  return TYPE_LABELS[typeName] || typeName;
}

export function getLocalizedText(entries, language = 'pt') {
  const entry = entries.find(item => item.language.name === language)
    || entries.find(item => item.language.name === 'en')
    || entries[0];
  return entry?.flavor_text?.replace(/[\n\f]/g, ' ').replace(/\s+/g, ' ').trim() || 'Descrição não disponível.';
}
