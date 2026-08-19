/*
 * Storage layer — persists all app state in localStorage.
 * Data model:
 * {
 *   pin: "1234" | null,
 *   activeProfileId: string | null,
 *   profiles: [ Profile ]
 * }
 *
 * Profile:
 * {
 *   id, name, avatar,
 *   xp: number,
 *   answers: [ { ts, lessonId, qId, skill, firstTry, attempts, hintsUsed } ],
 *   lessons: { lessonId: { stars, completedAt } }
 * }
 */
const Storage = (function () {
  const KEY = 'mathstars.v1';

  function blank() {
    return { pin: null, activeProfileId: null, profiles: [] };
  }

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return blank();
      const data = JSON.parse(raw);
      if (!data || !Array.isArray(data.profiles)) return blank();
      return data;
    } catch (e) {
      return blank();
    }
  }

  function save(data) {
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
    } catch (e) { /* storage full or unavailable — fail silently */ }
  }

  function newProfile(name, avatar) {
    return {
      id: 'p' + Date.now() + Math.floor(Math.random() * 1000),
      name: name,
      avatar: avatar,
      xp: 0,
      answers: [],
      lessons: {},
      collection: []      // unlocked monster ids (reward system)
    };
  }

  function reset() {
    try { localStorage.removeItem(KEY); } catch (e) {}
  }

  return { load: load, save: save, blank: blank, newProfile: newProfile, reset: reset, KEY: KEY };
})();