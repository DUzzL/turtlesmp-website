(function () {
  'use strict';

  // Served by the Stats Exporter mod, which rebuilds its data every 10 minutes.
  const STATS_ENDPOINT = 'https://api.turtle-smp.com/api/stats';
  const REFRESH_MS = 10 * 60 * 1000;
  const PAGE_SIZE = 100;

  const searchInput = document.getElementById('stats-search');
  const sortButtons = document.querySelectorAll('#stats-table [data-sort]');
  const body = document.getElementById('stats-body');
  const empty = document.getElementById('stats-empty');
  const more = document.getElementById('stats-more');
  const loading = document.getElementById('stats-loading');
  const errorEl = document.getElementById('stats-error');
  const tableWrap = document.getElementById('stats-table-wrap');
  const retryButton = document.getElementById('stats-retry');
  const resultsCount = document.getElementById('results-count');
  const updatedEl = document.getElementById('stats-updated');
  const statPlayers = document.getElementById('stat-players');
  const statAdvancements = document.getElementById('stat-advancements');
  const statPlaytime = document.getElementById('stat-playtime');

  let players = [];
  let ranks = new Map();
  let sortKey = 'hc_playTimeShow';
  let sortDir = 'desc';
  let visible = PAGE_SIZE;
  let fetching = false;
  let lastFetch = 0;

  const number = value => Number(value) || 0;
  const format = value => number(value).toLocaleString('en');

  function escape(s) {
    return String(s).replace(/[&<>"']/g, c => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }

  /** Format minutes as "1,234h 5m". */
  function formatPlayTime(value) {
    const total = Math.max(0, Math.floor(number(value)));
    const hours = Math.floor(total / 60);
    return (hours ? format(hours) + 'h ' : '') + (total % 60) + 'm';
  }

  function formatUpdated(iso) {
    const date = new Date(iso || NaN);
    if (Number.isNaN(date.getTime())) return '';
    return 'Updated ' + date.toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' });
  }

  function compare(a, b) {
    const result = sortKey === 'name'
      ? String(a.name).localeCompare(String(b.name), 'en', { sensitivity: 'base' })
      : number(a[sortKey]) - number(b[sortKey]);
    return sortDir === 'asc' ? result : -result;
  }

  /** Rank all players, so that searching or reversing the order does not change anyone's rank. */
  function updateRanks() {
    const key = sortKey === 'name' ? 'hc_playTimeShow' : sortKey;
    const ordered = [...players].sort((a, b) => number(b[key]) - number(a[key]));
    ranks = new Map();
    ordered.forEach((player, index) => {
      const previous = ordered[index - 1];
      const tied = previous && number(previous[key]) === number(player[key]);
      ranks.set(player, tied ? ranks.get(previous) : index + 1);
    });
  }

  function render() {
    const query = searchInput.value.trim().toLowerCase();
    const filtered = players
      .filter(player => !query || String(player.name).toLowerCase().includes(query))
      .sort(compare);

    body.innerHTML = filtered.slice(0, visible).map(player => `
      <tr>
        <td>${format(ranks.get(player))}</td>
        <td><img class="player-head" src="https://crafthead.net/helm/${encodeURIComponent(player.name)}/64" alt="" loading="lazy" width="32" height="32">${escape(player.name)}</td>
        <td>${format(player.bac_advancements)}</td>
        <td>${formatPlayTime(player.hc_playTimeShow)}</td>
      </tr>`).join('');

    empty.hidden = filtered.length > 0;
    more.hidden = filtered.length <= visible;
    resultsCount.innerHTML = `<strong>${format(filtered.length)}</strong> player${filtered.length === 1 ? '' : 's'}` +
      (filtered.length === players.length ? '' : ` of ${format(players.length)}`);
  }

  function renderSummary() {
    const sum = key => players.reduce((total, player) => total + number(player[key]), 0);
    statPlayers.textContent = format(players.length);
    statAdvancements.textContent = format(sum('bac_advancements'));
    statPlaytime.textContent = format(Math.floor(sum('hc_playTimeShow') / 60)) + 'h';
  }

  function updateSortUI() {
    sortButtons.forEach(button => {
      const active = button.dataset.sort === sortKey;
      const header = button.closest('th');
      if (active) header.setAttribute('aria-sort', sortDir === 'asc' ? 'ascending' : 'descending');
      else header.removeAttribute('aria-sort');
      button.querySelector('.sort-arrow').textContent = active ? (sortDir === 'asc' ? '↑' : '↓') : '';
    });
  }

  async function fetchStats() {
    if (fetching) return;
    fetching = true;
    // Later refreshes run in the background and leave the table on screen.
    const initial = !players.length;
    if (initial) {
      loading.hidden = false;
      errorEl.hidden = true;
      searchInput.disabled = true;
    }
    try {
      const response = await fetch(STATS_ENDPOINT, { cache: 'no-store' });
      if (!response.ok) throw new Error('HTTP ' + response.status);
      const data = await response.json();
      if (!Array.isArray(data.players)) throw new Error('Unexpected response');
      players = data.players;
      updatedEl.textContent = formatUpdated(data.lastUpdated);
      updateRanks();
      renderSummary();
      render();
      tableWrap.hidden = false;
      searchInput.disabled = false;
    } catch (error) {
      console.warn('[stats] fetch failed:', error);
      if (initial) {
        errorEl.hidden = false;
        [statPlayers, statAdvancements, statPlaytime].forEach(el => { el.textContent = '–'; });
      }
    } finally {
      loading.hidden = true;
      lastFetch = Date.now();
      fetching = false;
    }
  }

  function refreshIfStale() {
    if (!document.hidden && Date.now() - lastFetch >= REFRESH_MS) fetchStats();
  }

  retryButton.addEventListener('click', fetchStats);
  searchInput.addEventListener('input', () => { visible = PAGE_SIZE; render(); });
  more.addEventListener('click', () => { visible += PAGE_SIZE; render(); });
  sortButtons.forEach(button => button.addEventListener('click', () => {
    const key = button.dataset.sort;
    if (key === sortKey) sortDir = sortDir === 'asc' ? 'desc' : 'asc';
    else { sortKey = key; sortDir = key === 'name' ? 'asc' : 'desc'; }
    visible = PAGE_SIZE;
    updateSortUI();
    updateRanks();
    render();
  }));
  setInterval(refreshIfStale, 60 * 1000);
  document.addEventListener('visibilitychange', refreshIfStale);

  updateSortUI();
  fetchStats();
})();
