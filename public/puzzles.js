// Tactics positions. Every one was played out or built, then confirmed against
// the same Stockfish the site uses: the solution below is the engine's own
// first choice. tools/build-puzzles.mjs makes this file and test/puzzle-test.mjs
// re-checks the positions, so a bad one cannot slip in.
export const PUZZLES = [
  {
    "id": "p001",
    "level": 1,
    "theme": "queen",
    "fen": "8/2Q5/1p6/3K4/8/1k2p3/R1p5/8 w - - 0 1",
    "from": "c7",
    "to": "c4",
    "promotion": null,
    "san": "Qc4#",
    "text": {
      "en": "Checkmate. The queen lands on c4 and the king has nowhere left to go.",
      "ar": "كش مات. الوزير راح على c4 وقفل آخر باب، الملك مفيش قدامه ولا نقلة."
    }
  },
  {
    "id": "p002",
    "level": 1,
    "theme": "queen",
    "fen": "6k1/5ppp/8/8/8/8/8/Q5K1 w - - 0 1",
    "from": "a1",
    "to": "a8",
    "promotion": null,
    "san": "Qa8#",
    "text": {
      "en": "Checkmate. The queen lands on a8 and the king has nowhere left to go.",
      "ar": "كش مات. الوزير راح على a8 وقفل آخر باب، الملك مفيش قدامه ولا نقلة."
    }
  },
  {
    "id": "p003",
    "level": 1,
    "theme": "queen",
    "fen": "6k1/5ppp/8/8/8/8/8/QK6 w - - 0 1",
    "from": "a1",
    "to": "a8",
    "promotion": null,
    "san": "Qa8#",
    "text": {
      "en": "Checkmate. The queen lands on a8 and the king has nowhere left to go.",
      "ar": "كش مات. الوزير راح على a8 وقفل آخر باب، الملك مفيش قدامه ولا نقلة."
    }
  },
  {
    "id": "p004",
    "level": 1,
    "theme": "queen",
    "fen": "6k1/5ppp/8/8/8/8/2K5/Q7 w - - 0 1",
    "from": "a1",
    "to": "a8",
    "promotion": null,
    "san": "Qa8#",
    "text": {
      "en": "Checkmate. The queen lands on a8 and the king has nowhere left to go.",
      "ar": "كش مات. الوزير راح على a8 وقفل آخر باب، الملك مفيش قدامه ولا نقلة."
    }
  },
  {
    "id": "p005",
    "level": 1,
    "theme": "queen",
    "fen": "6k1/5ppp/8/8/8/8/Q7/6K1 w - - 0 1",
    "from": "a2",
    "to": "a8",
    "promotion": null,
    "san": "Qa8#",
    "text": {
      "en": "Checkmate. The queen lands on a8 and the king has nowhere left to go.",
      "ar": "كش مات. الوزير راح على a8 وقفل آخر باب، الملك مفيش قدامه ولا نقلة."
    }
  },
  {
    "id": "p006",
    "level": 1,
    "theme": "queen",
    "fen": "6k1/5ppp/8/8/8/8/Q7/1K6 w - - 0 1",
    "from": "a2",
    "to": "a8",
    "promotion": null,
    "san": "Qa8#",
    "text": {
      "en": "Checkmate. The queen lands on a8 and the king has nowhere left to go.",
      "ar": "كش مات. الوزير راح على a8 وقفل آخر باب، الملك مفيش قدامه ولا نقلة."
    }
  },
  {
    "id": "p007",
    "level": 1,
    "theme": "queen",
    "fen": "6k1/5ppp/8/8/8/8/Q1K5/8 w - - 0 1",
    "from": "a2",
    "to": "a8",
    "promotion": null,
    "san": "Qa8#",
    "text": {
      "en": "Checkmate. The queen lands on a8 and the king has nowhere left to go.",
      "ar": "كش مات. الوزير راح على a8 وقفل آخر باب، الملك مفيش قدامه ولا نقلة."
    }
  },
  {
    "id": "p008",
    "level": 1,
    "theme": "queen",
    "fen": "6k1/5ppp/8/8/8/Q7/8/6K1 w - - 0 1",
    "from": "a3",
    "to": "a8",
    "promotion": null,
    "san": "Qa8#",
    "text": {
      "en": "Checkmate. The queen lands on a8 and the king has nowhere left to go.",
      "ar": "كش مات. الوزير راح على a8 وقفل آخر باب، الملك مفيش قدامه ولا نقلة."
    }
  },
  {
    "id": "p009",
    "level": 1,
    "theme": "queen",
    "fen": "6k1/5ppp/8/8/8/Q7/8/1K6 w - - 0 1",
    "from": "a3",
    "to": "a8",
    "promotion": null,
    "san": "Qa8#",
    "text": {
      "en": "Checkmate. The queen lands on a8 and the king has nowhere left to go.",
      "ar": "كش مات. الوزير راح على a8 وقفل آخر باب، الملك مفيش قدامه ولا نقلة."
    }
  },
  {
    "id": "p010",
    "level": 1,
    "theme": "queen",
    "fen": "6k1/5ppp/8/8/8/Q7/2K5/8 w - - 0 1",
    "from": "a3",
    "to": "a8",
    "promotion": null,
    "san": "Qa8#",
    "text": {
      "en": "Checkmate. The queen lands on a8 and the king has nowhere left to go.",
      "ar": "كش مات. الوزير راح على a8 وقفل آخر باب، الملك مفيش قدامه ولا نقلة."
    }
  },
  {
    "id": "p011",
    "level": 1,
    "theme": "queen",
    "fen": "6k1/5ppp/8/8/8/8/8/1Q4K1 w - - 0 1",
    "from": "b1",
    "to": "b8",
    "promotion": null,
    "san": "Qb8#",
    "text": {
      "en": "Checkmate. The queen lands on b8 and the king has nowhere left to go.",
      "ar": "كش مات. الوزير راح على b8 وقفل آخر باب، الملك مفيش قدامه ولا نقلة."
    }
  },
  {
    "id": "p012",
    "level": 1,
    "theme": "queen",
    "fen": "6k1/5ppp/8/8/8/8/2K5/1Q6 w - - 0 1",
    "from": "b1",
    "to": "b8",
    "promotion": null,
    "san": "Qb8#",
    "text": {
      "en": "Checkmate. The queen lands on b8 and the king has nowhere left to go.",
      "ar": "كش مات. الوزير راح على b8 وقفل آخر باب، الملك مفيش قدامه ولا نقلة."
    }
  },
  {
    "id": "p013",
    "level": 1,
    "theme": "queen",
    "fen": "6k1/5ppp/8/8/8/8/1Q6/6K1 w - - 0 1",
    "from": "b2",
    "to": "b8",
    "promotion": null,
    "san": "Qb8#",
    "text": {
      "en": "Checkmate. The queen lands on b8 and the king has nowhere left to go.",
      "ar": "كش مات. الوزير راح على b8 وقفل آخر باب، الملك مفيش قدامه ولا نقلة."
    }
  },
  {
    "id": "p014",
    "level": 1,
    "theme": "queen",
    "fen": "6k1/5ppp/8/8/8/8/1Q6/1K6 w - - 0 1",
    "from": "b2",
    "to": "b8",
    "promotion": null,
    "san": "Qb8#",
    "text": {
      "en": "Checkmate. The queen lands on b8 and the king has nowhere left to go.",
      "ar": "كش مات. الوزير راح على b8 وقفل آخر باب، الملك مفيش قدامه ولا نقلة."
    }
  },
  {
    "id": "p015",
    "level": 1,
    "theme": "queen",
    "fen": "6k1/5ppp/8/8/8/8/1QK5/8 w - - 0 1",
    "from": "b2",
    "to": "b8",
    "promotion": null,
    "san": "Qb8#",
    "text": {
      "en": "Checkmate. The queen lands on b8 and the king has nowhere left to go.",
      "ar": "كش مات. الوزير راح على b8 وقفل آخر باب، الملك مفيش قدامه ولا نقلة."
    }
  },
  {
    "id": "p016",
    "level": 1,
    "theme": "queen",
    "fen": "6k1/5ppp/8/8/8/1Q6/8/6K1 w - - 0 1",
    "from": "b3",
    "to": "b8",
    "promotion": null,
    "san": "Qb8#",
    "text": {
      "en": "Checkmate. The queen lands on b8 and the king has nowhere left to go.",
      "ar": "كش مات. الوزير راح على b8 وقفل آخر باب، الملك مفيش قدامه ولا نقلة."
    }
  },
  {
    "id": "p017",
    "level": 1,
    "theme": "queen",
    "fen": "6k1/5ppp/8/8/8/1Q6/8/1K6 w - - 0 1",
    "from": "b3",
    "to": "b8",
    "promotion": null,
    "san": "Qb8#",
    "text": {
      "en": "Checkmate. The queen lands on b8 and the king has nowhere left to go.",
      "ar": "كش مات. الوزير راح على b8 وقفل آخر باب، الملك مفيش قدامه ولا نقلة."
    }
  },
  {
    "id": "p018",
    "level": 1,
    "theme": "queen",
    "fen": "6k1/5ppp/8/8/8/1Q6/2K5/8 w - - 0 1",
    "from": "b3",
    "to": "b8",
    "promotion": null,
    "san": "Qb8#",
    "text": {
      "en": "Checkmate. The queen lands on b8 and the king has nowhere left to go.",
      "ar": "كش مات. الوزير راح على b8 وقفل آخر باب، الملك مفيش قدامه ولا نقلة."
    }
  },
  {
    "id": "p019",
    "level": 1,
    "theme": "queen",
    "fen": "6k1/5ppp/8/8/1Q6/8/8/6K1 w - - 0 1",
    "from": "b4",
    "to": "b8",
    "promotion": null,
    "san": "Qb8#",
    "text": {
      "en": "Checkmate. The queen lands on b8 and the king has nowhere left to go.",
      "ar": "كش مات. الوزير راح على b8 وقفل آخر باب، الملك مفيش قدامه ولا نقلة."
    }
  },
  {
    "id": "p020",
    "level": 1,
    "theme": "queen",
    "fen": "6k1/5ppp/8/8/1Q6/8/8/1K6 w - - 0 1",
    "from": "b4",
    "to": "b8",
    "promotion": null,
    "san": "Qb8#",
    "text": {
      "en": "Checkmate. The queen lands on b8 and the king has nowhere left to go.",
      "ar": "كش مات. الوزير راح على b8 وقفل آخر باب، الملك مفيش قدامه ولا نقلة."
    }
  },
  {
    "id": "p021",
    "level": 1,
    "theme": "queen",
    "fen": "6k1/5ppp/8/8/1Q6/8/2K5/8 w - - 0 1",
    "from": "b4",
    "to": "b8",
    "promotion": null,
    "san": "Qb8#",
    "text": {
      "en": "Checkmate. The queen lands on b8 and the king has nowhere left to go.",
      "ar": "كش مات. الوزير راح على b8 وقفل آخر باب، الملك مفيش قدامه ولا نقلة."
    }
  },
  {
    "id": "p022",
    "level": 1,
    "theme": "queen",
    "fen": "6k1/5ppp/8/8/8/8/8/2Q3K1 w - - 0 1",
    "from": "c1",
    "to": "c8",
    "promotion": null,
    "san": "Qc8#",
    "text": {
      "en": "Checkmate. The queen lands on c8 and the king has nowhere left to go.",
      "ar": "كش مات. الوزير راح على c8 وقفل آخر باب، الملك مفيش قدامه ولا نقلة."
    }
  },
  {
    "id": "p023",
    "level": 1,
    "theme": "queen",
    "fen": "6k1/5ppp/8/8/8/8/8/1KQ5 w - - 0 1",
    "from": "c1",
    "to": "c8",
    "promotion": null,
    "san": "Qc8#",
    "text": {
      "en": "Checkmate. The queen lands on c8 and the king has nowhere left to go.",
      "ar": "كش مات. الوزير راح على c8 وقفل آخر باب، الملك مفيش قدامه ولا نقلة."
    }
  },
  {
    "id": "p024",
    "level": 1,
    "theme": "queen",
    "fen": "6k1/5ppp/8/8/8/8/2Q5/6K1 w - - 0 1",
    "from": "c2",
    "to": "c8",
    "promotion": null,
    "san": "Qc8#",
    "text": {
      "en": "Checkmate. The queen lands on c8 and the king has nowhere left to go.",
      "ar": "كش مات. الوزير راح على c8 وقفل آخر باب، الملك مفيش قدامه ولا نقلة."
    }
  },
  {
    "id": "p025",
    "level": 1,
    "theme": "queen",
    "fen": "6k1/5ppp/8/8/8/8/2Q5/1K6 w - - 0 1",
    "from": "c2",
    "to": "c8",
    "promotion": null,
    "san": "Qc8#",
    "text": {
      "en": "Checkmate. The queen lands on c8 and the king has nowhere left to go.",
      "ar": "كش مات. الوزير راح على c8 وقفل آخر باب، الملك مفيش قدامه ولا نقلة."
    }
  },
  {
    "id": "p026",
    "level": 1,
    "theme": "queen",
    "fen": "6k1/5ppp/8/8/8/2Q5/8/6K1 w - - 0 1",
    "from": "c3",
    "to": "c8",
    "promotion": null,
    "san": "Qc8#",
    "text": {
      "en": "Checkmate. The queen lands on c8 and the king has nowhere left to go.",
      "ar": "كش مات. الوزير راح على c8 وقفل آخر باب، الملك مفيش قدامه ولا نقلة."
    }
  },
  {
    "id": "p027",
    "level": 1,
    "theme": "queen",
    "fen": "6k1/5ppp/8/8/8/2Q5/8/1K6 w - - 0 1",
    "from": "c3",
    "to": "c8",
    "promotion": null,
    "san": "Qc8#",
    "text": {
      "en": "Checkmate. The queen lands on c8 and the king has nowhere left to go.",
      "ar": "كش مات. الوزير راح على c8 وقفل آخر باب، الملك مفيش قدامه ولا نقلة."
    }
  },
  {
    "id": "p028",
    "level": 1,
    "theme": "queen",
    "fen": "6k1/5ppp/8/8/8/2Q5/2K5/8 w - - 0 1",
    "from": "c3",
    "to": "c8",
    "promotion": null,
    "san": "Qc8#",
    "text": {
      "en": "Checkmate. The queen lands on c8 and the king has nowhere left to go.",
      "ar": "كش مات. الوزير راح على c8 وقفل آخر باب، الملك مفيش قدامه ولا نقلة."
    }
  },
  {
    "id": "p029",
    "level": 1,
    "theme": "queen",
    "fen": "6k1/5ppp/8/8/2Q5/8/8/6K1 w - - 0 1",
    "from": "c4",
    "to": "c8",
    "promotion": null,
    "san": "Qc8#",
    "text": {
      "en": "Checkmate. The queen lands on c8 and the king has nowhere left to go.",
      "ar": "كش مات. الوزير راح على c8 وقفل آخر باب، الملك مفيش قدامه ولا نقلة."
    }
  },
  {
    "id": "p030",
    "level": 1,
    "theme": "queen",
    "fen": "6k1/5ppp/8/8/2Q5/8/8/1K6 w - - 0 1",
    "from": "c4",
    "to": "c8",
    "promotion": null,
    "san": "Qc8#",
    "text": {
      "en": "Checkmate. The queen lands on c8 and the king has nowhere left to go.",
      "ar": "كش مات. الوزير راح على c8 وقفل آخر باب، الملك مفيش قدامه ولا نقلة."
    }
  },
  {
    "id": "p031",
    "level": 1,
    "theme": "queen",
    "fen": "6k1/5ppp/8/8/2Q5/8/2K5/8 w - - 0 1",
    "from": "c4",
    "to": "c8",
    "promotion": null,
    "san": "Qc8#",
    "text": {
      "en": "Checkmate. The queen lands on c8 and the king has nowhere left to go.",
      "ar": "كش مات. الوزير راح على c8 وقفل آخر باب، الملك مفيش قدامه ولا نقلة."
    }
  },
  {
    "id": "p032",
    "level": 1,
    "theme": "queen",
    "fen": "6k1/5ppp/8/2Q5/8/8/8/6K1 w - - 0 1",
    "from": "c5",
    "to": "c8",
    "promotion": null,
    "san": "Qc8#",
    "text": {
      "en": "Checkmate. The queen lands on c8 and the king has nowhere left to go.",
      "ar": "كش مات. الوزير راح على c8 وقفل آخر باب، الملك مفيش قدامه ولا نقلة."
    }
  },
  {
    "id": "p033",
    "level": 1,
    "theme": "queen",
    "fen": "6k1/5ppp/8/2Q5/8/8/8/1K6 w - - 0 1",
    "from": "c5",
    "to": "c8",
    "promotion": null,
    "san": "Qc8#",
    "text": {
      "en": "Checkmate. The queen lands on c8 and the king has nowhere left to go.",
      "ar": "كش مات. الوزير راح على c8 وقفل آخر باب، الملك مفيش قدامه ولا نقلة."
    }
  },
  {
    "id": "p034",
    "level": 1,
    "theme": "queen",
    "fen": "6k1/5ppp/8/2Q5/8/8/2K5/8 w - - 0 1",
    "from": "c5",
    "to": "c8",
    "promotion": null,
    "san": "Qc8#",
    "text": {
      "en": "Checkmate. The queen lands on c8 and the king has nowhere left to go.",
      "ar": "كش مات. الوزير راح على c8 وقفل آخر باب، الملك مفيش قدامه ولا نقلة."
    }
  },
  {
    "id": "p035",
    "level": 1,
    "theme": "queen",
    "fen": "6k1/5ppp/8/8/8/8/8/3Q2K1 w - - 0 1",
    "from": "d1",
    "to": "d8",
    "promotion": null,
    "san": "Qd8#",
    "text": {
      "en": "Checkmate. The queen lands on d8 and the king has nowhere left to go.",
      "ar": "كش مات. الوزير راح على d8 وقفل آخر باب، الملك مفيش قدامه ولا نقلة."
    }
  },
  {
    "id": "p036",
    "level": 1,
    "theme": "queen",
    "fen": "6k1/5ppp/8/8/8/8/8/1K1Q4 w - - 0 1",
    "from": "d1",
    "to": "d8",
    "promotion": null,
    "san": "Qd8#",
    "text": {
      "en": "Checkmate. The queen lands on d8 and the king has nowhere left to go.",
      "ar": "كش مات. الوزير راح على d8 وقفل آخر باب، الملك مفيش قدامه ولا نقلة."
    }
  },
  {
    "id": "p037",
    "level": 1,
    "theme": "queen",
    "fen": "6k1/5ppp/8/8/8/8/2K5/3Q4 w - - 0 1",
    "from": "d1",
    "to": "d8",
    "promotion": null,
    "san": "Qd8#",
    "text": {
      "en": "Checkmate. The queen lands on d8 and the king has nowhere left to go.",
      "ar": "كش مات. الوزير راح على d8 وقفل آخر باب، الملك مفيش قدامه ولا نقلة."
    }
  },
  {
    "id": "p038",
    "level": 1,
    "theme": "queen",
    "fen": "6k1/5ppp/8/8/8/8/3Q4/6K1 w - - 0 1",
    "from": "d2",
    "to": "d8",
    "promotion": null,
    "san": "Qd8#",
    "text": {
      "en": "Checkmate. The queen lands on d8 and the king has nowhere left to go.",
      "ar": "كش مات. الوزير راح على d8 وقفل آخر باب، الملك مفيش قدامه ولا نقلة."
    }
  },
  {
    "id": "p039",
    "level": 1,
    "theme": "queen",
    "fen": "6k1/5ppp/8/8/8/8/3Q4/1K6 w - - 0 1",
    "from": "d2",
    "to": "d8",
    "promotion": null,
    "san": "Qd8#",
    "text": {
      "en": "Checkmate. The queen lands on d8 and the king has nowhere left to go.",
      "ar": "كش مات. الوزير راح على d8 وقفل آخر باب، الملك مفيش قدامه ولا نقلة."
    }
  },
  {
    "id": "p040",
    "level": 1,
    "theme": "queen",
    "fen": "6k1/5ppp/8/8/8/8/2KQ4/8 w - - 0 1",
    "from": "d2",
    "to": "d8",
    "promotion": null,
    "san": "Qd8#",
    "text": {
      "en": "Checkmate. The queen lands on d8 and the king has nowhere left to go.",
      "ar": "كش مات. الوزير راح على d8 وقفل آخر باب، الملك مفيش قدامه ولا نقلة."
    }
  },
  {
    "id": "p041",
    "level": 1,
    "theme": "queen",
    "fen": "6k1/5ppp/8/8/8/3Q4/8/6K1 w - - 0 1",
    "from": "d3",
    "to": "d8",
    "promotion": null,
    "san": "Qd8#",
    "text": {
      "en": "Checkmate. The queen lands on d8 and the king has nowhere left to go.",
      "ar": "كش مات. الوزير راح على d8 وقفل آخر باب، الملك مفيش قدامه ولا نقلة."
    }
  },
  {
    "id": "p042",
    "level": 1,
    "theme": "queen",
    "fen": "6k1/5ppp/8/8/8/3Q4/8/1K6 w - - 0 1",
    "from": "d3",
    "to": "d8",
    "promotion": null,
    "san": "Qd8#",
    "text": {
      "en": "Checkmate. The queen lands on d8 and the king has nowhere left to go.",
      "ar": "كش مات. الوزير راح على d8 وقفل آخر باب، الملك مفيش قدامه ولا نقلة."
    }
  },
  {
    "id": "p043",
    "level": 1,
    "theme": "queen",
    "fen": "6k1/5ppp/8/8/8/3Q4/2K5/8 w - - 0 1",
    "from": "d3",
    "to": "d8",
    "promotion": null,
    "san": "Qd8#",
    "text": {
      "en": "Checkmate. The queen lands on d8 and the king has nowhere left to go.",
      "ar": "كش مات. الوزير راح على d8 وقفل آخر باب، الملك مفيش قدامه ولا نقلة."
    }
  },
  {
    "id": "p044",
    "level": 1,
    "theme": "queen",
    "fen": "6k1/5ppp/8/8/3Q4/8/8/6K1 w - - 0 1",
    "from": "d4",
    "to": "d8",
    "promotion": null,
    "san": "Qd8#",
    "text": {
      "en": "Checkmate. The queen lands on d8 and the king has nowhere left to go.",
      "ar": "كش مات. الوزير راح على d8 وقفل آخر باب، الملك مفيش قدامه ولا نقلة."
    }
  },
  {
    "id": "p045",
    "level": 1,
    "theme": "queen",
    "fen": "6k1/5ppp/8/8/3Q4/8/8/1K6 w - - 0 1",
    "from": "d4",
    "to": "d8",
    "promotion": null,
    "san": "Qd8#",
    "text": {
      "en": "Checkmate. The queen lands on d8 and the king has nowhere left to go.",
      "ar": "كش مات. الوزير راح على d8 وقفل آخر باب، الملك مفيش قدامه ولا نقلة."
    }
  },
  {
    "id": "p046",
    "level": 1,
    "theme": "queen",
    "fen": "6k1/5ppp/8/8/3Q4/8/2K5/8 w - - 0 1",
    "from": "d4",
    "to": "d8",
    "promotion": null,
    "san": "Qd8#",
    "text": {
      "en": "Checkmate. The queen lands on d8 and the king has nowhere left to go.",
      "ar": "كش مات. الوزير راح على d8 وقفل آخر باب، الملك مفيش قدامه ولا نقلة."
    }
  },
  {
    "id": "p047",
    "level": 1,
    "theme": "queen",
    "fen": "6k1/5ppp/8/8/8/8/8/4Q1K1 w - - 0 1",
    "from": "e1",
    "to": "e8",
    "promotion": null,
    "san": "Qe8#",
    "text": {
      "en": "Checkmate. The queen lands on e8 and the king has nowhere left to go.",
      "ar": "كش مات. الوزير راح على e8 وقفل آخر باب، الملك مفيش قدامه ولا نقلة."
    }
  },
  {
    "id": "p048",
    "level": 1,
    "theme": "queen",
    "fen": "6k1/5ppp/8/8/8/8/8/1K2Q3 w - - 0 1",
    "from": "e1",
    "to": "e8",
    "promotion": null,
    "san": "Qe8#",
    "text": {
      "en": "Checkmate. The queen lands on e8 and the king has nowhere left to go.",
      "ar": "كش مات. الوزير راح على e8 وقفل آخر باب، الملك مفيش قدامه ولا نقلة."
    }
  },
  {
    "id": "p049",
    "level": 1,
    "theme": "queen",
    "fen": "6k1/5ppp/8/8/8/8/2K5/4Q3 w - - 0 1",
    "from": "e1",
    "to": "e8",
    "promotion": null,
    "san": "Qe8#",
    "text": {
      "en": "Checkmate. The queen lands on e8 and the king has nowhere left to go.",
      "ar": "كش مات. الوزير راح على e8 وقفل آخر باب، الملك مفيش قدامه ولا نقلة."
    }
  },
  {
    "id": "p050",
    "level": 1,
    "theme": "queen",
    "fen": "6k1/5ppp/8/8/8/8/4Q3/6K1 w - - 0 1",
    "from": "e2",
    "to": "e8",
    "promotion": null,
    "san": "Qe8#",
    "text": {
      "en": "Checkmate. The queen lands on e8 and the king has nowhere left to go.",
      "ar": "كش مات. الوزير راح على e8 وقفل آخر باب، الملك مفيش قدامه ولا نقلة."
    }
  },
  {
    "id": "p051",
    "level": 1,
    "theme": "queen",
    "fen": "6k1/5ppp/8/8/8/8/4Q3/1K6 w - - 0 1",
    "from": "e2",
    "to": "e8",
    "promotion": null,
    "san": "Qe8#",
    "text": {
      "en": "Checkmate. The queen lands on e8 and the king has nowhere left to go.",
      "ar": "كش مات. الوزير راح على e8 وقفل آخر باب، الملك مفيش قدامه ولا نقلة."
    }
  },
  {
    "id": "p052",
    "level": 1,
    "theme": "queen",
    "fen": "6k1/5ppp/8/8/8/8/2K1Q3/8 w - - 0 1",
    "from": "e2",
    "to": "e8",
    "promotion": null,
    "san": "Qe8#",
    "text": {
      "en": "Checkmate. The queen lands on e8 and the king has nowhere left to go.",
      "ar": "كش مات. الوزير راح على e8 وقفل آخر باب، الملك مفيش قدامه ولا نقلة."
    }
  },
  {
    "id": "p053",
    "level": 1,
    "theme": "queen",
    "fen": "6k1/5ppp/8/8/8/4Q3/8/6K1 w - - 0 1",
    "from": "e3",
    "to": "e8",
    "promotion": null,
    "san": "Qe8#",
    "text": {
      "en": "Checkmate. The queen lands on e8 and the king has nowhere left to go.",
      "ar": "كش مات. الوزير راح على e8 وقفل آخر باب، الملك مفيش قدامه ولا نقلة."
    }
  },
  {
    "id": "p054",
    "level": 1,
    "theme": "queen",
    "fen": "6k1/5ppp/8/8/8/4Q3/8/1K6 w - - 0 1",
    "from": "e3",
    "to": "e8",
    "promotion": null,
    "san": "Qe8#",
    "text": {
      "en": "Checkmate. The queen lands on e8 and the king has nowhere left to go.",
      "ar": "كش مات. الوزير راح على e8 وقفل آخر باب، الملك مفيش قدامه ولا نقلة."
    }
  },
  {
    "id": "p055",
    "level": 1,
    "theme": "queen",
    "fen": "6k1/5ppp/8/8/8/4Q3/2K5/8 w - - 0 1",
    "from": "e3",
    "to": "e8",
    "promotion": null,
    "san": "Qe8#",
    "text": {
      "en": "Checkmate. The queen lands on e8 and the king has nowhere left to go.",
      "ar": "كش مات. الوزير راح على e8 وقفل آخر باب، الملك مفيش قدامه ولا نقلة."
    }
  },
  {
    "id": "p056",
    "level": 1,
    "theme": "queen",
    "fen": "6k1/5ppp/8/8/8/5Q2/8/6K1 w - - 0 1",
    "from": "f3",
    "to": "a8",
    "promotion": null,
    "san": "Qa8#",
    "text": {
      "en": "Checkmate. The queen lands on a8 and the king has nowhere left to go.",
      "ar": "كش مات. الوزير راح على a8 وقفل آخر باب، الملك مفيش قدامه ولا نقلة."
    }
  },
  {
    "id": "p057",
    "level": 1,
    "theme": "queen",
    "fen": "6k1/5ppp/8/8/8/5Q2/8/1K6 w - - 0 1",
    "from": "f3",
    "to": "a8",
    "promotion": null,
    "san": "Qa8#",
    "text": {
      "en": "Checkmate. The queen lands on a8 and the king has nowhere left to go.",
      "ar": "كش مات. الوزير راح على a8 وقفل آخر باب، الملك مفيش قدامه ولا نقلة."
    }
  },
  {
    "id": "p058",
    "level": 1,
    "theme": "queen",
    "fen": "6k1/5ppp/8/8/8/5Q2/2K5/8 w - - 0 1",
    "from": "f3",
    "to": "a8",
    "promotion": null,
    "san": "Qa8#",
    "text": {
      "en": "Checkmate. The queen lands on a8 and the king has nowhere left to go.",
      "ar": "كش مات. الوزير راح على a8 وقفل آخر باب، الملك مفيش قدامه ولا نقلة."
    }
  },
  {
    "id": "p059",
    "level": 1,
    "theme": "queen",
    "fen": "6k1/5ppp/8/8/5Q2/8/8/6K1 w - - 0 1",
    "from": "f4",
    "to": "b8",
    "promotion": null,
    "san": "Qb8#",
    "text": {
      "en": "Checkmate. The queen lands on b8 and the king has nowhere left to go.",
      "ar": "كش مات. الوزير راح على b8 وقفل آخر باب، الملك مفيش قدامه ولا نقلة."
    }
  },
  {
    "id": "p060",
    "level": 1,
    "theme": "queen",
    "fen": "6k1/5ppp/8/8/5Q2/8/8/1K6 w - - 0 1",
    "from": "f4",
    "to": "b8",
    "promotion": null,
    "san": "Qb8#",
    "text": {
      "en": "Checkmate. The queen lands on b8 and the king has nowhere left to go.",
      "ar": "كش مات. الوزير راح على b8 وقفل آخر باب، الملك مفيش قدامه ولا نقلة."
    }
  },
  {
    "id": "p061",
    "level": 1,
    "theme": "queen",
    "fen": "6k1/5ppp/8/8/5Q2/8/2K5/8 w - - 0 1",
    "from": "f4",
    "to": "b8",
    "promotion": null,
    "san": "Qb8#",
    "text": {
      "en": "Checkmate. The queen lands on b8 and the king has nowhere left to go.",
      "ar": "كش مات. الوزير راح على b8 وقفل آخر باب، الملك مفيش قدامه ولا نقلة."
    }
  },
  {
    "id": "p062",
    "level": 1,
    "theme": "queen",
    "fen": "6k1/5ppp/8/5Q2/8/8/8/6K1 w - - 0 1",
    "from": "f5",
    "to": "c8",
    "promotion": null,
    "san": "Qc8#",
    "text": {
      "en": "Checkmate. The queen lands on c8 and the king has nowhere left to go.",
      "ar": "كش مات. الوزير راح على c8 وقفل آخر باب، الملك مفيش قدامه ولا نقلة."
    }
  },
  {
    "id": "p063",
    "level": 1,
    "theme": "queen",
    "fen": "6k1/5ppp/8/5Q2/8/8/8/1K6 w - - 0 1",
    "from": "f5",
    "to": "c8",
    "promotion": null,
    "san": "Qc8#",
    "text": {
      "en": "Checkmate. The queen lands on c8 and the king has nowhere left to go.",
      "ar": "كش مات. الوزير راح على c8 وقفل آخر باب، الملك مفيش قدامه ولا نقلة."
    }
  },
  {
    "id": "p064",
    "level": 1,
    "theme": "queen",
    "fen": "6k1/5ppp/8/5Q2/8/8/2K5/8 w - - 0 1",
    "from": "f5",
    "to": "c8",
    "promotion": null,
    "san": "Qc8#",
    "text": {
      "en": "Checkmate. The queen lands on c8 and the king has nowhere left to go.",
      "ar": "كش مات. الوزير راح على c8 وقفل آخر باب، الملك مفيش قدامه ولا نقلة."
    }
  },
  {
    "id": "p065",
    "level": 1,
    "theme": "queen",
    "fen": "6k1/5ppp/5Q2/8/8/8/8/6K1 w - - 0 1",
    "from": "f6",
    "to": "d8",
    "promotion": null,
    "san": "Qd8#",
    "text": {
      "en": "Checkmate. The queen lands on d8 and the king has nowhere left to go.",
      "ar": "كش مات. الوزير راح على d8 وقفل آخر باب، الملك مفيش قدامه ولا نقلة."
    }
  },
  {
    "id": "p066",
    "level": 1,
    "theme": "queen",
    "fen": "6k1/5ppp/5Q2/8/8/8/8/1K6 w - - 0 1",
    "from": "f6",
    "to": "d8",
    "promotion": null,
    "san": "Qd8#",
    "text": {
      "en": "Checkmate. The queen lands on d8 and the king has nowhere left to go.",
      "ar": "كش مات. الوزير راح على d8 وقفل آخر باب، الملك مفيش قدامه ولا نقلة."
    }
  },
  {
    "id": "p067",
    "level": 1,
    "theme": "queen",
    "fen": "6k1/5ppp/5Q2/8/8/8/2K5/8 w - - 0 1",
    "from": "f6",
    "to": "d8",
    "promotion": null,
    "san": "Qd8#",
    "text": {
      "en": "Checkmate. The queen lands on d8 and the king has nowhere left to go.",
      "ar": "كش مات. الوزير راح على d8 وقفل آخر باب، الملك مفيش قدامه ولا نقلة."
    }
  },
  {
    "id": "p068",
    "level": 1,
    "theme": "queen",
    "fen": "6k1/5ppp/8/8/8/8/6Q1/6K1 w - - 0 1",
    "from": "g2",
    "to": "a8",
    "promotion": null,
    "san": "Qa8#",
    "text": {
      "en": "Checkmate. The queen lands on a8 and the king has nowhere left to go.",
      "ar": "كش مات. الوزير راح على a8 وقفل آخر باب، الملك مفيش قدامه ولا نقلة."
    }
  },
  {
    "id": "p069",
    "level": 1,
    "theme": "queen",
    "fen": "6k1/5ppp/8/8/8/8/6Q1/1K6 w - - 0 1",
    "from": "g2",
    "to": "a8",
    "promotion": null,
    "san": "Qa8#",
    "text": {
      "en": "Checkmate. The queen lands on a8 and the king has nowhere left to go.",
      "ar": "كش مات. الوزير راح على a8 وقفل آخر باب، الملك مفيش قدامه ولا نقلة."
    }
  },
  {
    "id": "p070",
    "level": 1,
    "theme": "queen",
    "fen": "6k1/5ppp/8/8/8/8/2K3Q1/8 w - - 0 1",
    "from": "g2",
    "to": "a8",
    "promotion": null,
    "san": "Qa8#",
    "text": {
      "en": "Checkmate. The queen lands on a8 and the king has nowhere left to go.",
      "ar": "كش مات. الوزير راح على a8 وقفل آخر باب، الملك مفيش قدامه ولا نقلة."
    }
  },
  {
    "id": "p071",
    "level": 2,
    "theme": "rook",
    "fen": "1rb1k3/1p1p4/B4p2/p1p2P2/8/1q6/P1NP2P1/1RB1K1N1 w - - 0 18",
    "from": "b1",
    "to": "b3",
    "promotion": null,
    "san": "Rxb3",
    "text": {
      "en": "Take the queen on b3. Their best answer is bxa6, and you are still a queen up.",
      "ar": "الرخ بياخد الوزير على b3. أحسن رد عنده bxa6، وبرضه انت كسبان الوزير على الفاضي."
    }
  },
  {
    "id": "p072",
    "level": 2,
    "theme": "queen",
    "fen": "rn2kbn1/ppp1p3/3p1pp1/1P6/P7/1QP5/3PPKPr/RNB2BN1 w q - 2 11",
    "from": "b3",
    "to": "g8",
    "promotion": null,
    "san": "Qxg8",
    "text": {
      "en": "Take the knight on g8. Their best answer is Rxg2+, and you are still a knight up.",
      "ar": "الوزير بياخد الحصان على g8. أحسن رد عنده Rxg2+، وبرضه انت كسبان الحصان على الفاضي."
    }
  },
  {
    "id": "p073",
    "level": 2,
    "theme": "pawn",
    "fen": "r2qkb1r/ppp2p1p/3p4/8/3p4/8/PPbKPP1p/R1BR4 w kq - 0 15",
    "from": "d2",
    "to": "c2",
    "promotion": null,
    "san": "Kxc2",
    "text": {
      "en": "Take the bishop on c2. Their best answer is Rb8, and you are still a bishop up.",
      "ar": "الملك بياخد الفيل على c2. أحسن رد عنده Rb8، وبرضه انت كسبان الفيل على الفاضي."
    }
  },
  {
    "id": "p074",
    "level": 2,
    "theme": "rook",
    "fen": "1nq1k1nr/4bppR/r2p4/8/3p4/5P2/1PPPP3/1RBQ1K2 w - - 0 15",
    "from": "h7",
    "to": "h8",
    "promotion": null,
    "san": "Rxh8",
    "text": {
      "en": "Take the rook on h8. Their best answer is Qxc2, and you are still a rook up.",
      "ar": "الرخ بياخد الرخ على h8. أحسن رد عنده Qxc2، وبرضه انت كسبان الرخ على الفاضي."
    }
  },
  {
    "id": "p075",
    "level": 2,
    "theme": "queen",
    "fen": "7r/3kppbp/5n2/2p2PQ1/4P3/1P6/3P2PP/2B1K1NR w K - 1 15",
    "from": "g5",
    "to": "g7",
    "promotion": null,
    "san": "Qxg7",
    "text": {
      "en": "Take the bishop on g7. Their best answer is Nxe4, and you are still a bishop up.",
      "ar": "الوزير بياخد الفيل على g7. أحسن رد عنده Nxe4، وبرضه انت كسبان الفيل على الفاضي."
    }
  },
  {
    "id": "p076",
    "level": 2,
    "theme": "queen",
    "fen": "rnb1k2r/pp1pppbp/8/2p5/8/5P1B/PPQPK3/RNB5 w kq - 0 10",
    "from": "c2",
    "to": "c5",
    "promotion": null,
    "san": "Qxc5",
    "text": {
      "en": "Take the pawn on c5. Their best answer is Bxb2, and you are still a pawn up.",
      "ar": "الوزير بياخد البيدق على c5. أحسن رد عنده Bxb2، وبرضه انت كسبان البيدق على الفاضي."
    }
  },
  {
    "id": "p077",
    "level": 2,
    "theme": "queen",
    "fen": "1q2kbn1/p3pp2/p1p3Q1/3N4/7r/P7/3P1PPR/R1B1K3 w Q - 0 15",
    "from": "g6",
    "to": "c6",
    "promotion": null,
    "san": "Qxc6+",
    "text": {
      "en": "Take the pawn on c6. Their best answer is Kd8, and you are still a pawn up.",
      "ar": "الوزير بياخد البيدق على c6. أحسن رد عنده Kd8، وبرضه انت كسبان البيدق على الفاضي."
    }
  },
  {
    "id": "p078",
    "level": 2,
    "theme": "bishop",
    "fen": "rn1qkb1B/p2pp2p/1p3p2/2p3N1/8/P2B4/1n3PPP/RN2K2R w KQq - 0 11",
    "from": "d3",
    "to": "h7",
    "promotion": null,
    "san": "Bxh7",
    "text": {
      "en": "Take the pawn on h7. Their best answer is fxg5, and you are still a pawn up.",
      "ar": "الفيل بياخد البيدق على h7. أحسن رد عنده fxg5، وبرضه انت كسبان البيدق على الفاضي."
    }
  },
  {
    "id": "p079",
    "level": 2,
    "theme": "rook",
    "fen": "r4r1R/R1ppkpp1/8/4p3/6b1/8/2P2P2/4KBN1 w - - 0 21",
    "from": "a7",
    "to": "a8",
    "promotion": null,
    "san": "Rxa8",
    "text": {
      "en": "Take the rook on a8. Their best answer is Rxh8, and you are still a rook up.",
      "ar": "الرخ بياخد الرخ على a8. أحسن رد عنده Rxh8، وبرضه انت كسبان الرخ على الفاضي."
    }
  },
  {
    "id": "p080",
    "level": 2,
    "theme": "bishop",
    "fen": "1nb3nr/1Bppk2p/8/p4pq1/3r3P/P7/P1P1PP2/R1BQ1K1R w - - 0 14",
    "from": "c1",
    "to": "g5",
    "promotion": null,
    "san": "Bxg5+",
    "text": {
      "en": "Take the queen on g5. Their best answer is Nf6, and you are still a queen up.",
      "ar": "الفيل بياخد الوزير على g5. أحسن رد عنده Nf6، وبرضه انت كسبان الوزير على الفاضي."
    }
  },
  {
    "id": "p081",
    "level": 2,
    "theme": "pawn",
    "fen": "1rb5/1p1kp3/2p5/1Q1P2r1/8/4PP2/1P1P4/1NB1KB2 w - - 0 22",
    "from": "d5",
    "to": "c6",
    "promotion": null,
    "san": "dxc6+",
    "text": {
      "en": "Take the pawn on c6. Their best answer is bxc6, and you are still a pawn up.",
      "ar": "البيدق بياخد البيدق على c6. أحسن رد عنده bxc6، وبرضه انت كسبان البيدق على الفاضي."
    }
  },
  {
    "id": "p082",
    "level": 2,
    "theme": "bishop",
    "fen": "rn1Q1bnr/p4k2/1p2p2p/2p3P1/2P5/N3P3/PP2K1bP/R1B2B1R w - - 1 14",
    "from": "f1",
    "to": "g2",
    "promotion": null,
    "san": "Bxg2",
    "text": {
      "en": "Take the bishop on g2. Their best answer is hxg5, and you are still a bishop up.",
      "ar": "الفيل بياخد الفيل على g2. أحسن رد عنده hxg5، وبرضه انت كسبان الفيل على الفاضي."
    }
  },
  {
    "id": "p083",
    "level": 2,
    "theme": "rook",
    "fen": "r1b1k1nr/2pp1pp1/n3p3/p6R/8/b1P3P1/PP1PPP2/RNBQKBN1 w Qkq - 1 8",
    "from": "h5",
    "to": "h8",
    "promotion": null,
    "san": "Rxh8",
    "text": {
      "en": "Take the rook on h8. Their best answer is Bxb2, and you are still a rook up.",
      "ar": "الرخ بياخد الرخ على h8. أحسن رد عنده Bxb2، وبرضه انت كسبان الرخ على الفاضي."
    }
  },
  {
    "id": "p084",
    "level": 2,
    "theme": "queen",
    "fen": "4kbnr/1pp1p1pp/2b5/q2N4/8/3P4/1PPQPP1P/4K2R w Kk - 1 14",
    "from": "d2",
    "to": "a5",
    "promotion": null,
    "san": "Qxa5",
    "text": {
      "en": "Take the queen on a5. Their best answer is Bxd5, and you are still a queen up.",
      "ar": "الوزير بياخد الوزير على a5. أحسن رد عنده Bxd5، وبرضه انت كسبان الوزير على الفاضي."
    }
  },
  {
    "id": "p085",
    "level": 2,
    "theme": "rook",
    "fen": "1q1k1bnr/2p1p1pp/1R6/4p2P/4P3/1N6/1BP2PPR/1N2K3 w - - 2 15",
    "from": "b6",
    "to": "b8",
    "promotion": null,
    "san": "Rxb8+",
    "text": {
      "en": "Take the queen on b8. Their best answer is Kd7, and you are still a queen up.",
      "ar": "الرخ بياخد الوزير على b8. أحسن رد عنده Kd7، وبرضه انت كسبان الوزير على الفاضي."
    }
  },
  {
    "id": "p086",
    "level": 2,
    "theme": "rook",
    "fen": "r3k3/Bp2p2n/7b/3p4/P4p2/NP5b/2P1PPP1/R3KB1R w KQq - 0 15",
    "from": "h1",
    "to": "h3",
    "promotion": null,
    "san": "Rxh3",
    "text": {
      "en": "Take the bishop on h3. Their best answer is Rxa7, and you are still a bishop up.",
      "ar": "الرخ بياخد الفيل على h3. أحسن رد عنده Rxa7، وبرضه انت كسبان الفيل على الفاضي."
    }
  },
  {
    "id": "p087",
    "level": 2,
    "theme": "pawn",
    "fen": "1nbqk2r/2pp2p1/4pppn/8/6r1/5B1P/PP1PP3/RNB1K2R w KQk - 0 13",
    "from": "h3",
    "to": "g4",
    "promotion": null,
    "san": "hxg4",
    "text": {
      "en": "Take the rook on g4. Their best answer is Nxg4, and you are still a rook up.",
      "ar": "البيدق بياخد الرخ على g4. أحسن رد عنده Nxg4، وبرضه انت كسبان الرخ على الفاضي."
    }
  },
  {
    "id": "p088",
    "level": 2,
    "theme": "rook",
    "fen": "rn1qkb1r/1pp1pppR/8/p7/8/1b6/P1PPPP2/RNBQK1N1 w Qkq - 0 8",
    "from": "h7",
    "to": "h8",
    "promotion": null,
    "san": "Rxh8",
    "text": {
      "en": "Take the rook on h8. Their best answer is Qxd2+, and you are still a rook up.",
      "ar": "الرخ بياخد الرخ على h8. أحسن رد عنده Qxd2+، وبرضه انت كسبان الرخ على الفاضي."
    }
  },
  {
    "id": "p089",
    "level": 2,
    "theme": "pawn",
    "fen": "1nbqkb1r/1p1ppppp/8/2p4n/r5P1/B2P3P/2P1PP2/RN1QKBNR w KQk - 1 8",
    "from": "g4",
    "to": "h5",
    "promotion": null,
    "san": "gxh5",
    "text": {
      "en": "Take the knight on h5. Their best answer is Rxa3, and you are still a knight up.",
      "ar": "البيدق بياخد الحصان على h5. أحسن رد عنده Rxa3، وبرضه انت كسبان الحصان على الفاضي."
    }
  },
  {
    "id": "p090",
    "level": 2,
    "theme": "pawn",
    "fen": "1nbqkb1r/3ppppp/8/1pp4n/r5PP/B2P4/2P1PP2/RN1QKBNR w KQk - 0 9",
    "from": "g4",
    "to": "h5",
    "promotion": null,
    "san": "gxh5",
    "text": {
      "en": "Take the knight on h5. Their best answer is Rxh4, and you are still a knight up.",
      "ar": "البيدق بياخد الحصان على h5. أحسن رد عنده Rxh4، وبرضه انت كسبان الحصان على الفاضي."
    }
  },
  {
    "id": "p091",
    "level": 2,
    "theme": "queen",
    "fen": "1B2kbr1/5p1p/5p2/1p3PQ1/7p/8/PP2PK2/n4B2 w - - 0 23",
    "from": "g5",
    "to": "g8",
    "promotion": null,
    "san": "Qxg8",
    "text": {
      "en": "Take the rook on g8. Their best answer is Ke7, and you are still a rook up.",
      "ar": "الوزير بياخد الرخ على g8. أحسن رد عنده Ke7، وبرضه انت كسبان الرخ على الفاضي."
    }
  },
  {
    "id": "p092",
    "level": 2,
    "theme": "queen",
    "fen": "1n3bn1/1Q2p1pR/3k4/2p5/p7/P1P2K2/1P1P1P2/RNB5 w - - 0 19",
    "from": "b7",
    "to": "b8",
    "promotion": null,
    "san": "Qxb8+",
    "text": {
      "en": "Take the knight on b8. Their best answer is Kd7, and you are still a knight up.",
      "ar": "الوزير بياخد الحصان على b8. أحسن رد عنده Kd7، وبرضه انت كسبان الحصان على الفاضي."
    }
  },
  {
    "id": "p093",
    "level": 2,
    "theme": "queen",
    "fen": "1n3bn1/1Q4p1/3k4/2p1p3/p7/P1P2K1R/1P1P1P2/RNB5 w - - 0 20",
    "from": "b7",
    "to": "b8",
    "promotion": null,
    "san": "Qxb8+",
    "text": {
      "en": "Take the knight on b8. Their best answer is Kd7, and you are still a knight up.",
      "ar": "الوزير بياخد الحصان على b8. أحسن رد عنده Kd7، وبرضه انت كسبان الحصان على الفاضي."
    }
  },
  {
    "id": "p094",
    "level": 2,
    "theme": "rook",
    "fen": "1Rr1kb2/4pp1n/7r/p1p1K2p/8/P5P1/4P2P/5B1R w - - 2 24",
    "from": "b8",
    "to": "c8",
    "promotion": null,
    "san": "Rxc8+",
    "text": {
      "en": "Take the rook on c8. Their best answer is Kd7, and you are still a rook up.",
      "ar": "الرخ بياخد الرخ على c8. أحسن رد عنده Kd7، وبرضه انت كسبان الرخ على الفاضي."
    }
  },
  {
    "id": "p095",
    "level": 2,
    "theme": "queen",
    "fen": "rnbq1b1r/p2k2pQ/1ppppp2/8/4P3/PP6/2PP1PPP/RNB1KBNR w KQ - 0 8",
    "from": "h7",
    "to": "h8",
    "promotion": null,
    "san": "Qxh8",
    "text": {
      "en": "Take the rook on h8. Their best answer is Na6, and you are still a rook up.",
      "ar": "الوزير بياخد الرخ على h8. أحسن رد عنده Na6، وبرضه انت كسبان الرخ على الفاضي."
    }
  },
  {
    "id": "p096",
    "level": 2,
    "theme": "queen",
    "fen": "r3k2r/p7/1p1p1Q1b/8/4P3/8/P2P1PK1/R7 w - - 1 24",
    "from": "f6",
    "to": "h8",
    "promotion": null,
    "san": "Qxh8+",
    "text": {
      "en": "Take the rook on h8. Their best answer is Kf7, and you are still a rook up.",
      "ar": "الوزير بياخد الرخ على h8. أحسن رد عنده Kf7، وبرضه انت كسبان الرخ على الفاضي."
    }
  },
  {
    "id": "p097",
    "level": 2,
    "theme": "rook",
    "fen": "r1bqkbr1/1ppppp1p/R5pn/8/7P/1P4PN/2PPPP2/1NBQKB1R w K - 1 9",
    "from": "a6",
    "to": "a8",
    "promotion": null,
    "san": "Rxa8",
    "text": {
      "en": "Take the rook on a8. Their best answer is Bg7, and you are still a rook up.",
      "ar": "الرخ بياخد الرخ على a8. أحسن رد عنده Bg7، وبرضه انت كسبان الرخ على الفاضي."
    }
  },
  {
    "id": "p098",
    "level": 2,
    "theme": "knight",
    "fen": "rn1qkbn1/p3p1pr/1ppp4/6N1/1P3p2/2P2P2/P2PP1P1/RNBQKB2 w Qq - 0 9",
    "from": "g5",
    "to": "h7",
    "promotion": null,
    "san": "Nxh7",
    "text": {
      "en": "Take the rook on h7. Their best answer is Nd7, and you are still a rook up.",
      "ar": "الحصان بياخد الرخ على h7. أحسن رد عنده Nd7، وبرضه انت كسبان الرخ على الفاضي."
    }
  },
  {
    "id": "p099",
    "level": 2,
    "theme": "rook",
    "fen": "1B2k1nr/1p3ppp/8/4p3/r5b1/8/1PP1PP1P/RN2KBNq w Qk - 0 10",
    "from": "a1",
    "to": "a4",
    "promotion": null,
    "san": "Rxa4",
    "text": {
      "en": "Take the rook on a4. Their best answer is Bxe2, and you are still a rook up.",
      "ar": "الرخ بياخد الرخ على a4. أحسن رد عنده Bxe2، وبرضه انت كسبان الرخ على الفاضي."
    }
  },
  {
    "id": "p100",
    "level": 2,
    "theme": "bishop",
    "fen": "1nb5/3k4/8/1pp1p3/6p1/K2P3B/P3P2R/3R4 w - - 2 28",
    "from": "h3",
    "to": "g4",
    "promotion": null,
    "san": "Bxg4+",
    "text": {
      "en": "Take the pawn on g4. Their best answer is Kd8, and you are still a pawn up.",
      "ar": "الفيل بياخد البيدق على g4. أحسن رد عنده Kd8، وبرضه انت كسبان البيدق على الفاضي."
    }
  },
  {
    "id": "p101",
    "level": 2,
    "theme": "queen",
    "fen": "rQb1k1nr/pp4pp/8/5p2/8/7P/P1P1P1P1/R2KbBNR w kq - 2 10",
    "from": "b8",
    "to": "a8",
    "promotion": null,
    "san": "Qxa8",
    "text": {
      "en": "Take the rook on a8. Their best answer is Kf8, and you are still a rook up.",
      "ar": "الوزير بياخد الرخ على a8. أحسن رد عنده Kf8، وبرضه انت كسبان الرخ على الفاضي."
    }
  },
  {
    "id": "p102",
    "level": 2,
    "theme": "queen",
    "fen": "rQb1k1nr/6p1/8/p4p1p/8/7P/P1P1P1P1/R2KbBNR w kq - 0 12",
    "from": "b8",
    "to": "a8",
    "promotion": null,
    "san": "Qxa8",
    "text": {
      "en": "Take the rook on a8. Their best answer is Kf8, and you are still a rook up.",
      "ar": "الوزير بياخد الرخ على a8. أحسن رد عنده Kf8، وبرضه انت كسبان الرخ على الفاضي."
    }
  },
  {
    "id": "p103",
    "level": 2,
    "theme": "rook",
    "fen": "1nb1kbr1/3p2p1/6p1/q3p2p/8/4PP1N/3P2PP/2R1K2R w K - 0 17",
    "from": "c1",
    "to": "c8",
    "promotion": null,
    "san": "Rxc8+",
    "text": {
      "en": "Take the bishop on c8. Their best answer is Kf7, and you are still a bishop up.",
      "ar": "الرخ بياخد الفيل على c8. أحسن رد عنده Kf7، وبرضه انت كسبان الفيل على الفاضي."
    }
  },
  {
    "id": "p104",
    "level": 2,
    "theme": "rook",
    "fen": "rnb1kb1r/1p2ppp1/7n/2Rp3p/8/3PK1PP/1PP1PP2/1NBQ1BNR w kq - 0 9",
    "from": "c5",
    "to": "c8",
    "promotion": null,
    "san": "Rxc8+",
    "text": {
      "en": "Take the bishop on c8. Their best answer is Kd7, and you are still a bishop up.",
      "ar": "الرخ بياخد الفيل على c8. أحسن رد عنده Kd7، وبرضه انت كسبان الفيل على الفاضي."
    }
  },
  {
    "id": "p105",
    "level": 2,
    "theme": "rook",
    "fen": "rn2kb1r/1p2ppp1/7n/R2p3p/8/3PK1Pb/1PP1PP2/1NBQ1BNR w kq - 0 10",
    "from": "a5",
    "to": "a8",
    "promotion": null,
    "san": "Rxa8",
    "text": {
      "en": "Take the rook on a8. Their best answer is Bxf1, and you are still a rook up.",
      "ar": "الرخ بياخد الرخ على a8. أحسن رد عنده Bxf1، وبرضه انت كسبان الرخ على الفاضي."
    }
  },
  {
    "id": "p106",
    "level": 2,
    "theme": "queen",
    "fen": "1rb1k1n1/4p1p1/p7/2p5/PQ2p3/8/1PP4P/RN3K1R w - - 0 16",
    "from": "b4",
    "to": "b8",
    "promotion": null,
    "san": "Qxb8",
    "text": {
      "en": "Take the rook on b8. Their best answer is Kf8, and you are still a rook up.",
      "ar": "الوزير بياخد الرخ على b8. أحسن رد عنده Kf8، وبرضه انت كسبان الرخ على الفاضي."
    }
  },
  {
    "id": "p107",
    "level": 2,
    "theme": "rook",
    "fen": "1rb1k3/3p4/p4p2/p1p2P2/8/1R6/P1NP2P1/2B1K1N1 w - - 0 19",
    "from": "b3",
    "to": "b8",
    "promotion": null,
    "san": "Rxb8",
    "text": {
      "en": "Take the rook on b8. Their best answer is Kf8, and you are still a rook up.",
      "ar": "الرخ بياخد الرخ على b8. أحسن رد عنده Kf8، وبرضه انت كسبان الرخ على الفاضي."
    }
  },
  {
    "id": "p108",
    "level": 2,
    "theme": "pawn",
    "fen": "1r3kn1/2p5/b7/p5p1/4P3/7q/P1P3PP/3K1B1R w - - 0 20",
    "from": "g2",
    "to": "h3",
    "promotion": null,
    "san": "gxh3",
    "text": {
      "en": "Take the queen on h3. Their best answer is Bxf1, and you are still a queen up.",
      "ar": "البيدق بياخد الوزير على h3. أحسن رد عنده Bxf1، وبرضه انت كسبان الوزير على الفاضي."
    }
  },
  {
    "id": "p109",
    "level": 2,
    "theme": "rook",
    "fen": "rn1qkbr1/2p1p2p/8/pp1p1p2/5P2/1P3NR1/P1PPP3/RNBQKB2 w Qq - 2 12",
    "from": "g3",
    "to": "g8",
    "promotion": null,
    "san": "Rxg8",
    "text": {
      "en": "Take the rook on g8. Their best answer is Ra7, and you are still a rook up.",
      "ar": "الرخ بياخد الرخ على g8. أحسن رد عنده Ra7، وبرضه انت كسبان الرخ على الفاضي."
    }
  },
  {
    "id": "p110",
    "level": 2,
    "theme": "queen",
    "fen": "r1bq3Q/ppp2k1p/n2pp2p/7P/8/P7/1PP1PPP1/RN2KBN1 w Q - 1 11",
    "from": "h8",
    "to": "d8",
    "promotion": null,
    "san": "Qxd8",
    "text": {
      "en": "Take the queen on d8. Their best answer is Rb8, and you are still a queen up.",
      "ar": "الوزير بياخد الوزير على d8. أحسن رد عنده Rb8، وبرضه انت كسبان الوزير على الفاضي."
    }
  },
  {
    "id": "p111",
    "level": 2,
    "theme": "queen",
    "fen": "r1b1r3/Qpp4p/4p1pB/4kp2/PP6/N7/3NK2P/R6R w - - 1 19",
    "from": "a7",
    "to": "a8",
    "promotion": null,
    "san": "Qxa8",
    "text": {
      "en": "Take the rook on a8. Their best answer is Bd7, and you are still a rook up.",
      "ar": "الوزير بياخد الرخ على a8. أحسن رد عنده Bd7، وبرضه انت كسبان الرخ على الفاضي."
    }
  },
  {
    "id": "p112",
    "level": 2,
    "theme": "knight",
    "fen": "R1bk2n1/1ppp1p2/8/4p1N1/8/1P1PPP2/3K2P1/3Q1B2 w - - 1 17",
    "from": "g5",
    "to": "f7",
    "promotion": null,
    "san": "Nxf7+",
    "text": {
      "en": "Take the pawn on f7. Their best answer is Ke8, and you are still a pawn up.",
      "ar": "الحصان بياخد البيدق على f7. أحسن رد عنده Ke8، وبرضه انت كسبان البيدق على الفاضي."
    }
  },
  {
    "id": "p113",
    "level": 2,
    "theme": "rook",
    "fen": "r1bn3k/Rp2r3/2p1p3/4PB2/8/1P6/2P2PP1/3NK3 w - - 0 20",
    "from": "a7",
    "to": "a8",
    "promotion": null,
    "san": "Rxa8",
    "text": {
      "en": "Take the rook on a8. Their best answer is exf5, and you are still a rook up.",
      "ar": "الرخ بياخد الرخ على a8. أحسن رد عنده exf5، وبرضه انت كسبان الرخ على الفاضي."
    }
  },
  {
    "id": "p114",
    "level": 2,
    "theme": "rook",
    "fen": "r1bn3k/Rp4r1/2p5/4Pp2/1PP5/8/5PP1/3NK3 w - - 1 22",
    "from": "a7",
    "to": "a8",
    "promotion": null,
    "san": "Rxa8",
    "text": {
      "en": "Take the rook on a8. Their best answer is Rxg2, and you are still a rook up.",
      "ar": "الرخ بياخد الرخ على a8. أحسن رد عنده Rxg2، وبرضه انت كسبان الرخ على الفاضي."
    }
  },
  {
    "id": "p115",
    "level": 2,
    "theme": "rook",
    "fen": "1Rb1kbn1/6p1/4p3/2Pp1p2/8/4KP2/R3P1B1/1N1Q2N1 w - - 0 17",
    "from": "b8",
    "to": "c8",
    "promotion": null,
    "san": "Rxc8+",
    "text": {
      "en": "Take the bishop on c8. Their best answer is Kf7, and you are still a bishop up.",
      "ar": "الرخ بياخد الفيل على c8. أحسن رد عنده Kf7، وبرضه انت كسبان الفيل على الفاضي."
    }
  },
  {
    "id": "p116",
    "level": 2,
    "theme": "queen",
    "fen": "rnb1k3/p2pp2p/1p6/2Q5/8/5r2/P2PK3/RN3B2 w q - 0 16",
    "from": "c5",
    "to": "c8",
    "promotion": null,
    "san": "Qxc8+",
    "text": {
      "en": "Take the bishop on c8. Their best answer is Kf7, and you are still a bishop up.",
      "ar": "الوزير بياخد الفيل على c8. أحسن رد عنده Kf7، وبرضه انت كسبان الفيل على الفاضي."
    }
  },
  {
    "id": "p117",
    "level": 2,
    "theme": "rook",
    "fen": "rnbq2n1/p2p1kb1/4p1p1/1p6/1P6/P2P2P1/2P1NP1r/R2QKB1R w KQ - 0 15",
    "from": "h1",
    "to": "h2",
    "promotion": null,
    "san": "Rxh2",
    "text": {
      "en": "Take the rook on h2. Their best answer is Bxa1, and you are still a rook up.",
      "ar": "الرخ بياخد الرخ على h2. أحسن رد عنده Bxa1، وبرضه انت كسبان الرخ على الفاضي."
    }
  },
  {
    "id": "p118",
    "level": 2,
    "theme": "rook",
    "fen": "1n2kbRr/4p2p/1p6/1P3p2/r7/8/2PPPP2/1NBQK1N1 w k - 1 14",
    "from": "g8",
    "to": "h8",
    "promotion": null,
    "san": "Rxh8",
    "text": {
      "en": "Take the rook on h8. Their best answer is Nd7, and you are still a rook up.",
      "ar": "الرخ بياخد الرخ على h8. أحسن رد عنده Nd7، وبرضه انت كسبان الرخ على الفاضي."
    }
  },
  {
    "id": "p119",
    "level": 2,
    "theme": "pawn",
    "fen": "r1bqkbn1/2p1ppp1/p7/np2p3/1P6/2P4N/P2BKP1P/R2Q1B1R w q - 0 12",
    "from": "b4",
    "to": "a5",
    "promotion": null,
    "san": "bxa5",
    "text": {
      "en": "Take the knight on a5. Their best answer is Bxh3, and you are still a knight up.",
      "ar": "البيدق بياخد الحصان على a5. أحسن رد عنده Bxh3، وبرضه انت كسبان الحصان على الفاضي."
    }
  },
  {
    "id": "p120",
    "level": 2,
    "theme": "rook",
    "fen": "1rb3n1/2pk2p1/p7/5p2/1Rp5/2P4N/P4P1P/4K2R w - - 1 20",
    "from": "b4",
    "to": "b8",
    "promotion": null,
    "san": "Rxb8",
    "text": {
      "en": "Take the rook on b8. Their best answer is Bb7, and you are still a rook up.",
      "ar": "الرخ بياخد الرخ على b8. أحسن رد عنده Bb7، وبرضه انت كسبان الرخ على الفاضي."
    }
  },
  {
    "id": "p121",
    "level": 2,
    "theme": "rook",
    "fen": "1rb1kr2/ppnp1p1p/7P/6P1/8/1PR3P1/P3P3/4KBNR w K - 1 15",
    "from": "c3",
    "to": "c7",
    "promotion": null,
    "san": "Rxc7",
    "text": {
      "en": "Take the knight on c7. Their best answer is Ra8, and you are still a knight up.",
      "ar": "الرخ بياخد الحصان على c7. أحسن رد عنده Ra8، وبرضه انت كسبان الحصان على الفاضي."
    }
  },
  {
    "id": "p122",
    "level": 2,
    "theme": "rook",
    "fen": "1rb1k3/pR1p1p1p/7P/6r1/8/1P4P1/P3P3/4KBNR w K - 0 17",
    "from": "b7",
    "to": "b8",
    "promotion": null,
    "san": "Rxb8",
    "text": {
      "en": "Take the rook on b8. Their best answer is Rxg3, and you are still a rook up.",
      "ar": "الرخ بياخد الرخ على b8. أحسن رد عنده Rxg3، وبرضه انت كسبان الرخ على الفاضي."
    }
  },
  {
    "id": "p123",
    "level": 2,
    "theme": "queen",
    "fen": "r2k1bnr/p4ppp/2Q5/8/3ppP2/P7/1P4PP/RNB1K1NR w KQ - 1 13",
    "from": "c6",
    "to": "a8",
    "promotion": null,
    "san": "Qxa8+",
    "text": {
      "en": "Take the rook on a8. Their best answer is Ke7, and you are still a rook up.",
      "ar": "الوزير بياخد الرخ على a8. أحسن رد عنده Ke7، وبرضه انت كسبان الرخ على الفاضي."
    }
  },
  {
    "id": "p124",
    "level": 2,
    "theme": "rook",
    "fen": "r4b1r/4n1k1/8/1pp1p3/4P3/RPN5/6PP/1N1K4 w - - 0 21",
    "from": "a3",
    "to": "a8",
    "promotion": null,
    "san": "Rxa8",
    "text": {
      "en": "Take the rook on a8. Their best answer is Rxh2, and you are still a rook up.",
      "ar": "الرخ بياخد الرخ على a8. أحسن رد عنده Rxh2، وبرضه انت كسبان الرخ على الفاضي."
    }
  },
  {
    "id": "p125",
    "level": 2,
    "theme": "knight",
    "fen": "1nbq1bnr/rp1pp1p1/pp2kp1p/1N6/1P6/3PP3/P1P2PPP/R2QKBNR w KQ - 0 8",
    "from": "b5",
    "to": "a7",
    "promotion": null,
    "san": "Nxa7",
    "text": {
      "en": "Take the rook on a7. Their best answer is Nc6, and you are still a rook up.",
      "ar": "الحصان بياخد الرخ على a7. أحسن رد عنده Nc6، وبرضه انت كسبان الرخ على الفاضي."
    }
  },
  {
    "id": "p126",
    "level": 2,
    "theme": "queen",
    "fen": "1n1qkbnr/rpp1pppp/Q7/3p4/3P4/P1P2P2/1P2P3/RNB1KbNR w KQk - 0 8",
    "from": "a6",
    "to": "a7",
    "promotion": null,
    "san": "Qxa7",
    "text": {
      "en": "Take the rook on a7. Their best answer is Bxe2, and you are still a rook up.",
      "ar": "الوزير بياخد الرخ على a7. أحسن رد عنده Bxe2، وبرضه انت كسبان الرخ على الفاضي."
    }
  },
  {
    "id": "p127",
    "level": 2,
    "theme": "bishop",
    "fen": "1nb2bn1/4k1pr/1P2pp2/3p4/8/r7/3PPPP1/1RBQKBN1 w - - 0 14",
    "from": "c1",
    "to": "a3",
    "promotion": null,
    "san": "Bxa3+",
    "text": {
      "en": "Take the rook on a3. Their best answer is Kd8, and you are still a rook up.",
      "ar": "الفيل بياخد الرخ على a3. أحسن رد عنده Kd8، وبرضه انت كسبان الرخ على الفاضي."
    }
  },
  {
    "id": "p128",
    "level": 2,
    "theme": "rook",
    "fen": "rnb1k1nR/1p2b1p1/p1p1pp2/3p4/8/1P3P2/PBPPP1P1/RN1QKBN1 w Qq - 0 8",
    "from": "h8",
    "to": "g8",
    "promotion": null,
    "san": "Rxg8+",
    "text": {
      "en": "Take the knight on g8. Their best answer is Kf7, and you are still a knight up.",
      "ar": "الرخ بياخد الحصان على g8. أحسن رد عنده Kf7، وبرضه انت كسبان الحصان على الفاضي."
    }
  },
  {
    "id": "p129",
    "level": 2,
    "theme": "rook",
    "fen": "rnb1k1nR/1p4p1/p3pb2/2pp4/8/1P2PP2/P1PP2P1/RN1QKBN1 w Qq - 0 10",
    "from": "h8",
    "to": "g8",
    "promotion": null,
    "san": "Rxg8+",
    "text": {
      "en": "Take the knight on g8. Their best answer is Kf7, and you are still a knight up.",
      "ar": "الرخ بياخد الحصان على g8. أحسن رد عنده Kf7، وبرضه انت كسبان الحصان على الفاضي."
    }
  },
  {
    "id": "p130",
    "level": 2,
    "theme": "rook",
    "fen": "Rn1k1b1r/1pp2ppp/7n/4N3/8/8/1PPP2PP/1NBQKB1R w K - 1 9",
    "from": "a8",
    "to": "b8",
    "promotion": null,
    "san": "Rxb8+",
    "text": {
      "en": "Take the knight on b8. Their best answer is Ke7, and you are still a knight up.",
      "ar": "الرخ بياخد الحصان على b8. أحسن رد عنده Ke7، وبرضه انت كسبان الحصان على الفاضي."
    }
  },
  {
    "id": "p131",
    "level": 2,
    "theme": "queen",
    "fen": "r3kb2/2p1ppp1/nQ2b3/3P4/R2nP3/5N2/1P1P1K1R/1NB5 w - - 3 17",
    "from": "b6",
    "to": "d4",
    "promotion": null,
    "san": "Qxd4",
    "text": {
      "en": "Take the knight on d4. Their best answer is Bxd5, and you are still a knight up.",
      "ar": "الوزير بياخد الحصان على d4. أحسن رد عنده Bxd5، وبرضه انت كسبان الحصان على الفاضي."
    }
  },
  {
    "id": "p132",
    "level": 2,
    "theme": "queen",
    "fen": "r3kb2/2p1ppp1/Q7/3P4/R3P3/5n1b/1P1P1K2/1NB5 w - - 0 19",
    "from": "a6",
    "to": "a8",
    "promotion": null,
    "san": "Qxa8+",
    "text": {
      "en": "Take the rook on a8. Their best answer is Kd7, and you are still a rook up.",
      "ar": "الوزير بياخد الرخ على a8. أحسن رد عنده Kd7، وبرضه انت كسبان الرخ على الفاضي."
    }
  },
  {
    "id": "p133",
    "level": 2,
    "theme": "pawn",
    "fen": "Q1bk1b2/2p1ppp1/8/3P4/RP2P3/5n2/3P1K2/1NB5 w - - 1 21",
    "from": "f2",
    "to": "f3",
    "promotion": null,
    "san": "Kxf3",
    "text": {
      "en": "Take the knight on f3. Their best answer is Ke8, and you are still a knight up.",
      "ar": "الملك بياخد الحصان على f3. أحسن رد عنده Ke8، وبرضه انت كسبان الحصان على الفاضي."
    }
  },
  {
    "id": "p134",
    "level": 2,
    "theme": "rook",
    "fen": "rnb1k1r1/Rp1p1ppp/2pb1n2/8/8/1P2P1P1/2PP1P1P/1N1QKBNR w Kq - 1 8",
    "from": "a7",
    "to": "a8",
    "promotion": null,
    "san": "Rxa8",
    "text": {
      "en": "Take the rook on a8. Their best answer is Bxg3, and you are still a rook up.",
      "ar": "الرخ بياخد الرخ على a8. أحسن رد عنده Bxg3، وبرضه انت كسبان الرخ على الفاضي."
    }
  },
  {
    "id": "p135",
    "level": 2,
    "theme": "rook",
    "fen": "1nb1k1r1/1R1p1ppp/r1p2n2/8/8/1P2P1P1/2PP3P/1N1QKBNR w K - 1 10",
    "from": "b7",
    "to": "b8",
    "promotion": null,
    "san": "Rxb8",
    "text": {
      "en": "Take the knight on b8. Their best answer is Kf8, and you are still a knight up.",
      "ar": "الرخ بياخد الحصان على b8. أحسن رد عنده Kf8، وبرضه انت كسبان الحصان على الفاضي."
    }
  },
  {
    "id": "p136",
    "level": 2,
    "theme": "rook",
    "fen": "1nb1k1r1/1R1p1ppp/r1p5/8/6n1/1P2P1P1/2PPK2P/1N1Q1BNR w - - 3 11",
    "from": "b7",
    "to": "b8",
    "promotion": null,
    "san": "Rxb8",
    "text": {
      "en": "Take the knight on b8. Their best answer is Nxh2, and you are still a knight up.",
      "ar": "الرخ بياخد الحصان على b8. أحسن رد عنده Nxh2، وبرضه انت كسبان الحصان على الفاضي."
    }
  },
  {
    "id": "p137",
    "level": 2,
    "theme": "queen",
    "fen": "rQ1qkb1r/p3ppp1/1p5n/2pp3p/8/P2PP3/1PP2PbP/RNB1KB1R w KQkq - 0 8",
    "from": "b8",
    "to": "d8",
    "promotion": null,
    "san": "Qxd8+",
    "text": {
      "en": "Take the queen on d8. Their best answer is Rxd8, and you are still a queen up.",
      "ar": "الوزير بياخد الوزير على d8. أحسن رد عنده Rxd8، وبرضه انت كسبان الوزير على الفاضي."
    }
  },
  {
    "id": "p138",
    "level": 2,
    "theme": "rook",
    "fen": "1nb1k1r1/1p2b3/B5p1/3p4/3N3P/P7/1P3PP1/2R1K2R w K - 0 20",
    "from": "c1",
    "to": "c8",
    "promotion": null,
    "san": "Rxc8+",
    "text": {
      "en": "Take the bishop on c8. Their best answer is Kf7, and you are still a bishop up.",
      "ar": "الرخ بياخد الفيل على c8. أحسن رد عنده Kf7، وبرضه انت كسبان الفيل على الفاضي."
    }
  },
  {
    "id": "p139",
    "level": 2,
    "theme": "knight",
    "fen": "r1b1kbnr/pp2pp2/n1p4p/6pQ/8/1P1pP1Pq/P4P1P/RNB1K1NR w KQkq - 0 10",
    "from": "g1",
    "to": "h3",
    "promotion": null,
    "san": "Nxh3",
    "text": {
      "en": "Take the queen on h3. Their best answer is Bxh3, and you are still a queen up.",
      "ar": "الحصان بياخد الوزير على h3. أحسن رد عنده Bxh3، وبرضه انت كسبان الوزير على الفاضي."
    }
  },
  {
    "id": "p140",
    "level": 2,
    "theme": "pawn",
    "fen": "r1b4R/1p1kB3/8/p4p2/2q5/3PK3/4B1P1/6N1 w - - 0 21",
    "from": "d3",
    "to": "c4",
    "promotion": null,
    "san": "dxc4",
    "text": {
      "en": "Take the queen on c4. Their best answer is Kxe7, and you are still a queen up.",
      "ar": "البيدق بياخد الوزير على c4. أحسن رد عنده Kxe7، وبرضه انت كسبان الوزير على الفاضي."
    }
  },
  {
    "id": "p141",
    "level": 2,
    "theme": "queen",
    "fen": "r5nQ/ppk1b1p1/n7/2p1N3/8/4P3/PPPP1P1P/R1B1K2b w Q - 1 15",
    "from": "h8",
    "to": "g7",
    "promotion": null,
    "san": "Qxg7",
    "text": {
      "en": "Take the pawn on g7. Their best answer is Rb8, and you are still a pawn up.",
      "ar": "الوزير بياخد البيدق على g7. أحسن رد عنده Rb8، وبرضه انت كسبان البيدق على الفاضي."
    }
  },
  {
    "id": "p142",
    "level": 2,
    "theme": "queen",
    "fen": "r1bqk1nr/ppp4p/3pp3/5pp1/3Q4/1P6/P1P1PPPP/RN2KBNR w KQkq - 0 9",
    "from": "d4",
    "to": "h8",
    "promotion": null,
    "san": "Qxh8",
    "text": {
      "en": "Take the rook on h8. Their best answer is Rb8, and you are still a rook up.",
      "ar": "الوزير بياخد الرخ على h8. أحسن رد عنده Rb8، وبرضه انت كسبان الرخ على الفاضي."
    }
  },
  {
    "id": "p143",
    "level": 2,
    "theme": "bishop",
    "fen": "1q1k1bnr/2p1p1p1/6p1/4p2P/4P3/1N6/1BP2PPR/1N2K3 w - - 0 16",
    "from": "b2",
    "to": "e5",
    "promotion": null,
    "san": "Bxe5",
    "text": {
      "en": "Take the pawn on e5. Their best answer is Qxb3, and you are still a pawn up.",
      "ar": "الفيل بياخد البيدق على e5. أحسن رد عنده Qxb3، وبرضه انت كسبان البيدق على الفاضي."
    }
  },
  {
    "id": "p144",
    "level": 2,
    "theme": "queen",
    "fen": "1nR2b2/3p1k2/1p5p/8/3P3P/4K3/PP6/3Q3r w - - 2 21",
    "from": "d1",
    "to": "h1",
    "promotion": null,
    "san": "Qxh1",
    "text": {
      "en": "Take the rook on h1. Their best answer is Nc6, and you are still a rook up.",
      "ar": "الوزير بياخد الرخ على h1. أحسن رد عنده Nc6، وبرضه انت كسبان الرخ على الفاضي."
    }
  },
  {
    "id": "p145",
    "level": 2,
    "theme": "pawn",
    "fen": "1nbqk2r/2pp2p1/r3pppn/p7/2P5/5Bb1/PP1PPP1P/RNBQK2R w KQk - 0 9",
    "from": "h2",
    "to": "g3",
    "promotion": null,
    "san": "hxg3",
    "text": {
      "en": "Take the bishop on g3. Their best answer is Nc6, and you are still a bishop up.",
      "ar": "البيدق بياخد الفيل على g3. أحسن رد عنده Nc6، وبرضه انت كسبان الفيل على الفاضي."
    }
  },
  {
    "id": "p146",
    "level": 2,
    "theme": "rook",
    "fen": "rn1qk1nr/4bppR/3p4/pP6/3p4/8/1PPPPP2/1RBQ1K2 w - a6 0 13",
    "from": "h7",
    "to": "h8",
    "promotion": null,
    "san": "Rxh8",
    "text": {
      "en": "Take the rook on h8. Their best answer is Ra7, and you are still a rook up.",
      "ar": "الرخ بياخد الرخ على h8. أحسن رد عنده Ra7، وبرضه انت كسبان الرخ على الفاضي."
    }
  },
  {
    "id": "p147",
    "level": 2,
    "theme": "rook",
    "fen": "rnq1k1nr/4bppR/P2p4/8/3p4/8/1PPPPP2/1RBQ1K2 w - - 1 14",
    "from": "h7",
    "to": "h8",
    "promotion": null,
    "san": "Rxh8",
    "text": {
      "en": "Take the rook on h8. Their best answer is Rxa6, and you are still a rook up.",
      "ar": "الرخ بياخد الرخ على h8. أحسن رد عنده Rxa6، وبرضه انت كسبان الرخ على الفاضي."
    }
  },
  {
    "id": "p148",
    "level": 2,
    "theme": "bishop",
    "fen": "r1b1kb2/pp2pprp/5n1n/2p4p/1B3P2/7N/PPP1PKP1/R2Q1BR1 w q - 0 12",
    "from": "b4",
    "to": "c5",
    "promotion": null,
    "san": "Bxc5",
    "text": {
      "en": "Take the pawn on c5. Their best answer is Bxh3, and you are still a pawn up.",
      "ar": "الفيل بياخد البيدق على c5. أحسن رد عنده Bxh3، وبرضه انت كسبان البيدق على الفاضي."
    }
  },
  {
    "id": "p149",
    "level": 2,
    "theme": "queen",
    "fen": "1B2kbr1/1p2pp1p/5n2/7p/5P2/8/PPnQPK2/R4BR1 w - - 0 19",
    "from": "d2",
    "to": "c2",
    "promotion": null,
    "san": "Qxc2",
    "text": {
      "en": "Take the knight on c2. Their best answer is Rxg1, and you are still a knight up.",
      "ar": "الوزير بياخد الحصان على c2. أحسن رد عنده Rxg1، وبرضه انت كسبان الحصان على الفاضي."
    }
  },
  {
    "id": "p150",
    "level": 2,
    "theme": "queen",
    "fen": "5bn1/1b1kp1p1/2n5/ppp5/8/P1P2K2/1P1PQP2/RNB4R w - - 2 16",
    "from": "e2",
    "to": "b5",
    "promotion": null,
    "san": "Qxb5",
    "text": {
      "en": "Take the pawn on b5. Their best answer is Nh6, and you are still a pawn up.",
      "ar": "الوزير بياخد البيدق على b5. أحسن رد عنده Nh6، وبرضه انت كسبان البيدق على الفاضي."
    }
  },
  {
    "id": "p151",
    "level": 2,
    "theme": "queen",
    "fen": "rnb1k1nr/2pp4/7p/p1P3p1/R2Q2P1/8/3NP2P/2B1KBNR w Kkq - 0 13",
    "from": "d4",
    "to": "h8",
    "promotion": null,
    "san": "Qxh8",
    "text": {
      "en": "Take the rook on h8. Their best answer is Ra7, and you are still a rook up.",
      "ar": "الوزير بياخد الرخ على h8. أحسن رد عنده Ra7، وبرضه انت كسبان الرخ على الفاضي."
    }
  },
  {
    "id": "p152",
    "level": 2,
    "theme": "queen",
    "fen": "rnb1k2r/2ppn3/7p/p1P1Q1p1/R5P1/8/3NP2P/2B1KBNR w Kkq - 2 14",
    "from": "e5",
    "to": "h8",
    "promotion": null,
    "san": "Qxh8+",
    "text": {
      "en": "Take the rook on h8. Their best answer is Kf7, and you are still a rook up.",
      "ar": "الوزير بياخد الرخ على h8. أحسن رد عنده Kf7، وبرضه انت كسبان الرخ على الفاضي."
    }
  },
  {
    "id": "p153",
    "level": 2,
    "theme": "rook",
    "fen": "4kb2/2pbpp2/1q6/3r2R1/8/P3P3/5P2/RN2KBN1 w Q - 0 18",
    "from": "g5",
    "to": "d5",
    "promotion": null,
    "san": "Rxd5",
    "text": {
      "en": "Take the rook on d5. Their best answer is Qxe3+, and you are still a rook up.",
      "ar": "الرخ بياخد الرخ على d5. أحسن رد عنده Qxe3+، وبرضه انت كسبان الرخ على الفاضي."
    }
  },
  {
    "id": "p154",
    "level": 2,
    "theme": "queen",
    "fen": "rn2k2r/p2b2Q1/4p3/7p/P4P2/7P/8/4KB1R w K - 1 19",
    "from": "g7",
    "to": "h8",
    "promotion": null,
    "san": "Qxh8+",
    "text": {
      "en": "Take the rook on h8. Their best answer is Kf7, and you are still a rook up.",
      "ar": "الوزير بياخد الرخ على h8. أحسن رد عنده Kf7، وبرضه انت كسبان الرخ على الفاضي."
    }
  },
  {
    "id": "p155",
    "level": 2,
    "theme": "rook",
    "fen": "r2qkbnr/3n1ppR/pp6/3pp3/1P3P2/8/P1PPP1P1/R1BQKBN1 w Qkq - 0 9",
    "from": "h7",
    "to": "h8",
    "promotion": null,
    "san": "Rxh8",
    "text": {
      "en": "Take the rook on h8. Their best answer is Bxb4, and you are still a rook up.",
      "ar": "الرخ بياخد الرخ على h8. أحسن رد عنده Bxb4، وبرضه انت كسبان الرخ على الفاضي."
    }
  },
  {
    "id": "p156",
    "level": 2,
    "theme": "bishop",
    "fen": "7r/p3k2p/p6n/6p1/4P3/P1PK2P1/R7/2B5 w - - 4 27",
    "from": "c1",
    "to": "g5",
    "promotion": null,
    "san": "Bxg5+",
    "text": {
      "en": "Take the pawn on g5. Their best answer is Ke8, and you are still a pawn up.",
      "ar": "الفيل بياخد البيدق على g5. أحسن رد عنده Ke8، وبرضه انت كسبان البيدق على الفاضي."
    }
  },
  {
    "id": "p157",
    "level": 2,
    "theme": "bishop",
    "fen": "rnb1k3/2pp3R/p5n1/8/4p3/P2B4/P1P5/RN2K3 w q - 0 22",
    "from": "d3",
    "to": "e4",
    "promotion": null,
    "san": "Bxe4",
    "text": {
      "en": "Take the pawn on e4. Their best answer is Ra7, and you are still a pawn up.",
      "ar": "الفيل بياخد البيدق على e4. أحسن رد عنده Ra7، وبرضه انت كسبان البيدق على الفاضي."
    }
  },
  {
    "id": "p158",
    "level": 2,
    "theme": "queen",
    "fen": "3rkb2/p4p2/bp1p4/8/4P3/8/PPPKN1r1/RNB2Q2 w - - 2 15",
    "from": "f1",
    "to": "g2",
    "promotion": null,
    "san": "Qxg2",
    "text": {
      "en": "Take the rook on g2. Their best answer is Bxe2, and you are still a rook up.",
      "ar": "الوزير بياخد الرخ على g2. أحسن رد عنده Bxe2، وبرضه انت كسبان الرخ على الفاضي."
    }
  },
  {
    "id": "p159",
    "level": 2,
    "theme": "bishop",
    "fen": "2bqkb1r/1pppppp1/2n2n1p/8/3r1P2/P5P1/1BP1P2P/RN1QKBNR w KQk - 0 8",
    "from": "b2",
    "to": "d4",
    "promotion": null,
    "san": "Bxd4",
    "text": {
      "en": "Take the rook on d4. Their best answer is Nxd4, and you are still a rook up.",
      "ar": "الفيل بياخد الرخ على d4. أحسن رد عنده Nxd4، وبرضه انت كسبان الرخ على الفاضي."
    }
  },
  {
    "id": "p160",
    "level": 2,
    "theme": "rook",
    "fen": "3k3r/2p2p2/5P1p/nB3P2/8/b5P1/2P4P/RN2K1NR w KQ - 0 17",
    "from": "a1",
    "to": "a3",
    "promotion": null,
    "san": "Rxa3",
    "text": {
      "en": "Take the bishop on a3. Their best answer is Kc8, and you are still a bishop up.",
      "ar": "الرخ بياخد الفيل على a3. أحسن رد عنده Kc8، وبرضه انت كسبان الفيل على الفاضي."
    }
  },
  {
    "id": "p161",
    "level": 2,
    "theme": "rook",
    "fen": "rn3b1r/pppkpp1R/1n6/6p1/8/N4NP1/2PBPK2/5B2 w - - 0 14",
    "from": "h7",
    "to": "h8",
    "promotion": null,
    "san": "Rxh8",
    "text": {
      "en": "Take the rook on h8. Their best answer is Nc6, and you are still a rook up.",
      "ar": "الرخ بياخد الرخ على h8. أحسن رد عنده Nc6، وبرضه انت كسبان الرخ على الفاضي."
    }
  },
  {
    "id": "p162",
    "level": 2,
    "theme": "knight",
    "fen": "rn2kb1r/p2pp1pp/1p5n/5N2/1P6/8/PB1PPP2/R3KBq1 w Qkq - 0 11",
    "from": "f5",
    "to": "h6",
    "promotion": null,
    "san": "Nxh6",
    "text": {
      "en": "Take the knight on h6. Their best answer is gxh6, and you are still a knight up.",
      "ar": "الحصان بياخد الحصان على h6. أحسن رد عنده gxh6، وبرضه انت كسبان الحصان على الفاضي."
    }
  },
  {
    "id": "p163",
    "level": 2,
    "theme": "queen",
    "fen": "1Qb1k1n1/4p1p1/p7/2p5/P7/4p3/1PP4P/RN3K1R w - - 0 17",
    "from": "b8",
    "to": "c8",
    "promotion": null,
    "san": "Qxc8+",
    "text": {
      "en": "Take the bishop on c8. Their best answer is Kf7, and you are still a bishop up.",
      "ar": "الوزير بياخد الفيل على c8. أحسن رد عنده Kf7، وبرضه انت كسبان الفيل على الفاضي."
    }
  },
  {
    "id": "p164",
    "level": 2,
    "theme": "queen",
    "fen": "1n4nr/3k2pB/8/p2q2B1/8/7P/PP6/R2Q1K2 w - - 3 19",
    "from": "d1",
    "to": "d5",
    "promotion": null,
    "san": "Qxd5+",
    "text": {
      "en": "Take the queen on d5. Their best answer is Kc8, and you are still a queen up.",
      "ar": "الوزير بياخد الوزير على d5. أحسن رد عنده Kc8، وبرضه انت كسبان الوزير على الفاضي."
    }
  },
  {
    "id": "p165",
    "level": 2,
    "theme": "rook",
    "fen": "rn2kb1r/ppp1pppR/5n2/8/2pQ1P2/8/PP2P3/RNB1KBN1 w Qkq - 1 10",
    "from": "h7",
    "to": "h8",
    "promotion": null,
    "san": "Rxh8",
    "text": {
      "en": "Take the rook on h8. Their best answer is Nbd7, and you are still a rook up.",
      "ar": "الرخ بياخد الرخ على h8. أحسن رد عنده Nbd7، وبرضه انت كسبان الرخ على الفاضي."
    }
  },
  {
    "id": "p166",
    "level": 2,
    "theme": "rook",
    "fen": "r1bqk1nr/p2p1ppR/np6/2p1b3/PP4P1/3PP3/2P5/RNBQKB2 w Qkq - 0 10",
    "from": "h7",
    "to": "h8",
    "promotion": null,
    "san": "Rxh8",
    "text": {
      "en": "Take the rook on h8. Their best answer is Nxb4, and you are still a rook up.",
      "ar": "الرخ بياخد الرخ على h8. أحسن رد عنده Nxb4، وبرضه انت كسبان الرخ على الفاضي."
    }
  },
  {
    "id": "p167",
    "level": 2,
    "theme": "queen",
    "fen": "1n1qkbnr/2p4p/3p2p1/1R6/3ppB2/7P/2Q1KP2/5BNR w k - 0 14",
    "from": "c2",
    "to": "e4",
    "promotion": null,
    "san": "Qxe4+",
    "text": {
      "en": "Take the pawn on e4. Their best answer is Qe7, and you are still a pawn up.",
      "ar": "الوزير بياخد البيدق على e4. أحسن رد عنده Qe7، وبرضه انت كسبان البيدق على الفاضي."
    }
  },
  {
    "id": "p168",
    "level": 2,
    "theme": "queen",
    "fen": "1n1qk1nr/2p4p/3b2p1/1R6/3pp3/7P/2Q1KP2/5BNR w k - 0 15",
    "from": "c2",
    "to": "e4",
    "promotion": null,
    "san": "Qxe4+",
    "text": {
      "en": "Take the pawn on e4. Their best answer is Qe7, and you are still a pawn up.",
      "ar": "الوزير بياخد البيدق على e4. أحسن رد عنده Qe7، وبرضه انت كسبان البيدق على الفاضي."
    }
  },
  {
    "id": "p169",
    "level": 2,
    "theme": "queen",
    "fen": "1n2k1nr/2p1q2p/6p1/8/1b1pQ3/7P/1R2KP2/5BNR w k - 1 17",
    "from": "e4",
    "to": "e7",
    "promotion": null,
    "san": "Qxe7+",
    "text": {
      "en": "Take the queen on e7. Their best answer is Kxe7, and you are still a queen up.",
      "ar": "الوزير بياخد الوزير على e7. أحسن رد عنده Kxe7، وبرضه انت كسبان الوزير على الفاضي."
    }
  },
  {
    "id": "p170",
    "level": 2,
    "theme": "rook",
    "fen": "1n4nr/2p5/5kpp/8/1R1p4/7P/5P2/3K1BNR w - - 0 20",
    "from": "b4",
    "to": "b8",
    "promotion": null,
    "san": "Rxb8",
    "text": {
      "en": "Take the knight on b8. Their best answer is Ne7, and you are still a knight up.",
      "ar": "الرخ بياخد الحصان على b8. أحسن رد عنده Ne7، وبرضه انت كسبان الحصان على الفاضي."
    }
  },
  {
    "id": "p171",
    "level": 2,
    "theme": "rook",
    "fen": "1n4nr/8/5kpp/2p5/1R1p4/3B3P/5P2/3K2NR w - - 0 21",
    "from": "b4",
    "to": "b8",
    "promotion": null,
    "san": "Rxb8",
    "text": {
      "en": "Take the knight on b8. Their best answer is Ne7, and you are still a knight up.",
      "ar": "الرخ بياخد الحصان على b8. أحسن رد عنده Ne7، وبرضه انت كسبان الحصان على الفاضي."
    }
  },
  {
    "id": "p172",
    "level": 2,
    "theme": "bishop",
    "fen": "6r1/p2b1k1p/p1B1p2P/7P/8/P1N5/3KPP2/R5N1 w - - 1 23",
    "from": "c6",
    "to": "d7",
    "promotion": null,
    "san": "Bxd7",
    "text": {
      "en": "Take the bishop on d7. Their best answer is Rxg1, and you are still a bishop up.",
      "ar": "الفيل بياخد الفيل على d7. أحسن رد عنده Rxg1، وبرضه انت كسبان الفيل على الفاضي."
    }
  },
  {
    "id": "p173",
    "level": 2,
    "theme": "queen",
    "fen": "rnbk3r/pp3p1p/3p1p1b/2Q5/1P1P2P1/5P2/P1P1N2P/RN2KB1R w KQ - 0 11",
    "from": "c5",
    "to": "d6",
    "promotion": null,
    "san": "Qxd6+",
    "text": {
      "en": "Take the pawn on d6. Their best answer is Nd7, and you are still a pawn up.",
      "ar": "الوزير بياخد البيدق على d6. أحسن رد عنده Nd7، وبرضه انت كسبان البيدق على الفاضي."
    }
  },
  {
    "id": "p174",
    "level": 2,
    "theme": "bishop",
    "fen": "r1b2k1r/ppp2p1p/4p1pn/8/PP6/5N2/2q1PK1P/RNBQ3R w - - 0 13",
    "from": "c1",
    "to": "h6",
    "promotion": null,
    "san": "Bxh6+",
    "text": {
      "en": "Take the knight on h6. Their best answer is Kg8, and you are still a knight up.",
      "ar": "الفيل بياخد الحصان على h6. أحسن رد عنده Kg8، وبرضه انت كسبان الحصان على الفاضي."
    }
  },
  {
    "id": "p175",
    "level": 2,
    "theme": "rook",
    "fen": "rnb1k1n1/Rppp1p2/8/4p1p1/8/1P1PPP2/2PK2P1/3Q1BN1 w q - 0 13",
    "from": "a7",
    "to": "a8",
    "promotion": null,
    "san": "Rxa8",
    "text": {
      "en": "Take the rook on a8. Their best answer is Nc6, and you are still a rook up.",
      "ar": "الرخ بياخد الرخ على a8. أحسن رد عنده Nc6، وبرضه انت كسبان الرخ على الفاضي."
    }
  },
  {
    "id": "p176",
    "level": 2,
    "theme": "rook",
    "fen": "R1b1k1n1/1ppp1p2/n7/4p1p1/8/1P1PPP2/2PK2P1/3Q1BN1 w - - 1 14",
    "from": "a8",
    "to": "c8",
    "promotion": null,
    "san": "Rxc8+",
    "text": {
      "en": "Take the bishop on c8. Their best answer is Ke7, and you are still a bishop up.",
      "ar": "الرخ بياخد الفيل على c8. أحسن رد عنده Ke7، وبرضه انت كسبان الفيل على الفاضي."
    }
  },
  {
    "id": "p177",
    "level": 2,
    "theme": "rook",
    "fen": "R1b1k1n1/1ppp1p2/8/2n1p1p1/8/1P1PPP1N/2PK2P1/3Q1B2 w - - 3 15",
    "from": "a8",
    "to": "c8",
    "promotion": null,
    "san": "Rxc8+",
    "text": {
      "en": "Take the bishop on c8. Their best answer is Ke7, and you are still a bishop up.",
      "ar": "الرخ بياخد الفيل على c8. أحسن رد عنده Ke7، وبرضه انت كسبان الفيل على الفاضي."
    }
  },
  {
    "id": "p178",
    "level": 2,
    "theme": "queen",
    "fen": "1n4nr/5pk1/3Q3p/q1p5/8/6P1/1P2P1KP/5BNR w - - 1 19",
    "from": "d6",
    "to": "b8",
    "promotion": null,
    "san": "Qxb8",
    "text": {
      "en": "Take the knight on b8. Their best answer is Nf6, and you are still a knight up.",
      "ar": "الوزير بياخد الحصان على b8. أحسن رد عنده Nf6، وبرضه انت كسبان الحصان على الفاضي."
    }
  },
  {
    "id": "p179",
    "level": 2,
    "theme": "queen",
    "fen": "rnbq2nr/pp1p1k1p/4ppp1/2p4Q/2B5/1PP1P3/P2K1PPP/R5NR w - - 0 9",
    "from": "h5",
    "to": "c5",
    "promotion": null,
    "san": "Qxc5",
    "text": {
      "en": "Take the pawn on c5. Their best answer is Nc6, and you are still a pawn up.",
      "ar": "الوزير بياخد البيدق على c5. أحسن رد عنده Nc6، وبرضه انت كسبان البيدق على الفاضي."
    }
  },
  {
    "id": "p180",
    "level": 2,
    "theme": "bishop",
    "fen": "rnbq2nr/pp1p1k1p/5pp1/2pp4/2B5/1PP1P3/P2K1PPP/R5NR w - - 0 10",
    "from": "c4",
    "to": "d5",
    "promotion": null,
    "san": "Bxd5+",
    "text": {
      "en": "Take the pawn on d5. Their best answer is Ke8, and you are still a pawn up.",
      "ar": "الفيل بياخد البيدق على d5. أحسن رد عنده Ke8، وبرضه انت كسبان البيدق على الفاضي."
    }
  },
  {
    "id": "p181",
    "level": 2,
    "theme": "queen",
    "fen": "B1b1k2r/p1ppn1pp/n7/1p2p3/7P/P6N/P1PPPP1P/RQ2K2R w KQ - 0 11",
    "from": "b1",
    "to": "b5",
    "promotion": null,
    "san": "Qxb5",
    "text": {
      "en": "Take the pawn on b5. Their best answer is Bb7, and you are still a pawn up.",
      "ar": "الوزير بياخد البيدق على b5. أحسن رد عنده Bb7، وبرضه انت كسبان البيدق على الفاضي."
    }
  },
  {
    "id": "p182",
    "level": 2,
    "theme": "bishop",
    "fen": "4kbn1/p1p1p1pr/1pn4p/3Bp3/4K3/8/PP2NP2/r6R w - - 0 18",
    "from": "d5",
    "to": "c6",
    "promotion": null,
    "san": "Bxc6+",
    "text": {
      "en": "Take the knight on c6. Their best answer is Kf7, and you are still a knight up.",
      "ar": "الفيل بياخد الحصان على c6. أحسن رد عنده Kf7، وبرضه انت كسبان الحصان على الفاضي."
    }
  },
  {
    "id": "p183",
    "level": 2,
    "theme": "rook",
    "fen": "RRb1k1n1/6p1/8/3pK3/5p2/5P2/4P1B1/1N4b1 w - - 0 21",
    "from": "b8",
    "to": "c8",
    "promotion": null,
    "san": "Rxc8+",
    "text": {
      "en": "Take the bishop on c8. Their best answer is Kf7, and you are still a bishop up.",
      "ar": "الرخ بياخد الفيل على c8. أحسن رد عنده Kf7، وبرضه انت كسبان الفيل على الفاضي."
    }
  },
  {
    "id": "p184",
    "level": 2,
    "theme": "queen",
    "fen": "rn1k1b1r/3pp2p/2Q2ppn/p7/3P3P/2P5/4BPP1/2B1K1NR w K - 1 14",
    "from": "c6",
    "to": "a8",
    "promotion": null,
    "san": "Qxa8",
    "text": {
      "en": "Take the rook on a8. Their best answer is Ke8, and you are still a rook up.",
      "ar": "الوزير بياخد الرخ على a8. أحسن رد عنده Ke8، وبرضه انت كسبان الرخ على الفاضي."
    }
  },
  {
    "id": "p185",
    "level": 2,
    "theme": "queen",
    "fen": "rnb1k3/p2pp2p/1p3r2/2Q5/8/5P1B/P2PK3/RN6 w q - 0 15",
    "from": "c5",
    "to": "c8",
    "promotion": null,
    "san": "Qxc8+",
    "text": {
      "en": "Take the bishop on c8. Their best answer is Kf7, and you are still a bishop up.",
      "ar": "الوزير بياخد الفيل على c8. أحسن رد عنده Kf7، وبرضه انت كسبان الفيل على الفاضي."
    }
  },
  {
    "id": "p186",
    "level": 2,
    "theme": "queen",
    "fen": "2r1k1n1/1Qp3pr/p3p1n1/3p3p/8/3P1PP1/P1PBP2P/R3K2R w KQ - 1 15",
    "from": "b7",
    "to": "c8",
    "promotion": null,
    "san": "Qxc8+",
    "text": {
      "en": "Take the rook on c8. Their best answer is Kf7, and you are still a rook up.",
      "ar": "الوزير بياخد الرخ على c8. أحسن رد عنده Kf7، وبرضه انت كسبان الرخ على الفاضي."
    }
  },
  {
    "id": "p187",
    "level": 2,
    "theme": "queen",
    "fen": "2r1knn1/1Qp3pr/p3p3/3p3p/8/3P1PP1/P1P1P2P/R1B1K2R w KQ - 3 16",
    "from": "b7",
    "to": "c8",
    "promotion": null,
    "san": "Qxc8+",
    "text": {
      "en": "Take the rook on c8. Their best answer is Kf7, and you are still a rook up.",
      "ar": "الوزير بياخد الرخ على c8. أحسن رد عنده Kf7، وبرضه انت كسبان الرخ على الفاضي."
    }
  },
  {
    "id": "p188",
    "level": 2,
    "theme": "queen",
    "fen": "2r1k1n1/2pn2pr/p3p3/3Q3p/8/3P1PP1/P1P1P2P/R1B1K2R w KQ - 1 17",
    "from": "d5",
    "to": "e6",
    "promotion": null,
    "san": "Qxe6+",
    "text": {
      "en": "Take the pawn on e6. Their best answer is Kf8, and you are still a pawn up.",
      "ar": "الوزير بياخد البيدق على e6. أحسن رد عنده Kf8، وبرضه انت كسبان البيدق على الفاضي."
    }
  },
  {
    "id": "p189",
    "level": 2,
    "theme": "knight",
    "fen": "r1b3n1/p2n2k1/4p1p1/8/1P1N4/P1P3P1/5R2/R2QK3 w Q - 0 22",
    "from": "d4",
    "to": "e6",
    "promotion": null,
    "san": "Nxe6+",
    "text": {
      "en": "Take the pawn on e6. Their best answer is Kh8, and you are still a pawn up.",
      "ar": "الحصان بياخد البيدق على e6. أحسن رد عنده Kh8، وبرضه انت كسبان البيدق على الفاضي."
    }
  },
  {
    "id": "p190",
    "level": 2,
    "theme": "rook",
    "fen": "rn3bn1/p5k1/4Q3/2p3p1/2P5/N3P3/PP2K1Br/R1B4R w - - 1 17",
    "from": "h1",
    "to": "h2",
    "promotion": null,
    "san": "Rxh2",
    "text": {
      "en": "Take the rook on h2. Their best answer is Nd7, and you are still a rook up.",
      "ar": "الرخ بياخد الرخ على h2. أحسن رد عنده Nd7، وبرضه انت كسبان الرخ على الفاضي."
    }
  },
  {
    "id": "p191",
    "level": 2,
    "theme": "bishop",
    "fen": "rn3bn1/p5k1/4Q3/1Np3p1/2P5/4P3/PP2K1B1/R1B4r w - - 0 18",
    "from": "g2",
    "to": "h1",
    "promotion": null,
    "san": "Bxh1",
    "text": {
      "en": "Take the rook on h1. Their best answer is Nd7, and you are still a rook up.",
      "ar": "الفيل بياخد الرخ على h1. أحسن رد عنده Nd7، وبرضه انت كسبان الرخ على الفاضي."
    }
  },
  {
    "id": "p192",
    "level": 2,
    "theme": "rook",
    "fen": "Bn3bn1/p5k1/4Q3/1Np3p1/2P5/4P3/PP2K3/R1r5 w - - 0 19",
    "from": "a1",
    "to": "c1",
    "promotion": null,
    "san": "Rxc1",
    "text": {
      "en": "Take the rook on c1. Their best answer is Nd7, and you are still a rook up.",
      "ar": "الرخ بياخد الرخ على c1. أحسن رد عنده Nd7، وبرضه انت كسبان الرخ على الفاضي."
    }
  },
  {
    "id": "p193",
    "level": 2,
    "theme": "queen",
    "fen": "4kr2/4np1p/p3p3/2n3Q1/6P1/P1P2K2/R3P2P/1rB3NR w - - 0 16",
    "from": "g5",
    "to": "c5",
    "promotion": null,
    "san": "Qxc5",
    "text": {
      "en": "Take the knight on c5. Their best answer is Rxc1, and you are still a knight up.",
      "ar": "الوزير بياخد الحصان على c5. أحسن رد عنده Rxc1، وبرضه انت كسبان الحصان على الفاضي."
    }
  },
  {
    "id": "p194",
    "level": 2,
    "theme": "pawn",
    "fen": "r1bqkbn1/2p1ppp1/p2p4/np6/1P2P3/2P4N/P2BKP1P/R2Q1B1R w q - 0 11",
    "from": "b4",
    "to": "a5",
    "promotion": null,
    "san": "bxa5",
    "text": {
      "en": "Take the knight on a5. Their best answer is Bxh3, and you are still a knight up.",
      "ar": "البيدق بياخد الحصان على a5. أحسن رد عنده Bxh3، وبرضه انت كسبان الحصان على الفاضي."
    }
  },
  {
    "id": "p195",
    "level": 2,
    "theme": "rook",
    "fen": "rnbqkb2/2pp1pp1/R3p3/8/2P3nR/3BP3/1P1P1P2/1NB1K1N1 w q - 0 11",
    "from": "a6",
    "to": "a8",
    "promotion": null,
    "san": "Rxa8",
    "text": {
      "en": "Take the rook on a8. Their best answer is Qxh4, and you are still a rook up.",
      "ar": "الرخ بياخد الرخ على a8. أحسن رد عنده Qxh4، وبرضه انت كسبان الرخ على الفاضي."
    }
  },
  {
    "id": "p196",
    "level": 2,
    "theme": "knight",
    "fen": "rn3Q2/pppkp3/3p1pp1/1P6/P7/2P5/3rPKP1/RN3BN1 w - - 1 15",
    "from": "b1",
    "to": "d2",
    "promotion": null,
    "san": "Nxd2",
    "text": {
      "en": "Take the rook on d2. Their best answer is Nc6, and you are still a rook up.",
      "ar": "الحصان بياخد الرخ على d2. أحسن رد عنده Nc6، وبرضه انت كسبان الرخ على الفاضي."
    }
  },
  {
    "id": "p197",
    "level": 2,
    "theme": "rook",
    "fen": "r4bnr/R2ppk2/8/6P1/4P3/5P2/1P1K2P1/2B1Q1N1 w - - 1 17",
    "from": "a7",
    "to": "a8",
    "promotion": null,
    "san": "Rxa8",
    "text": {
      "en": "Take the rook on a8. Their best answer is Bg7, and you are still a rook up.",
      "ar": "الرخ بياخد الرخ على a8. أحسن رد عنده Bg7، وبرضه انت كسبان الرخ على الفاضي."
    }
  },
  {
    "id": "p198",
    "level": 2,
    "theme": "knight",
    "fen": "2bqkb2/4p1p1/npp4n/7p/3r2P1/1K3P2/P3N1RP/R4B2 w - - 1 23",
    "from": "e2",
    "to": "d4",
    "promotion": null,
    "san": "Nxd4",
    "text": {
      "en": "Take the rook on d4. Their best answer is Bxg4, and you are still a rook up.",
      "ar": "الحصان بياخد الرخ على d4. أحسن رد عنده Bxg4، وبرضه انت كسبان الرخ على الفاضي."
    }
  },
  {
    "id": "p199",
    "level": 2,
    "theme": "knight",
    "fen": "2b1kb2/4p1p1/nppq3n/7P/3r4/1K3P2/P3N1RP/R4B2 w - - 1 24",
    "from": "e2",
    "to": "d4",
    "promotion": null,
    "san": "Nxd4",
    "text": {
      "en": "Take the rook on d4. Their best answer is Qxh2, and you are still a rook up.",
      "ar": "الحصان بياخد الرخ على d4. أحسن رد عنده Qxh2، وبرضه انت كسبان الرخ على الفاضي."
    }
  },
  {
    "id": "p200",
    "level": 2,
    "theme": "pawn",
    "fen": "4kb1r/3np1pp/1p6/r1p2p2/8/1P4n1/2PQ3P/1NBKN3 w k - 3 18",
    "from": "h2",
    "to": "g3",
    "promotion": null,
    "san": "hxg3",
    "text": {
      "en": "Take the knight on g3. Their best answer is Kf7, and you are still a knight up.",
      "ar": "البيدق بياخد الحصان على g3. أحسن رد عنده Kf7، وبرضه انت كسبان الحصان على الفاضي."
    }
  },
  {
    "id": "p201",
    "level": 2,
    "theme": "queen",
    "fen": "1n3knr/4pp1p/1q1p2p1/Q1p5/6BP/3P4/P1P1PPR1/2B1K1N1 w - - 0 14",
    "from": "a5",
    "to": "b6",
    "promotion": null,
    "san": "Qxb6",
    "text": {
      "en": "Take the queen on b6. Their best answer is Nd7, and you are still a queen up.",
      "ar": "الوزير بياخد الوزير على b6. أحسن رد عنده Nd7، وبرضه انت كسبان الوزير على الفاضي."
    }
  },
  {
    "id": "p202",
    "level": 2,
    "theme": "rook",
    "fen": "r3k1nr/R4ppp/8/5P2/3p3P/8/1PN3p1/2B1K2R w K - 1 20",
    "from": "a7",
    "to": "a8",
    "promotion": null,
    "san": "Rxa8+",
    "text": {
      "en": "Take the rook on a8. Their best answer is Ke7, and you are still a rook up.",
      "ar": "الرخ بياخد الرخ على a8. أحسن رد عنده Ke7، وبرضه انت كسبان الرخ على الفاضي."
    }
  },
  {
    "id": "p203",
    "level": 2,
    "theme": "rook",
    "fen": "r3k1nr/R4ppp/8/5PB1/3p3P/8/1PN5/4K2n w - - 0 21",
    "from": "a7",
    "to": "a8",
    "promotion": null,
    "san": "Rxa8+",
    "text": {
      "en": "Take the rook on a8. Their best answer is Kd7, and you are still a rook up.",
      "ar": "الرخ بياخد الرخ على a8. أحسن رد عنده Kd7، وبرضه انت كسبان الرخ على الفاضي."
    }
  },
  {
    "id": "p204",
    "level": 2,
    "theme": "queen",
    "fen": "r3k1nr/ppp1pp2/2n5/8/5P2/6P1/P1PPP3/Q3KB2 w kq - 1 13",
    "from": "a1",
    "to": "h8",
    "promotion": null,
    "san": "Qxh8",
    "text": {
      "en": "Take the rook on h8. Their best answer is Rb8, and you are still a rook up.",
      "ar": "الوزير بياخد الرخ على h8. أحسن رد عنده Rb8، وبرضه انت كسبان الرخ على الفاضي."
    }
  },
  {
    "id": "p205",
    "level": 2,
    "theme": "queen",
    "fen": "1nbq1bnr/Np1pp1p1/pp1k1p2/7Q/1P6/3PP3/P1P2PPP/R3KBNR w KQ - 1 10",
    "from": "h5",
    "to": "h8",
    "promotion": null,
    "san": "Qxh8",
    "text": {
      "en": "Take the rook on h8. Their best answer is Nc6, and you are still a rook up.",
      "ar": "الوزير بياخد الرخ على h8. أحسن رد عنده Nc6، وبرضه انت كسبان الرخ على الفاضي."
    }
  },
  {
    "id": "p206",
    "level": 2,
    "theme": "queen",
    "fen": "q3kbn1/4pr2/n4ppp/2pQ4/2P1KP2/1P6/4P1PP/2B2BNR w - - 3 18",
    "from": "d5",
    "to": "a8",
    "promotion": null,
    "san": "Qxa8+",
    "text": {
      "en": "Take the queen on a8. Their best answer is Kd7, and you are still a queen up.",
      "ar": "الوزير بياخد الوزير على a8. أحسن رد عنده Kd7، وبرضه انت كسبان الوزير على الفاضي."
    }
  },
  {
    "id": "p207",
    "level": 2,
    "theme": "queen",
    "fen": "rn2k2r/p1p2ppp/1p6/4n3/PN6/8/2PBb2P/2RQKBNR w Kkq - 0 11",
    "from": "d1",
    "to": "e2",
    "promotion": null,
    "san": "Qxe2",
    "text": {
      "en": "Take the bishop on e2. Their best answer is Nd7, and you are still a bishop up.",
      "ar": "الوزير بياخد الفيل على e2. أحسن رد عنده Nd7، وبرضه انت كسبان الفيل على الفاضي."
    }
  },
  {
    "id": "p208",
    "level": 2,
    "theme": "rook",
    "fen": "r1b1k1nr/pppp2pR/2n5/4pp2/8/B1K3P1/P1P1PP2/RN1Q1BN1 w kq - 1 8",
    "from": "h7",
    "to": "h8",
    "promotion": null,
    "san": "Rxh8",
    "text": {
      "en": "Take the rook on h8. Their best answer is Rb8, and you are still a rook up.",
      "ar": "الرخ بياخد الرخ على h8. أحسن رد عنده Rb8، وبرضه انت كسبان الرخ على الفاضي."
    }
  },
  {
    "id": "p209",
    "level": 2,
    "theme": "bishop",
    "fen": "r1b1kbnr/1pp1q3/7p/p2p2B1/P2n4/8/1PP1PPPP/1N1QKBNR w Kkq - 0 8",
    "from": "g5",
    "to": "e7",
    "promotion": null,
    "san": "Bxe7",
    "text": {
      "en": "Take the queen on e7. Their best answer is Kxe7, and you are still a queen up.",
      "ar": "الفيل بياخد الوزير على e7. أحسن رد عنده Kxe7، وبرضه انت كسبان الوزير على الفاضي."
    }
  },
  {
    "id": "p210",
    "level": 2,
    "theme": "queen",
    "fen": "r1b1kb2/2p1ppp1/nQ6/3P4/R2nP3/5N2/1P1P3R/1NB2K2 w - - 1 16",
    "from": "b6",
    "to": "d4",
    "promotion": null,
    "san": "Qxd4",
    "text": {
      "en": "Take the knight on d4. Their best answer is Rb8, and you are still a knight up.",
      "ar": "الوزير بياخد الحصان على d4. أحسن رد عنده Rb8، وبرضه انت كسبان الحصان على الفاضي."
    }
  },
  {
    "id": "p211",
    "level": 2,
    "theme": "queen",
    "fen": "r3kb2/2p1ppp1/nQ6/3P4/R2nP3/5N1b/1P1P1K2/1NB5 w - - 0 18",
    "from": "b6",
    "to": "d4",
    "promotion": null,
    "san": "Qxd4",
    "text": {
      "en": "Take the knight on d4. Their best answer is Rb8, and you are still a knight up.",
      "ar": "الوزير بياخد الحصان على d4. أحسن رد عنده Rb8، وبرضه انت كسبان الحصان على الفاضي."
    }
  },
  {
    "id": "p212",
    "level": 2,
    "theme": "rook",
    "fen": "4kbn1/n2bppR1/2p5/p1N5/8/4P3/PrPP1P2/R1BQK3 w Q - 0 15",
    "from": "g7",
    "to": "g8",
    "promotion": null,
    "san": "Rxg8",
    "text": {
      "en": "Take the knight on g8. Their best answer is Rxc2, and you are still a knight up.",
      "ar": "الرخ بياخد الحصان على g8. أحسن رد عنده Rxc2، وبرضه انت كسبان الحصان على الفاضي."
    }
  },
  {
    "id": "p213",
    "level": 2,
    "theme": "queen",
    "fen": "4kbR1/n2Npp2/2p5/p7/8/4P3/P2r1P2/R1BQK3 w Q - 0 17",
    "from": "d1",
    "to": "d2",
    "promotion": null,
    "san": "Qxd2",
    "text": {
      "en": "Take the rook on d2. Their best answer is Kd8, and you are still a rook up.",
      "ar": "الوزير بياخد الرخ على d2. أحسن رد عنده Kd8، وبرضه انت كسبان الرخ على الفاضي."
    }
  },
  {
    "id": "p214",
    "level": 2,
    "theme": "queen",
    "fen": "rnbqkbnr/3p3Q/1pp3p1/p7/2P2p2/5P2/PP1PP1PP/RNB1KBR1 w Qkq - 0 10",
    "from": "h7",
    "to": "h8",
    "promotion": null,
    "san": "Qxh8",
    "text": {
      "en": "Take the rook on h8. Their best answer is Ra7, and you are still a rook up.",
      "ar": "الوزير بياخد الرخ على h8. أحسن رد عنده Ra7، وبرضه انت كسبان الرخ على الفاضي."
    }
  },
  {
    "id": "p215",
    "level": 2,
    "theme": "pawn",
    "fen": "rnb1kbn1/ppp2p2/8/4p1p1/4P3/N5r1/PPPPKP2/R1B5 w q - 0 11",
    "from": "f2",
    "to": "g3",
    "promotion": null,
    "san": "fxg3",
    "text": {
      "en": "Take the rook on g3. Their best answer is Bxa3, and you are still a rook up.",
      "ar": "البيدق بياخد الرخ على g3. أحسن رد عنده Bxa3، وبرضه انت كسبان الرخ على الفاضي."
    }
  },
  {
    "id": "p216",
    "level": 2,
    "theme": "queen",
    "fen": "r4bnr/ppk3pQ/n7/2p1N3/8/4P3/PPPP1P1P/R1B1K2b w Q - 0 14",
    "from": "h7",
    "to": "h8",
    "promotion": null,
    "san": "Qxh8",
    "text": {
      "en": "Take the rook on h8. Their best answer is Rb8, and you are still a rook up.",
      "ar": "الوزير بياخد الرخ على h8. أحسن رد عنده Rb8، وبرضه انت كسبان الرخ على الفاضي."
    }
  },
  {
    "id": "p217",
    "level": 2,
    "theme": "rook",
    "fen": "r3kb1r/1p1b1pp1/R1n5/7p/5P2/2n5/3P2PP/4KBNR w kq - 1 15",
    "from": "a6",
    "to": "a8",
    "promotion": null,
    "san": "Rxa8+",
    "text": {
      "en": "Take the rook on a8. Their best answer is Ke7, and you are still a rook up.",
      "ar": "الرخ بياخد الرخ على a8. أحسن رد عنده Ke7، وبرضه انت كسبان الرخ على الفاضي."
    }
  },
  {
    "id": "p218",
    "level": 2,
    "theme": "bishop",
    "fen": "4k1nr/pr2ppb1/n1p5/1B1p4/3P4/8/1PP3P1/RNQK4 w k - 1 15",
    "from": "b5",
    "to": "c6",
    "promotion": null,
    "san": "Bxc6+",
    "text": {
      "en": "Take the pawn on c6. Their best answer is Kf8, and you are still a pawn up.",
      "ar": "الفيل بياخد البيدق على c6. أحسن رد عنده Kf8، وبرضه انت كسبان البيدق على الفاضي."
    }
  },
  {
    "id": "p219",
    "level": 3,
    "theme": "queen",
    "fen": "r2qkb2/p1pnp3/1p6/8/1P5n/B7/P1PP1PR1/RN1QK3 w Qq - 1 12",
    "from": "d1",
    "to": "h5",
    "promotion": null,
    "san": "Qh5+",
    "text": {
      "en": "Qh5+ is the strongest move here. Their best answer is Ng6, and you come out ahead.",
      "ar": "أقوى نقلة هنا Qh5+. أحسن رد عنده Ng6، وبرضه انت اللي كسبان."
    }
  },
  {
    "id": "p220",
    "level": 3,
    "theme": "queen",
    "fen": "r1bq1bnr/p2ppk2/n6R/6P1/4P3/8/PPPP1PP1/RNBQK1N1 w Q - 0 8",
    "from": "d1",
    "to": "h5",
    "promotion": null,
    "san": "Qh5+",
    "text": {
      "en": "Qh5+ is the strongest move here. Their best answer is Kg7, and you come out ahead.",
      "ar": "أقوى نقلة هنا Qh5+. أحسن رد عنده Kg7، وبرضه انت اللي كسبان."
    }
  },
  {
    "id": "p221",
    "level": 3,
    "theme": "queen",
    "fen": "r3k1r1/p5b1/B4ppB/p3N3/1P4P1/7P/1P3K2/1N1Q3R w q - 0 21",
    "from": "d1",
    "to": "d7",
    "promotion": null,
    "san": "Qd7+",
    "text": {
      "en": "Qd7+ is the strongest move here. Their best answer is Kf8, and you come out ahead.",
      "ar": "أقوى نقلة هنا Qd7+. أحسن رد عنده Kf8، وبرضه انت اللي كسبان."
    }
  },
  {
    "id": "p222",
    "level": 3,
    "theme": "rook",
    "fen": "4kbr1/3ppp2/p7/8/1R3P2/PP3K1N/R2P4/1NrQ4 w - - 0 19",
    "from": "b4",
    "to": "b8",
    "promotion": null,
    "san": "Rb8+",
    "text": {
      "en": "Rb8+ is the strongest move here. Their best answer is Rc8, and you come out ahead.",
      "ar": "أقوى نقلة هنا Rb8+. أحسن رد عنده Rc8، وبرضه انت اللي كسبان."
    }
  },
  {
    "id": "p223",
    "level": 3,
    "theme": "queen",
    "fen": "r3k1r1/p5b1/Bp3ppB/4N3/1P4P1/7P/1P3K2/RN1Q3R w q - 1 20",
    "from": "d1",
    "to": "d7",
    "promotion": null,
    "san": "Qd7+",
    "text": {
      "en": "Qd7+ is the strongest move here. Their best answer is Kf8, and you come out ahead.",
      "ar": "أقوى نقلة هنا Qd7+. أحسن رد عنده Kf8، وبرضه انت اللي كسبان."
    }
  },
  {
    "id": "p224",
    "level": 3,
    "theme": "bishop",
    "fen": "3k3r/5Qpp/p2p1n2/6B1/8/7b/PPP1PP2/RN2KBN1 w Q - 1 14",
    "from": "f1",
    "to": "h3",
    "promotion": null,
    "san": "Bxh3",
    "text": {
      "en": "Take the bishop on h3. Their best answer is Rg8, and you are still a bishop up.",
      "ar": "الفيل بياخد الفيل على h3. أحسن رد عنده Rg8، وبرضه انت كسبان الفيل على الفاضي."
    }
  },
  {
    "id": "p225",
    "level": 3,
    "theme": "rook",
    "fen": "rnbqk3/4p3/p1pp4/1p3p2/1P6/N1P1PP1R/P4K2/1RB2B2 w - - 0 17",
    "from": "h3",
    "to": "h8",
    "promotion": null,
    "san": "Rh8+",
    "text": {
      "en": "Rh8+ is the strongest move here. Their best answer is Kf7, and you come out ahead.",
      "ar": "أقوى نقلة هنا Rh8+. أحسن رد عنده Kf7، وبرضه انت اللي كسبان."
    }
  },
  {
    "id": "p226",
    "level": 3,
    "theme": "rook",
    "fen": "1nbqk3/r3p3/p1pp4/1B3p2/1P6/N1P1PP1R/P4K2/1RB5 w - - 1 18",
    "from": "h3",
    "to": "h8",
    "promotion": null,
    "san": "Rh8+",
    "text": {
      "en": "Rh8+ is the strongest move here. Their best answer is Kf7, and you come out ahead.",
      "ar": "أقوى نقلة هنا Rh8+. أحسن رد عنده Kf7، وبرضه انت اللي كسبان."
    }
  },
  {
    "id": "p227",
    "level": 3,
    "theme": "rook",
    "fen": "2bqk3/r3p3/n1pp4/5p2/1P6/N1P1PP1R/P4K2/1RB5 w - - 0 19",
    "from": "h3",
    "to": "h8",
    "promotion": null,
    "san": "Rh8+",
    "text": {
      "en": "Rh8+ is the strongest move here. Their best answer is Kf7, and you come out ahead.",
      "ar": "أقوى نقلة هنا Rh8+. أحسن رد عنده Kf7، وبرضه انت اللي كسبان."
    }
  },
  {
    "id": "p228",
    "level": 3,
    "theme": "rook",
    "fen": "2bqk3/r3p3/2pp4/5p2/8/N1P1PP1R/n7/1RB2K2 w - - 0 21",
    "from": "h3",
    "to": "h8",
    "promotion": null,
    "san": "Rh8+",
    "text": {
      "en": "Rh8+ is the strongest move here. Their best answer is Kf7, and you come out ahead.",
      "ar": "أقوى نقلة هنا Rh8+. أحسن رد عنده Kf7، وبرضه انت اللي كسبان."
    }
  },
  {
    "id": "p229",
    "level": 3,
    "theme": "rook",
    "fen": "2bqk3/r3p3/2pp4/5p2/2N5/2n1PP1R/8/1RB2K2 w - - 0 22",
    "from": "h3",
    "to": "h8",
    "promotion": null,
    "san": "Rh8+",
    "text": {
      "en": "Rh8+ is the strongest move here. Their best answer is Kf7, and you come out ahead.",
      "ar": "أقوى نقلة هنا Rh8+. أحسن رد عنده Kf7، وبرضه انت اللي كسبان."
    }
  },
  {
    "id": "p230",
    "level": 3,
    "theme": "knight",
    "fen": "2b2b1r/1p2nk2/7p/5p1q/2P2P2/3K3N/P2P2P1/R4B1R w - - 0 21",
    "from": "h3",
    "to": "g5",
    "promotion": null,
    "san": "Ng5+",
    "text": {
      "en": "Ng5+ is the strongest move here. Their best answer is hxg5, and you come out ahead.",
      "ar": "أقوى نقلة هنا Ng5+. أحسن رد عنده hxg5، وبرضه انت اللي كسبان."
    }
  },
  {
    "id": "p231",
    "level": 3,
    "theme": "rook",
    "fen": "r1bqk1nR/p1bp1pp1/np6/2p5/PP4P1/3PP3/2P5/RNBQKB2 w Qq - 1 11",
    "from": "h8",
    "to": "g8",
    "promotion": null,
    "san": "Rxg8+",
    "text": {
      "en": "Take the knight on g8. Their best answer is Ke7, and you are still a knight up.",
      "ar": "الرخ بياخد الحصان على g8. أحسن رد عنده Ke7، وبرضه انت كسبان الحصان على الفاضي."
    }
  },
  {
    "id": "p232",
    "level": 3,
    "theme": "rook",
    "fen": "r1bqk1nR/p1bp1pp1/np6/8/Pp4P1/R2PP3/2P5/1NBQKB2 w q - 0 12",
    "from": "h8",
    "to": "g8",
    "promotion": null,
    "san": "Rxg8+",
    "text": {
      "en": "Take the knight on g8. Their best answer is Ke7, and you are still a knight up.",
      "ar": "الرخ بياخد الحصان على g8. أحسن رد عنده Ke7، وبرضه انت كسبان الحصان على الفاضي."
    }
  },
  {
    "id": "p233",
    "level": 3,
    "theme": "rook",
    "fen": "r1bqk1nR/p1bp1pp1/1p6/2n5/Pp4P1/R2PP3/2PB4/1N1QKB2 w q - 2 13",
    "from": "h8",
    "to": "g8",
    "promotion": null,
    "san": "Rxg8+",
    "text": {
      "en": "Take the knight on g8. Their best answer is Ke7, and you are still a knight up.",
      "ar": "الرخ بياخد الحصان على g8. أحسن رد عنده Ke7، وبرضه انت كسبان الحصان على الفاضي."
    }
  },
  {
    "id": "p234",
    "level": 3,
    "theme": "queen",
    "fen": "r1bq1k1r/ppp4p/n2pp2p/7P/3Q4/P7/1PP1PPP1/RN2KBN1 w Q - 0 10",
    "from": "d4",
    "to": "h8",
    "promotion": null,
    "san": "Qxh8+",
    "text": {
      "en": "Take the rook on h8. Their best answer is Kf7, and you are still a rook up.",
      "ar": "الوزير بياخد الرخ على h8. أحسن رد عنده Kf7، وبرضه انت كسبان الرخ على الفاضي."
    }
  },
  {
    "id": "p235",
    "level": 3,
    "theme": "queen",
    "fen": "rnbq3r/p1pk2p1/7p/1p6/3b4/7N/P2QP1PP/1NB1KB1R w K - 0 12",
    "from": "d2",
    "to": "d4",
    "promotion": null,
    "san": "Qxd4+",
    "text": {
      "en": "Take the bishop on d4. Their best answer is Ke8, and you are still a bishop up.",
      "ar": "الوزير بياخد الفيل على d4. أحسن رد عنده Ke8، وبرضه انت كسبان الفيل على الفاضي."
    }
  },
  {
    "id": "p236",
    "level": 3,
    "theme": "rook",
    "fen": "2qk1bnr/2p1pppp/2B5/8/R7/8/3PKP1P/3Q2NR w - - 1 13",
    "from": "a4",
    "to": "d4",
    "promotion": null,
    "san": "Rd4+",
    "text": {
      "en": "Rd4+ is the strongest move here. Their best answer is Qd7, and you come out ahead.",
      "ar": "أقوى نقلة هنا Rd4+. أحسن رد عنده Qd7، وبرضه انت اللي كسبان."
    }
  },
  {
    "id": "p237",
    "level": 3,
    "theme": "rook",
    "fen": "r1bq1k2/p1pp4/2n5/1p2pp2/8/3P4/PPPKPPPR/RN3BN1 w - - 0 10",
    "from": "h2",
    "to": "h8",
    "promotion": null,
    "san": "Rh8+",
    "text": {
      "en": "Rh8+ is the strongest move here. Their best answer is Kg7, and you come out ahead.",
      "ar": "أقوى نقلة هنا Rh8+. أحسن رد عنده Kg7، وبرضه انت اللي كسبان."
    }
  },
  {
    "id": "p238",
    "level": 3,
    "theme": "knight",
    "fen": "2b2bnr/1p2pk2/7p/2B2p1q/2P2P2/3K3N/P2P2P1/R4B1R w - - 0 20",
    "from": "h3",
    "to": "g5",
    "promotion": null,
    "san": "Ng5+",
    "text": {
      "en": "Ng5+ is the strongest move here. Their best answer is hxg5, and you come out ahead.",
      "ar": "أقوى نقلة هنا Ng5+. أحسن رد عنده hxg5، وبرضه انت اللي كسبان."
    }
  },
  {
    "id": "p239",
    "level": 3,
    "theme": "pawn",
    "fen": "1r2b3/ppkn1pb1/3p1p1P/8/5P2/1P6/P2PP3/R2K1BN1 w - - 1 19",
    "from": "h6",
    "to": "g7",
    "promotion": null,
    "san": "hxg7",
    "text": {
      "en": "Take the bishop on g7. Their best answer is Rc8, and you are still a bishop up.",
      "ar": "البيدق بياخد الفيل على g7. أحسن رد عنده Rc8، وبرضه انت كسبان الفيل على الفاضي."
    }
  },
  {
    "id": "p240",
    "level": 3,
    "theme": "queen",
    "fen": "rnb1kbnr/p3p1pp/1p6/Q2p4/8/3q4/PP2PPPP/RN2KBNR w KQkq - 0 8",
    "from": "a5",
    "to": "a4",
    "promotion": null,
    "san": "Qa4+",
    "text": {
      "en": "Qa4+ is the strongest move here. Their best answer is Nd7, and you come out ahead.",
      "ar": "أقوى نقلة هنا Qa4+. أحسن رد عنده Nd7، وبرضه انت اللي كسبان."
    }
  },
  {
    "id": "p241",
    "level": 3,
    "theme": "queen",
    "fen": "Q2qkb1r/p3ppp1/1p5n/2pp3p/8/P2PP3/1PP2P1P/RNB1KB1b w Qk - 0 9",
    "from": "a8",
    "to": "c6",
    "promotion": null,
    "san": "Qc6+",
    "text": {
      "en": "Qc6+ is the strongest move here. Their best answer is Qd7, and you come out ahead.",
      "ar": "أقوى نقلة هنا Qc6+. أحسن رد عنده Qd7، وبرضه انت اللي كسبان."
    }
  },
  {
    "id": "p242",
    "level": 3,
    "theme": "bishop",
    "fen": "r1b1kr2/pppp1p1P/8/8/8/BP3N2/P5PP/RN2KnR1 w Qq - 0 14",
    "from": "a3",
    "to": "f8",
    "promotion": null,
    "san": "Bxf8",
    "text": {
      "en": "Take the rook on f8. Their best answer is Kxf8, and you are still a rook up.",
      "ar": "الفيل بياخد الرخ على f8. أحسن رد عنده Kxf8، وبرضه انت كسبان الرخ على الفاضي."
    }
  },
  {
    "id": "p243",
    "level": 3,
    "theme": "rook",
    "fen": "2bqk3/r3p3/2pp4/5p2/1n6/N1P1PP1R/P5K1/1RB5 w - - 0 20",
    "from": "h3",
    "to": "h8",
    "promotion": null,
    "san": "Rh8+",
    "text": {
      "en": "Rh8+ is the strongest move here. Their best answer is Kf7, and you come out ahead.",
      "ar": "أقوى نقلة هنا Rh8+. أحسن رد عنده Kf7، وبرضه انت اللي كسبان."
    }
  },
  {
    "id": "p244",
    "level": 3,
    "theme": "queen",
    "fen": "rn2kb2/p1p1ppp1/8/5Q2/3q4/5P2/P1P1P1B1/R3K1N1 w Qq - 0 15",
    "from": "f5",
    "to": "c8",
    "promotion": null,
    "san": "Qc8+",
    "text": {
      "en": "Qc8+ is the strongest move here. Their best answer is Qd8, and you come out ahead.",
      "ar": "أقوى نقلة هنا Qc8+. أحسن رد عنده Qd8، وبرضه انت اللي كسبان."
    }
  },
  {
    "id": "p245",
    "level": 3,
    "theme": "queen",
    "fen": "1Q1q1k2/3pr3/p2b1p1p/4pPp1/4P3/P1P4B/1P1P1K1P/R1B3NR w - - 1 19",
    "from": "b8",
    "to": "d8",
    "promotion": null,
    "san": "Qxd8+",
    "text": {
      "en": "Take the queen on d8. Their best answer is Kg7, and you are still a queen up.",
      "ar": "الوزير بياخد الوزير على d8. أحسن رد عنده Kg7، وبرضه انت كسبان الوزير على الفاضي."
    }
  },
  {
    "id": "p246",
    "level": 3,
    "theme": "queen",
    "fen": "1Q1q1k2/3pr3/p4p1p/4pPp1/4P3/b1P2N1B/1P1P1K1P/R1B4R w - - 0 20",
    "from": "b8",
    "to": "d8",
    "promotion": null,
    "san": "Qxd8+",
    "text": {
      "en": "Take the queen on d8. Their best answer is Kg7, and you are still a queen up.",
      "ar": "الوزير بياخد الوزير على d8. أحسن رد عنده Kg7، وبرضه انت كسبان الوزير على الفاضي."
    }
  },
  {
    "id": "p247",
    "level": 3,
    "theme": "bishop",
    "fen": "r5n1/1p5r/1P1p3p/p4k2/2B2P2/6K1/7P/2B3R1 w - - 1 27",
    "from": "c4",
    "to": "d3",
    "promotion": null,
    "san": "Bd3+",
    "text": {
      "en": "Bd3+ is the strongest move here. Their best answer is Ke6, and you come out ahead.",
      "ar": "أقوى نقلة هنا Bd3+. أحسن رد عنده Ke6، وبرضه انت اللي كسبان."
    }
  },
  {
    "id": "p248",
    "level": 3,
    "theme": "bishop",
    "fen": "8/1b1p2k1/1pn5/5p2/8/1P2P3/3PBPP1/r1BQK3 w - - 2 19",
    "from": "c1",
    "to": "b2",
    "promotion": null,
    "san": "Bb2+",
    "text": {
      "en": "Bb2+ is the strongest move here. Their best answer is Kf8, and you come out ahead.",
      "ar": "أقوى نقلة هنا Bb2+. أحسن رد عنده Kf8، وبرضه انت اللي كسبان."
    }
  },
  {
    "id": "p249",
    "level": 3,
    "theme": "queen",
    "fen": "r3kbn1/p1p1p1p1/2r2p2/7p/3Qp2P/7N/PPP1N3/R1B1K2R w KQq - 0 13",
    "from": "d4",
    "to": "e4",
    "promotion": null,
    "san": "Qxe4",
    "text": {
      "en": "Take the pawn on e4. Their best answer is Rxc2, and you are still a pawn up.",
      "ar": "الوزير بياخد البيدق على e4. أحسن رد عنده Rxc2، وبرضه انت كسبان البيدق على الفاضي."
    }
  },
  {
    "id": "p250",
    "level": 3,
    "theme": "queen",
    "fen": "Bnb3nr/2ppk3/7p/p4p2/3r3P/P7/P1P1PP2/R1Q2K1R w - - 0 16",
    "from": "c1",
    "to": "e3",
    "promotion": null,
    "san": "Qe3+",
    "text": {
      "en": "Qe3+ is the strongest move here. Their best answer is Kd8, and you come out ahead.",
      "ar": "أقوى نقلة هنا Qe3+. أحسن رد عنده Kd8، وبرضه انت اللي كسبان."
    }
  },
  {
    "id": "p251",
    "level": 3,
    "theme": "bishop",
    "fen": "rnb2b2/1Bq1pkp1/3p4/2pn4/5P1r/N2PP3/PPP3PR/R1B1K1N1 w Q - 1 11",
    "from": "b7",
    "to": "d5",
    "promotion": null,
    "san": "Bxd5+",
    "text": {
      "en": "Take the knight on d5. Their best answer is Be6, and you are still a knight up.",
      "ar": "الفيل بياخد الحصان على d5. أحسن رد عنده Be6، وبرضه انت كسبان الحصان على الفاضي."
    }
  },
  {
    "id": "p252",
    "level": 3,
    "theme": "rook",
    "fen": "3k3r/6pp/2p1Pn2/R2p1p2/1b3P1P/2N1P3/1P1B4/3K4 w - - 3 21",
    "from": "a5",
    "to": "a8",
    "promotion": null,
    "san": "Ra8+",
    "text": {
      "en": "Ra8+ is the strongest move here. Their best answer is Ke7, and you come out ahead.",
      "ar": "أقوى نقلة هنا Ra8+. أحسن رد عنده Ke7، وبرضه انت اللي كسبان."
    }
  },
  {
    "id": "p253",
    "level": 3,
    "theme": "rook",
    "fen": "3k3r/6pp/4Pn2/R1pp1p2/1b3P1P/2N1P3/1PKB4/8 w - - 0 22",
    "from": "a5",
    "to": "a8",
    "promotion": null,
    "san": "Ra8+",
    "text": {
      "en": "Ra8+ is the strongest move here. Their best answer is Ke7, and you come out ahead.",
      "ar": "أقوى نقلة هنا Ra8+. أحسن رد عنده Ke7، وبرضه انت اللي كسبان."
    }
  },
  {
    "id": "p254",
    "level": 3,
    "theme": "queen",
    "fen": "r4k1r/p7/1p1p1n1b/5Q2/4P3/8/P2P1PK1/R7 w - - 0 23",
    "from": "f5",
    "to": "f6",
    "promotion": null,
    "san": "Qxf6+",
    "text": {
      "en": "Take the knight on f6. Their best answer is Kg8, and you are still a knight up.",
      "ar": "الوزير بياخد الحصان على f6. أحسن رد عنده Kg8، وبرضه انت كسبان الحصان على الفاضي."
    }
  },
  {
    "id": "p255",
    "level": 3,
    "theme": "bishop",
    "fen": "3qkb1r/pbpppp1p/6pn/p1P5/6P1/N3P3/Pr1P1P1P/R1B1KBNR w KQk - 1 9",
    "from": "c1",
    "to": "b2",
    "promotion": null,
    "san": "Bxb2",
    "text": {
      "en": "Take the rook on b2. Their best answer is Bxh1, and you are still a rook up.",
      "ar": "الفيل بياخد الرخ على b2. أحسن رد عنده Bxh1، وبرضه انت كسبان الرخ على الفاضي."
    }
  },
  {
    "id": "p256",
    "level": 3,
    "theme": "rook",
    "fen": "1nb1k1r1/3p2p1/6p1/q3p2p/8/b3PP1N/3P2PP/2R2K1R w - - 2 18",
    "from": "c1",
    "to": "c8",
    "promotion": null,
    "san": "Rxc8+",
    "text": {
      "en": "Take the bishop on c8. Their best answer is Kf7, and you are still a bishop up.",
      "ar": "الرخ بياخد الفيل على c8. أحسن رد عنده Kf7، وبرضه انت كسبان الفيل على الفاضي."
    }
  },
  {
    "id": "p257",
    "level": 3,
    "theme": "rook",
    "fen": "1nb1k1r1/3p2p1/6p1/4p2p/2R5/b3PP1N/3q2PP/5K1R w - - 0 19",
    "from": "c4",
    "to": "c8",
    "promotion": null,
    "san": "Rxc8+",
    "text": {
      "en": "Take the bishop on c8. Their best answer is Kf7, and you are still a bishop up.",
      "ar": "الرخ بياخد الفيل على c8. أحسن رد عنده Kf7، وبرضه انت كسبان الفيل على الفاضي."
    }
  },
  {
    "id": "p258",
    "level": 3,
    "theme": "rook",
    "fen": "1nb1k1r1/3p2p1/6p1/4p1Np/2R5/4PP2/1b4KP/7R w - - 1 21",
    "from": "c4",
    "to": "c8",
    "promotion": null,
    "san": "Rxc8+",
    "text": {
      "en": "Take the bishop on c8. Their best answer is Ke7, and you are still a bishop up.",
      "ar": "الرخ بياخد الفيل على c8. أحسن رد عنده Ke7، وبرضه انت كسبان الفيل على الفاضي."
    }
  },
  {
    "id": "p259",
    "level": 3,
    "theme": "queen",
    "fen": "1rb1k3/1pp1p1br/3q4/8/7R/2P2P2/1P1PP3/1NBQKB2 w - - 1 15",
    "from": "d1",
    "to": "a4",
    "promotion": null,
    "san": "Qa4+",
    "text": {
      "en": "Qa4+ is the strongest move here. Their best answer is Bd7, and you come out ahead.",
      "ar": "أقوى نقلة هنا Qa4+. أحسن رد عنده Bd7، وبرضه انت اللي كسبان."
    }
  },
  {
    "id": "p260",
    "level": 3,
    "theme": "bishop",
    "fen": "3k3r/7p/p2p1p2/6B1/8/7b/PPP1PP2/RN2KBN1 w Q - 0 15",
    "from": "g5",
    "to": "f6",
    "promotion": null,
    "san": "Bxf6+",
    "text": {
      "en": "Take the pawn on f6. Their best answer is Ke8, and you are still a pawn up.",
      "ar": "الفيل بياخد البيدق على f6. أحسن رد عنده Ke8، وبرضه انت كسبان البيدق على الفاضي."
    }
  },
  {
    "id": "p261",
    "level": 3,
    "theme": "queen",
    "fen": "1n3k1r/1p5p/7N/8/3P4/5b2/6rP/R2QK1NR w KQ - 0 17",
    "from": "d1",
    "to": "f3",
    "promotion": null,
    "san": "Qxf3+",
    "text": {
      "en": "Take the bishop on f3. Their best answer is Kg7, and you are still a bishop up.",
      "ar": "الوزير بياخد الفيل على f3. أحسن رد عنده Kg7، وبرضه انت كسبان الفيل على الفاضي."
    }
  },
  {
    "id": "p262",
    "level": 3,
    "theme": "queen",
    "fen": "1n3k1r/1p5p/8/8/3P2r1/5b2/7P/R2QK1NR w KQ - 0 18",
    "from": "d1",
    "to": "f3",
    "promotion": null,
    "san": "Qxf3+",
    "text": {
      "en": "Take the bishop on f3. Their best answer is Kg8, and you are still a bishop up.",
      "ar": "الوزير بياخد الفيل على f3. أحسن رد عنده Kg8، وبرضه انت كسبان الفيل على الفاضي."
    }
  },
  {
    "id": "p263",
    "level": 3,
    "theme": "bishop",
    "fen": "r4b2/1k2pBp1/8/p1p5/7r/3P3b/PP1P1R2/RNBK4 w - - 0 16",
    "from": "f7",
    "to": "d5",
    "promotion": null,
    "san": "Bd5+",
    "text": {
      "en": "Bd5+ is the strongest move here. Their best answer is Kb8, and you come out ahead.",
      "ar": "أقوى نقلة هنا Bd5+. أحسن رد عنده Kb8، وبرضه انت اللي كسبان."
    }
  },
  {
    "id": "p264",
    "level": 3,
    "theme": "queen",
    "fen": "Qn1k3r/3p3p/5ppb/p3p3/3P3P/2P4N/4BPP1/4K2R w K - 0 17",
    "from": "a8",
    "to": "b8",
    "promotion": null,
    "san": "Qxb8+",
    "text": {
      "en": "Take the knight on b8. Their best answer is Ke7, and you are still a knight up.",
      "ar": "الوزير بياخد الحصان على b8. أحسن رد عنده Ke7، وبرضه انت كسبان الحصان على الفاضي."
    }
  },
  {
    "id": "p265",
    "level": 3,
    "theme": "queen",
    "fen": "3qkbnr/p1p1ppQ1/p7/3p4/7P/Pr6/2PP1PPR/RNB1K3 w Qk - 0 11",
    "from": "g7",
    "to": "h8",
    "promotion": null,
    "san": "Qxh8",
    "text": {
      "en": "Take the rook on h8. Their best answer is Rxb1, and you are still a rook up.",
      "ar": "الوزير بياخد الرخ على h8. أحسن رد عنده Rxb1، وبرضه انت كسبان الرخ على الفاضي."
    }
  },
  {
    "id": "p266",
    "level": 3,
    "theme": "queen",
    "fen": "1q2kbnr/p1p1ppQ1/p7/3p4/7P/PrP5/3P1PPR/RNB1K3 w Qk - 1 12",
    "from": "g7",
    "to": "h8",
    "promotion": null,
    "san": "Qxh8",
    "text": {
      "en": "Take the rook on h8. Their best answer is Rxc3, and you are still a rook up.",
      "ar": "الوزير بياخد الرخ على h8. أحسن رد عنده Rxc3، وبرضه انت كسبان الرخ على الفاضي."
    }
  },
  {
    "id": "p267",
    "level": 3,
    "theme": "rook",
    "fen": "rn2k2r/p4ppp/1pR5/4P1n1/8/N6P/4KP1P/5BNR w kq - 1 15",
    "from": "c6",
    "to": "c8",
    "promotion": null,
    "san": "Rc8+",
    "text": {
      "en": "Rc8+ is the strongest move here. Their best answer is Ke7, and you come out ahead.",
      "ar": "أقوى نقلة هنا Rc8+. أحسن رد عنده Ke7، وبرضه انت اللي كسبان."
    }
  },
  {
    "id": "p268",
    "level": 3,
    "theme": "bishop",
    "fen": "3k1bnr/rp2ppp1/pn5p/2BP4/8/P2P4/1P4PP/RN2KBNR w KQ - 3 13",
    "from": "c5",
    "to": "b6",
    "promotion": null,
    "san": "Bxb6+",
    "text": {
      "en": "Take the knight on b6. Their best answer is Ke8, and you are still a knight up.",
      "ar": "الفيل بياخد الحصان على b6. أحسن رد عنده Ke8، وبرضه انت كسبان الحصان على الفاضي."
    }
  },
  {
    "id": "p269",
    "level": 3,
    "theme": "rook",
    "fen": "1rb1k3/pR1p1p1p/7P/8/8/1P4rR/P3P3/4KBN1 w - - 0 18",
    "from": "b7",
    "to": "b8",
    "promotion": null,
    "san": "Rxb8",
    "text": {
      "en": "Take the rook on b8. Their best answer is Rxh3, and you are still a rook up.",
      "ar": "الرخ بياخد الرخ على b8. أحسن رد عنده Rxh3، وبرضه انت كسبان الرخ على الفاضي."
    }
  },
  {
    "id": "p270",
    "level": 3,
    "theme": "queen",
    "fen": "1n1q1knr/1p2pp1p/3p2p1/Q1p5/6BP/3P4/PrP1PPR1/1RB1K1N1 w - - 0 12",
    "from": "a5",
    "to": "d8",
    "promotion": null,
    "san": "Qxd8+",
    "text": {
      "en": "Take the queen on d8. Their best answer is Kg7, and you are still a queen up.",
      "ar": "الوزير بياخد الوزير على d8. أحسن رد عنده Kg7، وبرضه انت كسبان الوزير على الفاضي."
    }
  },
  {
    "id": "p271",
    "level": 3,
    "theme": "knight",
    "fen": "r3kb1r/6pp/p1n4n/3N1p2/5P2/1P2B2N/P1P2K1P/R4R2 w kq - 0 16",
    "from": "d5",
    "to": "c7",
    "promotion": null,
    "san": "Nc7+",
    "text": {
      "en": "Nc7+ is the strongest move here. Their best answer is Kf7, and you come out ahead.",
      "ar": "أقوى نقلة هنا Nc7+. أحسن رد عنده Kf7، وبرضه انت اللي كسبان."
    }
  },
  {
    "id": "p272",
    "level": 3,
    "theme": "queen",
    "fen": "r3k1nQ/1pp1pp2/2n5/p7/5P2/6P1/P1PPP3/4KB2 w q - 0 14",
    "from": "h8",
    "to": "g8",
    "promotion": null,
    "san": "Qxg8+",
    "text": {
      "en": "Take the knight on g8. Their best answer is Kd7, and you are still a knight up.",
      "ar": "الوزير بياخد الحصان على g8. أحسن رد عنده Kd7، وبرضه انت كسبان الحصان على الفاضي."
    }
  },
  {
    "id": "p273",
    "level": 3,
    "theme": "queen",
    "fen": "r6r/p1p1bk2/1p1p4/8/3N2P1/1PPP4/P7/RN1QK3 w Q - 1 17",
    "from": "d1",
    "to": "f3",
    "promotion": null,
    "san": "Qf3+",
    "text": {
      "en": "Qf3+ is the strongest move here. Their best answer is Bf6, and you come out ahead.",
      "ar": "أقوى نقلة هنا Qf3+. أحسن رد عنده Bf6، وبرضه انت اللي كسبان."
    }
  },
  {
    "id": "p274",
    "level": 3,
    "theme": "queen",
    "fen": "r5r1/p1p1bk2/1p1p4/8/2PN2P1/1P1P4/P7/RN1QK3 w Q - 1 18",
    "from": "d1",
    "to": "f3",
    "promotion": null,
    "san": "Qf3+",
    "text": {
      "en": "Qf3+ is the strongest move here. Their best answer is Bf6, and you come out ahead.",
      "ar": "أقوى نقلة هنا Qf3+. أحسن رد عنده Bf6، وبرضه انت اللي كسبان."
    }
  },
  {
    "id": "p275",
    "level": 3,
    "theme": "rook",
    "fen": "1Rb1k1r1/r2p1ppp/2p5/8/6n1/1P2P1P1/2PPK2P/1N1Q1BNR w - - 1 12",
    "from": "b8",
    "to": "c8",
    "promotion": null,
    "san": "Rxc8+",
    "text": {
      "en": "Take the bishop on c8. Their best answer is Ke7, and you are still a bishop up.",
      "ar": "الرخ بياخد الفيل على c8. أحسن رد عنده Ke7، وبرضه انت كسبان الفيل على الفاضي."
    }
  },
  {
    "id": "p276",
    "level": 3,
    "theme": "knight",
    "fen": "rnb1k1nr/1pp2p1p/p7/3N2p1/8/P7/RPPPB1PP/2BQK2R w kq - 0 10",
    "from": "d5",
    "to": "c7",
    "promotion": null,
    "san": "Nxc7+",
    "text": {
      "en": "Take the pawn on c7. Their best answer is Kf8, and you are still a pawn up.",
      "ar": "الحصان بياخد البيدق على c7. أحسن رد عنده Kf8، وبرضه انت كسبان البيدق على الفاضي."
    }
  },
  {
    "id": "p277",
    "level": 3,
    "theme": "knight",
    "fen": "r1b1k1nr/1ppn1p1p/p7/3N2p1/8/P7/1PPPB1PP/R1BQK2R w kq - 2 11",
    "from": "d5",
    "to": "c7",
    "promotion": null,
    "san": "Nxc7+",
    "text": {
      "en": "Take the pawn on c7. Their best answer is Kf8, and you are still a pawn up.",
      "ar": "الحصان بياخد البيدق على c7. أحسن رد عنده Kf8، وبرضه انت كسبان البيدق على الفاضي."
    }
  },
  {
    "id": "p278",
    "level": 3,
    "theme": "knight",
    "fen": "r1bk1bnr/pp3ppp/n7/2p3N1/8/4P3/PPPP1PBP/R1BQK2R w KQ - 2 9",
    "from": "g5",
    "to": "f7",
    "promotion": null,
    "san": "Nxf7+",
    "text": {
      "en": "Take the pawn on f7. Their best answer is Ke8, and you are still a pawn up.",
      "ar": "الحصان بياخد البيدق على f7. أحسن رد عنده Ke8، وبرضه انت كسبان البيدق على الفاضي."
    }
  },
  {
    "id": "p279",
    "level": 3,
    "theme": "bishop",
    "fen": "rnb3qr/p2p1ppp/1p6/3k4/P7/B5P1/R1PPPK2/1N1Q1BN1 w - - 1 14",
    "from": "f1",
    "to": "g2",
    "promotion": null,
    "san": "Bg2+",
    "text": {
      "en": "Bg2+ is the strongest move here. Their best answer is Ke6, and you come out ahead.",
      "ar": "أقوى نقلة هنا Bg2+. أحسن رد عنده Ke6، وبرضه انت اللي كسبان."
    }
  },
  {
    "id": "p280",
    "level": 3,
    "theme": "bishop",
    "fen": "2b3q1/1ppp3k/8/4p3/4P3/2P2PPB/3K4/R5NR w - - 1 23",
    "from": "h3",
    "to": "e6",
    "promotion": null,
    "san": "Be6+",
    "text": {
      "en": "Be6+ is the strongest move here. Their best answer is Kg6, and you come out ahead.",
      "ar": "أقوى نقلة هنا Be6+. أحسن رد عنده Kg6، وبرضه انت اللي كسبان."
    }
  },
  {
    "id": "p281",
    "level": 3,
    "theme": "rook",
    "fen": "2b1kb2/2pn4/1p1p3R/8/8/r4N1P/1PPP1P2/1RB1K3 w - - 0 16",
    "from": "h6",
    "to": "e6",
    "promotion": null,
    "san": "Re6+",
    "text": {
      "en": "Re6+ is the strongest move here. Their best answer is Kf7, and you come out ahead.",
      "ar": "أقوى نقلة هنا Re6+. أحسن رد عنده Kf7، وبرضه انت اللي كسبان."
    }
  },
  {
    "id": "p282",
    "level": 3,
    "theme": "queen",
    "fen": "r7/p1b1kpp1/1p6/8/Q5P1/N2PP3/3BB3/4K3 w - - 1 20",
    "from": "a4",
    "to": "e4",
    "promotion": null,
    "san": "Qe4+",
    "text": {
      "en": "Qe4+ is the strongest move here. Their best answer is Be5, and you come out ahead.",
      "ar": "أقوى نقلة هنا Qe4+. أحسن رد عنده Be5، وبرضه انت اللي كسبان."
    }
  },
  {
    "id": "p283",
    "level": 3,
    "theme": "queen",
    "fen": "r1b2bnr/p1p2kpp/p7/8/8/8/RPPP1PPP/1NBQK2R w K - 0 8",
    "from": "d1",
    "to": "f3",
    "promotion": null,
    "san": "Qf3+",
    "text": {
      "en": "Qf3+ is the strongest move here. Their best answer is Bf5, and you come out ahead.",
      "ar": "أقوى نقلة هنا Qf3+. أحسن رد عنده Bf5، وبرضه انت اللي كسبان."
    }
  },
  {
    "id": "p284",
    "level": 3,
    "theme": "bishop",
    "fen": "r1b2b1r/1k2ppp1/7n/p1p4p/7P/3P4/PP1PBPPR/RNBK4 w - - 0 12",
    "from": "e2",
    "to": "f3",
    "promotion": null,
    "san": "Bf3+",
    "text": {
      "en": "Bf3+ is the strongest move here. Their best answer is Kb8, and you come out ahead.",
      "ar": "أقوى نقلة هنا Bf3+. أحسن رد عنده Kb8، وبرضه انت اللي كسبان."
    }
  },
  {
    "id": "p285",
    "level": 3,
    "theme": "rook",
    "fen": "1rb1k3/pp1p1p2/8/q1b1P3/1P5P/8/1PP1P3/R3KBR1 w - - 1 19",
    "from": "g1",
    "to": "g8",
    "promotion": null,
    "san": "Rg8+",
    "text": {
      "en": "Rg8+ is the strongest move here. Their best answer is Ke7, and you come out ahead.",
      "ar": "أقوى نقلة هنا Rg8+. أحسن رد عنده Ke7، وبرضه انت اللي كسبان."
    }
  },
  {
    "id": "p286",
    "level": 3,
    "theme": "queen",
    "fen": "rn1q1bnr/2pb2pp/1p1p1p2/p4k2/8/1P1PP3/P1P3PP/RNBQKBR1 w Q - 0 10",
    "from": "d1",
    "to": "f3",
    "promotion": null,
    "san": "Qf3+",
    "text": {
      "en": "Qf3+ is the strongest move here. Their best answer is Ke6, and you come out ahead.",
      "ar": "أقوى نقلة هنا Qf3+. أحسن رد عنده Ke6، وبرضه انت اللي كسبان."
    }
  },
  {
    "id": "p287",
    "level": 3,
    "theme": "queen",
    "fen": "rn4r1/pk5p/5Q2/4p3/8/2N1K2P/PP2PP1P/R1B2B2 w - - 1 16",
    "from": "f6",
    "to": "f7",
    "promotion": null,
    "san": "Qf7+",
    "text": {
      "en": "Qf7+ is the strongest move here. Their best answer is Nd7, and you come out ahead.",
      "ar": "أقوى نقلة هنا Qf7+. أحسن رد عنده Nd7، وبرضه انت اللي كسبان."
    }
  },
  {
    "id": "p288",
    "level": 3,
    "theme": "knight",
    "fen": "r3kb1r/p3pp1p/6p1/1Npp4/4P3/3P2P1/1P2B2P/2BQ1KNR w - - 0 16",
    "from": "b5",
    "to": "c7",
    "promotion": null,
    "san": "Nc7+",
    "text": {
      "en": "Nc7+ is the strongest move here. Their best answer is Kd7, and you come out ahead.",
      "ar": "أقوى نقلة هنا Nc7+. أحسن رد عنده Kd7، وبرضه انت اللي كسبان."
    }
  }
];
