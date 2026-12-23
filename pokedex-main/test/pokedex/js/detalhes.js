import { getEvolutionChain, getPokemon, getSpecies, pokemonArtwork, typeColor, localizedType, getLocalizedText } from './api.js';

const STAT_LABELS = {
  hp: 'HP', attack: 'Ataque', defense: 'Defesa', 'special-attack': 'Atq. especial',
  'special-defense': 'Def. especial', speed: 'Velocidade'
};

const escapeHtml = value => String(value).replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[char]));

function evolutionNames(chain, result = []) {
  result.push(chain.species);
  chain.evolves_to.forEach(next => evolutionNames(next, result));
  return result;
}

async function getEvolutionDetails(species) {
  if (!species.evolution_chain?.url) return [];
  const chainData = await getEvolutionChain(species.evolution_chain.url);
  const stages = evolutionNames(chainData.chain);
  return Promise.all(stages.map(async item => {
    const detail = await getPokemon(item.name);
    return { id: detail.id, name: item.name, image: pokemonArtwork(detail) };
  }));
}

function renderStats(stats, color) {
  return stats.map(stat => {
    const value = stat.base_stat;
    const percent = Math.min(100, Math.round(value / 255 * 100));
    return `<div class="stat-row"><span class="stat-name">${STAT_LABELS[stat.stat.name] || escapeHtml(stat.stat.name)}</span><span class="stat-value">${value}</span><div class="stat-track"><div class="stat-fill" style="width:${percent}%;--type-color:${color}"></div></div></div>`;
  }).join('');
}

function renderEvolution(evolutions) {
  if (!evolutions.length) return '<p class="flavor-text">Cadeia evolutiva indisponível.</p>';
  return `<div class="evolution-chain">${evolutions.map((item, index) => `${index ? '<span class="evolution-arrow" aria-hidden="true">→</span>' : ''}<button class="evolution-item" type="button" data-pokemon-id="${item.id}" aria-label="Ver ${escapeHtml(item.name)}"><img src="${item.image}" alt="" loading="lazy"><span>${escapeHtml(item.name)}</span></button>`).join('')}</div>`;
}

export async function renderPokemonDetails(id, context) {
  const { root, favorite, compare, onNavigate, onFavorite, isCompared } = context;
  root.innerHTML = '<div class="detail-loading"><span class="spinner"></span> Buscando informações do Pokémon...</div>';
  try {
    const detail = await getPokemon(id);
    const species = await getSpecies(detail.species.name);
    const evolutions = await getEvolutionDetails(species);
    const primaryType = detail.types[0]?.type.name || 'normal';
    const color = typeColor(primaryType);
    const flavor = getLocalizedText(species.flavor_text_entries);
    const abilities = detail.abilities.map(item => item.ability.name.replace(/-/g, ' '));
    const moves = detail.moves.slice(0, 18).map(item => item.move.name.replace(/-/g, ' '));
    const genderRate = species.gender_rate;
    const femaleRate = genderRate < 0 ? null : genderRate / 8 * 100;
    const genderText = femaleRate === null ? 'Sem gênero' : `${100 - femaleRate}% macho · ${femaleRate}% fêmea`;
    const favoriteLabel = favorite(detail.id) ? '★ Favorito' : '☆ Favoritar';
    root.innerHTML = `
      <div class="detail-shell">
        <div class="detail-header">
          <div class="detail-nav">
            <button class="detail-arrow" type="button" data-nav="previous" aria-label="Pokémon anterior">←</button>
            <button class="detail-arrow" type="button" data-nav="next" aria-label="Próximo Pokémon">→</button>
          </div>
          <button class="detail-close" type="button" data-close aria-label="Fechar detalhes">×</button>
        </div>
        <section class="detail-hero" style="--type-color:${color}">
          <div class="detail-art"><img src="${pokemonArtwork(detail)}" alt="${escapeHtml(detail.name)}" fetchpriority="high"></div>
          <div>
            <p class="detail-number">Nº ${String(detail.id).padStart(4, '0')}</p>
            <h2 class="detail-title">${escapeHtml(detail.name)}</h2>
            <div class="detail-types">${detail.types.map(item => `<span class="type-badge" style="background:${typeColor(item.type.name)}">${localizedType(item.type.name)}</span>`).join('')}</div>
            <div class="detail-actions">
              <button class="detail-action ${favorite(detail.id) ? 'is-favorite' : ''}" type="button" data-favorite>${favoriteLabel}</button>
              <button class="detail-action" type="button" data-compare>${isCompared(detail.id) ? '✓ Na comparação' : '⇄ Comparar'}</button>
            </div>
          </div>
        </section>
        <div class="detail-meta">
          <div class="meta-item"><span class="meta-label">Altura</span><span class="meta-value">${(detail.height / 10).toFixed(1)} m</span></div>
          <div class="meta-item"><span class="meta-label">Peso</span><span class="meta-value">${(detail.weight / 10).toFixed(1)} kg</span></div>
          <div class="meta-item"><span class="meta-label">Exp. base</span><span class="meta-value">${detail.base_experience ?? '—'}</span></div>
          <div class="meta-item"><span class="meta-label">Gênero</span><span class="meta-value">${genderText}</span></div>
        </div>
        <div class="detail-columns">
          <div>
            <section class="detail-panel"><h3>Sobre</h3><p class="flavor-text">${escapeHtml(flavor)}</p></section>
            <section class="detail-panel detail-subsection"><h3>Cadeia evolutiva</h3>${renderEvolution(evolutions)}</section>
          </div>
          <div>
            <section class="detail-panel"><h3>Estatísticas base</h3><div class="stats-list">${renderStats(detail.stats, color)}</div></section>
            <section class="detail-panel detail-subsection"><h3>Habilidades</h3><div class="chip-list">${abilities.map(item => `<span class="small-chip">${escapeHtml(item)}</span>`).join('')}</div></section>
            <section class="detail-panel detail-subsection"><h3>Movimentos</h3><div class="chip-list">${moves.map(item => `<span class="small-chip">${escapeHtml(item)}</span>`).join('') || '<span class="flavor-text">Sem movimentos disponíveis.</span>'}</div></section>
          </div>
        </div>
      </div>`;
    root.querySelector('[data-nav="previous"]').disabled = !onNavigate(detail.id, -1, true);
    root.querySelector('[data-nav="next"]').disabled = !onNavigate(detail.id, 1, true);
    root.querySelector('[data-nav="previous"]').addEventListener('click', () => onNavigate(detail.id, -1));
    root.querySelector('[data-nav="next"]').addEventListener('click', () => onNavigate(detail.id, 1));
    root.querySelector('[data-close]').addEventListener('click', () => root.closest('dialog').close());
    root.querySelector('[data-favorite]').addEventListener('click', () => onFavorite(detail.id));
    root.querySelector('[data-compare]').addEventListener('click', event => {
      compare(detail.id);
      event.currentTarget.textContent = isCompared(detail.id) ? '✓ Na comparação' : '⇄ Comparar';
    });
    root.querySelectorAll('[data-pokemon-id]').forEach(button => button.addEventListener('click', () => onNavigate(Number(button.dataset.pokemonId), 0)));
  } catch (error) {
    console.error('Falha ao carregar detalhes do Pokémon:', error);
    root.innerHTML = `<div class="detail-load-error"><p>Não foi possível carregar os detalhes deste Pokémon.</p><button class="primary-button" type="button" data-detail-retry>Tentar novamente</button></div>`;
    root.querySelector('[data-detail-retry]').addEventListener('click', () => renderPokemonDetails(id, context));
  }
}

export async function getPokemonForComparison(id) {
  const detail = await getPokemon(id);
  return {
    id: detail.id,
    name: detail.name,
    image: pokemonArtwork(detail),
    types: detail.types.map(item => item.type.name),
    stats: detail.stats.map(item => ({ name: item.stat.name, value: item.base_stat }))
  };
}
