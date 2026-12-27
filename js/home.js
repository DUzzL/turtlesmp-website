// Shows the server on the home page the way the multiplayer menu shows it.
(function () {
  const STATUS_URL = 'https://api.mcstatus.io/v2/status/java/turtle-smp.com';
  const REFRESH_MS = 60000;
  const COLORS = {
    0: '#000000', 1: '#0000aa', 2: '#00aa00', 3: '#00aaaa', 4: '#aa0000', 5: '#aa00aa', 6: '#ffaa00', 7: '#aaaaaa',
    8: '#555555', 9: '#5555ff', a: '#55ff55', b: '#55ffff', c: '#ff5555', d: '#ff55ff', e: '#ffff55', f: '#ffffff'
  };

  const menu = document.getElementById('server');
  const icon = document.getElementById('server-icon');
  const count = document.getElementById('server-count');
  const motd = document.getElementById('server-motd');
  const players = document.getElementById('server-players');

  /** Turn a raw message with § codes into styled spans. */
  function formatMotd(raw) {
    const result = document.createDocumentFragment();
    let style = {};
    // §x§r§r§g§g§b§b is a hex colour, every other code is a single character.
    for (const part of raw.split(/(§x(?:§[0-9a-f]){6}|§[0-9a-z])/i)) {
      if (!part) continue;
      if (part[0] !== '§') {
        const span = document.createElement('span');
        span.textContent = part;
        Object.assign(span.style, style);
        result.append(span);
        continue;
      }
      const code = part[1].toLowerCase();
      if (code === 'x') style = { color: '#' + part.slice(2).replace(/§/g, '') };
      else if (COLORS[code]) style = { color: COLORS[code] };
      else if (code === 'r') style = {};
      else if (code === 'l') style = { ...style, fontWeight: 'bold' };
      else if (code === 'o') style = { ...style, fontStyle: 'italic' };
      else if (code === 'n') style = { ...style, textDecoration: 'underline' };
      else if (code === 'm') style = { ...style, textDecoration: 'line-through' };
    }
    return result;
  }

  function playerItem(player) {
    const item = document.createElement('li');
    const head = document.createElement('img');
    const name = document.createElement('span');
    head.src = 'https://crafthead.net/helm/' + encodeURIComponent(player.uuid) + '/8';
    head.alt = '';
    head.width = head.height = 8;
    name.textContent = player.name_clean;
    item.append(head, name);
    return item;
  }

  function showOnline(status) {
    const { online, max, list } = status.players;
    const sample = list || [];
    menu.dataset.state = 'online';
    if (/^data:image\/png;base64,/.test(status.icon || '')) icon.src = status.icon;
    count.innerHTML = `${Number(online)}<b>/</b>${Number(max)}`;
    motd.replaceChildren(formatMotd(status.motd.raw));
    players.replaceChildren(...sample.map(playerItem));
    if (sample.length && online > sample.length) {
      const more = document.createElement('li');
      more.className = 'mc-more';
      more.textContent = `... and ${online - sample.length} more ...`;
      players.append(more);
    }
  }

  function showOffline(message) {
    menu.dataset.state = 'offline';
    count.textContent = '';
    motd.textContent = message;
    players.replaceChildren();
  }

  async function update() {
    try {
      const response = await fetch(STATUS_URL);
      if (!response.ok) throw new Error('HTTP ' + response.status);
      const status = await response.json();
      if (status.online) showOnline(status);
      else showOffline("Can't connect to server");
    } catch (error) {
      // Keep the last known status if only the status service has a hiccup.
      if (menu.dataset.state === 'loading') showOffline('The server status is unavailable right now');
    }
  }

  update();
  setInterval(() => { if (!document.hidden) update(); }, REFRESH_MS);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) update(); });
})();
