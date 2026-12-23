import { getCatalog, getGenerations, getPokemon, getTypes, getTypePokemon, officialArtwork, pokemonArtwork, typeColor, localizedType } from './api.js';
import { getFavorites, isFavorite, toggleFavorite } from './favoritos.js';
import { getPokemonForComparison, renderPokemonDetails } from './detalhes.js';

const PAGE_SIZE = 24;
const GENERATION_LABELS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'];
const STAT_LABELS = {
  hp: 'HP', attack: 'Ataque', defense: 'Defesa', 'special-attack': 'Atq. esp.',
  'special-defense': 'Def. esp.', speed: 'Velocidade'
};

const elements = {
  grid: document.querySelector('#pokemon-grid'),
  search: document.querySelector('#search-input'),
  type: document.querySelector('#type-filter'),
  generation: document.querySelector('#generation-filter'),
  sort: document.querySelector('#sort-filter'),
  count: document.querySelector('#result-count'),
  title: document.querySelector('#results-title'),
  favoriteToggle: document.querySelector('#favorites-toggle'),
  favoriteCount: document.querySelector('#favorite-count'),
  loadMore: document.querySelector('#load-more'),
  loadStatus: document.querySelector('#load-status'),
  empty: document.querySelector('#empty-state'),
  error: document.querySelector('#error-message'),
  detailDialog: document.querySelector('#detail-dialog'),
  detailContent: document.querySelector('#detail-content'),
  compareDock: document.querySelector('#compare-dock'),
  compareLabel: document.querySelector('#compare-label'),
  compareButton: document.querySelector('#compare-button'),
  compareDialog: document.querySelector('#compare-dialog'),
  compareContent: document.querySelector('#compare-content'),
  toast: document.querySelector('#toast')
};

const state = {
  catalog: [],
  generations: [],
  types: [],
  typeSets: new Map(),
  pokemonCache: new Map(),
  visibleCount: PAGE_SIZE,
  favoritesOnly: false,
  comparing: [],
  renderVersion: 0
};

let toastTimer;

function showToast(message) {
  elements.toast.textContent = message;
  elements.toast.classList.add('visible');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => elements.toast.classList.remove('visible'), 2400);
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[char]));
}

function renderSelectOptions() {
  elements.type.querySelectorAll('option:not(:first-child)').forEach(option => option.remove());
  elements.generation.querySelectorAll('option:not(:first-child)').forEach(option => option.remove());
  elements.type.insertAdjacentHTML('beforeend', state.types.map(type =>
    `<option value="${escapeHtml(type.name)}">${escapeHtml(localizedType(type.name))}</option>`
  ).join(''));
  elements.generation.insertAdjacentHTML('beforeend', state.generations.map(generation => {
    const roman = GENERATION_LABELS[generation.id - 1] || generation.id;
    return `<option value="${generation.id}">Geração ${roman}</option>`;
  }).join(''));
}

function showApiError(message) {
  elements.error.querySelector('span').textContent = message;
  elements.error.hidden = false;
}

function getFilteredCatalog() {
  const rawQuery = elements.search.value.trim().toLocaleLowerCase('pt-BR');
  const query = rawQuery.replace(/^#/, '');
  const typeName = elements.type.value;
  const generationId = Number(elements.generation.value);
  const favorites = new Set(getFavorites());
  const generation = generationId ? state.generations.find(item => item.id === generationId) : null;
  const typeSet = typeName ? state.typeSets.get(typeName) : null;
  let items = state.catalog.filter(item => {
    if (query) {
      const matches = /^\d+$/.test(query) ? item.id === Number(query) : item.name.includes(query);
      if (!matches) return false;
    }
    if (state.favoritesOnly && !favorites.has(item.id)) return false;
    if (typeName && (!typeSet || !typeSet.has(item.name))) return false;
    if (generation && !generation.species.has(item.name)) return false;
    return true;
  });
  const sort = elements.sort.value;
  if (sort === 'number-desc') items = items.slice().sort((a, b) => b.id - a.id);
  else if (sort === 'name-asc') items = items.slice().sort((a, b) => a.name.localeCompare(b.name));
  else if (sort === 'name-desc') items = items.slice().sort((a, b) => b.name.localeCompare(a.name));
  return items;
}

function makeCard(detail, fallback) {
  if (!detail) {
    const card = document.createElement('article');
    card.className = 'pokemon-card';
    card.innerHTML = `<span class="pokemon-number">Nº ${String(fallback.id).padStart(4, '0')}</span><h3 class="card-name">${escapeHtml(fallback.name)}</h3><span class="flavor-text">Detalhes temporariamente indisponíveis.</span><button class="text-button" type="button" data-retry="${fallback.id}">Tentar novamente</button>`;
    card.querySelector('[data-retry]').addEventListener('click', event => {
      event.stopPropagation();
      state.pokemonCache.delete(fallback.id);
      renderCatalog();
    });
    return card;
  }
  const primaryType = detail.types[0]?.type.name || 'normal';
  const card = document.createElement('article');
  card.className = 'pokemon-card';
  card.tabIndex = 0;
  card.setAttribute('role', 'button');
  card.setAttribute('aria-label', `Ver detalhes de ${detail.name}`);
  card.style.setProperty('--type-color', typeColor(primaryType));
  const favorite = isFavorite(detail.id);
  const compared = state.comparing.includes(detail.id);
  const image = pokemonArtwork(detail) || officialArtwork(detail.id);
  card.innerHTML = `
    <div class="card-top">
      <span class="pokemon-number">Nº ${String(detail.id).padStart(4, '0')}</span>
      <div class="card-actions">
        <button class="card-icon-button ${favorite ? 'is-favorite' : ''}" type="button" data-action="favorite" aria-label="${favorite ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}" aria-pressed="${favorite}">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9L12 3Z"></path></svg>
        </button>
        <button class="card-icon-button ${compared ? 'is-selected' : ''}" type="button" data-action="compare" aria-label="${compared ? 'Remover da comparação' : 'Adicionar à comparação'}" aria-pressed="${compared}">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7h13l-3-3m3 3-3 3M17 17H4l3 3m-3-3 3-3"></path></svg>
        </button>
      </div>
    </div>
    <div class="card-image-wrap"><img class="card-image" src="${image}" alt="${escapeHtml(detail.name)}" loading="lazy"><span class="card-image-fallback" hidden>Imagem indisponível</span></div>
    <h3 class="card-name">${escapeHtml(detail.name)}</h3>
    <div class="type-list">${detail.types.map(item => `<span class="type-badge" style="background:${typeColor(item.type.name)}">${escapeHtml(localizedType(item.type.name))}</span>`).join('')}</div>`;
  const img = card.querySelector('.card-image');
  img.addEventListener('error', () => {
    img.hidden = true;
    card.querySelector('.card-image-fallback').hidden = false;
  }, { once: true });
  card.addEventListener('click', () => openDetails(detail.id));
  card.addEventListener('keydown', event => {
    if (event.target !== card) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      openDetails(detail.id);
    }
  });
  card.querySelector('[data-action="favorite"]').addEventListener('click', event => {
    event.stopPropagation();
    toggleFavorite(detail.id);
    updateFavoriteCount();
    renderCatalog();
  });
  card.querySelector('[data-action="compare"]').addEventListener('click', event => {
    event.stopPropagation();
    toggleCompare(detail.id);
    renderCatalog();
  });
  return card;
}

async function loadPokemon(item) {
  if (state.pokemonCache.has(item.id)) return state.pokemonCache.get(item.id);
  const promise = getPokemon(item.id).catch(error => {
    state.pokemonCache.delete(item.id);
    throw error;
  });
  state.pokemonCache.set(item.id, promise);
  return promise;
}

async function renderCatalog(append = false) {
  const renderVersion = ++state.renderVersion;
  const filtered = getFilteredCatalog();
  const start = append ? Math.max(0, state.visibleCount - PAGE_SIZE) : 0;
  const end = Math.min(state.visibleCount, filtered.length);
  const items = filtered.slice(start, end);
  elements.grid.setAttribute('aria-busy', 'true');
  elements.error.hidden = true;
  elements.empty.hidden = true;
  elements.loadMore.hidden = true;
  elements.loadStatus.hidden = items.length === 0;
  elements.count.textContent = `${filtered.length.toLocaleString('pt-BR')} ${filtered.length === 1 ? 'Pokémon encontrado' : 'Pokémon encontrados'}`;
  if (!append) elements.grid.replaceChildren();

  if (filtered.length === 0) {
    if (renderVersion !== state.renderVersion) return;
    elements.grid.setAttribute('aria-busy', 'false');
    elements.empty.hidden = false;
    elements.loadStatus.hidden = true;
    return;
  }
  if (!items.length) {
    if (renderVersion !== state.renderVersion) return;
    elements.grid.setAttribute('aria-busy', 'false');
    elements.loadStatus.hidden = true;
    elements.loadMore.hidden = true;
    return;
  }

  const results = await Promise.allSettled(items.map(item => loadPokemon(item)));
  if (renderVersion !== state.renderVersion) return;
  let failures = 0;
  results.forEach((result, index) => {
    if (result.status === 'fulfilled') elements.grid.append(makeCard(result.value, items[index]));
    else {
      failures += 1;
      console.error(`Falha ao carregar o Pokémon ${items[index].name}:`, result.reason);
      elements.grid.append(makeCard(null, items[index]));
    }
  });
  elements.grid.setAttribute('aria-busy', 'false');
  elements.loadStatus.hidden = true;
  elements.loadMore.hidden = state.visibleCount >= filtered.length;
  if (failures === items.length && failures > 0) {
    const reason = results.find(result => result.status === 'rejected')?.reason;
    showApiError(`A PokéAPI não carregou este grupo de Pokémon. ${reason instanceof Error ? reason.message : ''}`);
  }
  else if (failures > 0) showToast(`${failures} Pokémon não puderam ser carregados. Você pode tentar novamente.`);
}

function resetAndRender() {
  state.visibleCount = PAGE_SIZE;
  renderCatalog();
}

function updateFavoriteCount() {
  elements.favoriteCount.textContent = String(getFavorites().length);
}

function updateFavoritesView() {
  elements.favoriteToggle.setAttribute('aria-pressed', String(state.favoritesOnly));
  elements.title.textContent = state.favoritesOnly ? 'Seus Pokémon favoritos' : 'Todos os Pokémon';
  resetAndRender();
}

function toggleCompare(id) {
  if (state.comparing.includes(id)) {
    state.comparing = state.comparing.filter(item => item !== id);
    showToast('Pokémon removido da comparação.');
  } else if (state.comparing.length >= 2) {
    showToast('A comparação permite apenas dois Pokémon.');
    return;
  } else {
    state.comparing.push(id);
    showToast('Pokémon adicionado à comparação.');
  }
  updateCompareDock();
}

function updateCompareDock() {
  const count = state.comparing.length;
  elements.compareDock.hidden = count === 0;
  elements.compareLabel.textContent = count === 0 ? 'Selecione dois Pokémon' : `${count} de 2 selecionados`;
  elements.compareButton.disabled = count !== 2;
}

async function openComparison() {
  if (state.comparing.length !== 2) return;
  elements.compareContent.innerHTML = '<div class="detail-loading"><span class="spinner"></span> Preparando comparação...</div>';
  if (!elements.compareDialog.open) elements.compareDialog.showModal();
  try {
    const [left, right] = await Promise.all(state.comparing.map(getPokemonForComparison));
    const stats = left.stats.map((stat, index) => {
      const other = right.stats[index];
      const leftWidth = Math.min(100, Math.round(stat.value / 255 * 100));
      const rightWidth = Math.min(100, Math.round(other.value / 255 * 100));
      return `<div class="compare-stat">
        <span>${stat.value}</span><div class="stat-track"><div class="stat-fill" style="width:${leftWidth}%;--type-color:${typeColor(left.types[0])}"></div></div>
        <span class="compare-stat-label">${STAT_LABELS[stat.name] || escapeHtml(stat.name)}</span>
        <div class="stat-track"><div class="stat-fill" style="width:${rightWidth}%;--type-color:${typeColor(right.types[0])}"></div></div><span>${other.value}</span>
      </div>`;
    }).join('');
    elements.compareContent.innerHTML = `
      <div class="compare-shell">
        <div class="compare-title-row"><h2>Comparação</h2><button class="detail-close" type="button" data-compare-close aria-label="Fechar comparação">×</button></div>
        <div class="compare-pokemon-grid">${[left, right].map(item => `
          <div class="compare-pokemon"><img src="${item.image}" alt="${escapeHtml(item.name)}"><div><strong>${escapeHtml(item.name)} <span class="pokemon-number">#${String(item.id).padStart(4, '0')}</span></strong>
          <div class="type-list">${item.types.map(type => `<span class="type-badge" style="background:${typeColor(type)}">${escapeHtml(localizedType(type))}</span>`).join('')}</div></div></div>`).join('')}
        </div><div class="compare-stats">${stats}</div>
      </div>`;
    elements.compareContent.querySelector('[data-compare-close]').addEventListener('click', () => elements.compareDialog.close());
  } catch (error) {
    console.error('Falha ao comparar Pokémon:', error);
    elements.compareContent.innerHTML = '<div class="detail-load-error"><p>Não foi possível carregar os dados para comparação.</p><button class="primary-button" type="button" data-compare-retry>Tentar novamente</button><button class="detail-close" type="button" data-compare-close aria-label="Fechar comparação">×</button></div>';
    elements.compareContent.querySelector('[data-compare-retry]').addEventListener('click', openComparison);
    elements.compareContent.querySelector('[data-compare-close]').addEventListener('click', () => elements.compareDialog.close());
  }
}

function navigateDetails(id, direction, checkOnly = false) {
  if (direction === 0) {
    if (!checkOnly) openDetails(id);
    return id;
  }
  const filtered = getFilteredCatalog();
  const index = filtered.findIndex(item => item.id === id);
  const target = filtered[index + direction];
  if (!target) return null;
  if (!checkOnly) openDetails(target.id);
  return target.id;
}

function openDetails(id) {
  if (!elements.detailDialog.open) elements.detailDialog.showModal();
  renderPokemonDetails(id, createDetailContext());
}

function createDetailContext() {
  return {
    root: elements.detailContent,
    favorite: isFavorite,
    compare: id => {
      toggleCompare(id);
      renderCatalog();
    },
    onNavigate: navigateDetails,
    onFavorite: pokemonId => {
      toggleFavorite(pokemonId);
      updateFavoriteCount();
      renderCatalog();
      renderPokemonDetails(pokemonId, createDetailContext());
    },
    isCompared: comparedId => state.comparing.includes(comparedId)
  };
}

function clearFilters() {
  elements.search.value = '';
  elements.type.value = '';
  elements.generation.value = '';
  elements.sort.value = 'number-asc';
  state.favoritesOnly = false;
  updateFavoritesView();
}

async function setTypeFilter(typeName) {
  if (typeName && !state.typeSets.has(typeName)) {
    elements.type.disabled = true;
    try {
      state.typeSets.set(typeName, await getTypePokemon(typeName));
    } catch (error) {
      console.error(`Falha ao carregar o tipo ${typeName}:`, error);
      elements.type.value = '';
      showToast('Não foi possível carregar esse filtro de tipo. Tente novamente.');
    } finally {
      elements.type.disabled = false;
    }
  }
  resetAndRender();
}

async function initialize() {
  const savedTheme = localStorage.getItem('pokedex-theme');
  if (savedTheme === 'dark') document.documentElement.dataset.theme = 'dark';
  document.querySelector('#theme-toggle').setAttribute('aria-label', savedTheme === 'dark' ? 'Ativar tema claro' : 'Ativar tema escuro');
  updateFavoriteCount();
  updateCompareDock();
  elements.error.hidden = true;
  elements.loadStatus.hidden = false;
  const filtersPromise = Promise.allSettled([getTypes(), getGenerations()]);
  try {
    state.catalog = await getCatalog();
    resetAndRender();
  } catch (error) {
    console.error('Falha ao inicializar a Pokédex:', error);
    elements.loadStatus.hidden = true;
    showApiError(`Não foi possível carregar o catálogo. ${error instanceof Error ? error.message : String(error)} Confira sua conexão e tente novamente.`);
    elements.count.textContent = 'Não foi possível carregar o catálogo';
    elements.grid.setAttribute('aria-busy', 'false');
    return;
  }

  const [typesResult, generationsResult] = await filtersPromise;
  const filterErrors = [];
  if (typesResult.status === 'fulfilled') state.types = typesResult.value;
  else {
    filterErrors.push('tipos');
    console.error('Falha ao carregar os tipos:', typesResult.reason);
  }
  if (generationsResult.status === 'fulfilled') state.generations = generationsResult.value;
  else {
    filterErrors.push('gerações');
    console.error('Falha ao carregar as gerações:', generationsResult.reason);
  }
  renderSelectOptions();
  if (filterErrors.length) showToast(`Catálogo carregado; filtros de ${filterErrors.join(' e ')} indisponíveis. Verifique a conexão e tente novamente.`);
}

elements.search.addEventListener('input', () => {
  state.favoritesOnly = false;
  elements.favoriteToggle.setAttribute('aria-pressed', 'false');
  elements.title.textContent = 'Todos os Pokémon';
  resetAndRender();
});
elements.type.addEventListener('change', () => setTypeFilter(elements.type.value));
elements.generation.addEventListener('change', resetAndRender);
elements.sort.addEventListener('change', resetAndRender);
document.querySelector('#clear-filters').addEventListener('click', clearFilters);
document.querySelector('#empty-clear').addEventListener('click', clearFilters);
document.querySelector('#retry-button').addEventListener('click', initialize);
elements.loadMore.addEventListener('click', () => {
  state.visibleCount += PAGE_SIZE;
  renderCatalog(true);
});
elements.favoriteToggle.addEventListener('click', () => {
  state.favoritesOnly = !state.favoritesOnly;
  updateFavoritesView();
});
document.querySelector('#theme-toggle').addEventListener('click', event => {
  const isDark = document.documentElement.dataset.theme !== 'dark';
  if (isDark) document.documentElement.dataset.theme = 'dark';
  else delete document.documentElement.dataset.theme;
  localStorage.setItem('pokedex-theme', isDark ? 'dark' : 'light');
  event.currentTarget.setAttribute('aria-label', isDark ? 'Ativar tema claro' : 'Ativar tema escuro');
});
document.querySelector('#clear-compare').addEventListener('click', () => {
  state.comparing = [];
  updateCompareDock();
  renderCatalog();
});
elements.compareButton.addEventListener('click', openComparison);
window.addEventListener('favoriteschange', updateFavoriteCount);
window.addEventListener('scroll', () => {
  document.querySelector('#back-to-top').classList.toggle('visible', window.scrollY > 420);
}, { passive: true });
document.querySelector('#back-to-top').addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
document.addEventListener('keydown', event => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    elements.search.focus();
  }
});

initialize();
