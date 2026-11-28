export default {
  "id": 5,
  "name": "午餐餐廳",
  "categories": [
    "food",
    "general"
  ],
  "weapons": [
    "banana",
    "tissue"
  ],
  "map": {
    "width": 3500,
    "groundY": 570,
    "platforms": [
      {
        "x": 360,
        "y": 410,
        "width": 240
      },
      {
        "x": 850,
        "y": 420,
        "width": 240
      },
      {
        "x": 1340,
        "y": 410,
        "width": 240
      },
      {
        "x": 1830,
        "y": 420,
        "width": 240
      },
      {
        "x": 2320,
        "y": 410,
        "width": 240
      },
      {
        "x": 2810,
        "y": 420,
        "width": 240
      }
    ]
  },
  "monsters": [
    {
      "type": "tissue",
      "x": 477.5,
      "platform": 0
    },
    {
      "type": "straw",
      "x": 508.125,
      "platform": -1
    },
    {
      "type": "chopsticks",
      "x": 686.25,
      "platform": -1
    },
    {
      "type": "wrapper",
      "x": 967.5,
      "platform": 1
    },
    {
      "type": "banana",
      "x": 1042.5,
      "platform": -1
    },
    {
      "type": "orange",
      "x": 1220.625,
      "platform": -1
    },
    {
      "type": "rice",
      "x": 1457.5,
      "platform": 2
    },
    {
      "type": "leaf",
      "x": 1576.875,
      "platform": -1
    },
    {
      "type": "tissue",
      "x": 1755.0,
      "platform": -1
    },
    {
      "type": "straw",
      "x": 1947.5,
      "platform": 3
    },
    {
      "type": "chopsticks",
      "x": 2111.25,
      "platform": -1
    },
    {
      "type": "wrapper",
      "x": 2289.375,
      "platform": -1
    },
    {
      "type": "banana",
      "x": 2437.5,
      "platform": 4
    },
    {
      "type": "orange",
      "x": 2645.625,
      "platform": -1
    },
    {
      "type": "rice",
      "x": 2823.75,
      "platform": -1
    },
    {
      "type": "leaf",
      "x": 2927.5,
      "platform": 5
    }
  ],
  "heals": [
    {
      "x": 550,
      "amount": 25
    },
    {
      "x": 1150,
      "amount": 25
    },
    {
      "x": 1750,
      "amount": 25
    },
    {
      "x": 2350,
      "amount": 25
    }
  ],
  "chests": [
    {
      "x": 800,
      "questionIds": [
        "q_tissue",
        "q_straw",
        "q_chopsticks",
        "q_wrapper",
        "q_banana",
        "q_orange",
        "q_rice",
        "q_leaf"
      ]
    },
    {
      "x": 1450,
      "questionIds": [
        "q_tissue",
        "q_straw",
        "q_chopsticks",
        "q_wrapper",
        "q_banana",
        "q_orange",
        "q_rice",
        "q_leaf"
      ]
    },
    {
      "x": 2100,
      "questionIds": [
        "q_tissue",
        "q_straw",
        "q_chopsticks",
        "q_wrapper",
        "q_banana",
        "q_orange",
        "q_rice",
        "q_leaf"
      ]
    }
  ],
  "boss": {
    "type": "boss05",
    "hp": 260,
    "damage": 11,
    "speed": 40,
    "attackRange": 100,
    "attackInterval": 2.4,
    "windup": 0.75,
    "recovery": 0.65,
    "entryHeal": 40
  },
  "sorting": {
    "count": 8,
    "pool": [
      "tissue",
      "straw",
      "chopsticks",
      "wrapper",
      "banana",
      "orange",
      "rice",
      "leaf"
    ]
  },
  "background": "assets/img/backgrounds/level05.svg",
  "monsterDefaults": {
    "hp": 75,
    "damage": 8,
    "speed": 58,
    "patrolRange": 85,
    "spacing": 46
  }
};
