'use strict';
// Catalog of game ids the admin can assign to an account. Add more here or via EXTRA_GAMES in .env.
const BASE = [
  { id: 'lol', name: 'League of Legends' },
  { id: 'tft', name: 'Teamfight Tactics' },
  { id: 'wildrift', name: 'LoL: Wild Rift' },
  { id: 'valorant', name: 'Valorant' },
  { id: 'cs2', name: 'Counter-Strike 2' },
  { id: 'dota2', name: 'Dota 2' },
  { id: 'overwatch2', name: 'Overwatch 2' },
  { id: 'apex', name: 'Apex Legends' },
  { id: 'rocketleague', name: 'Rocket League' },
  { id: 'wow', name: 'World of Warcraft' },
  { id: 'fortnite', name: 'Fortnite' },
  { id: 'rainbow6', name: 'Rainbow Six Siege' },
  { id: 'marvelrivals', name: 'Marvel Rivals' },
  { id: 'mobilelegends', name: 'Mobile Legends' },
];

function catalog(extraEnv) {
  const extra = String(extraEnv || '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter((s) => /^[a-z0-9_-]{2,32}$/.test(s) && !BASE.some((g) => g.id === s))
    .map((id) => ({ id, name: id }));
  return BASE.concat(extra);
}

module.exports = { catalog };
