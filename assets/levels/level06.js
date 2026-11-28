export default {
  "id": 6,
  "name": "美食街",
  "categories": [
    "paperContainer",
    "food",
    "general"
  ],
  "weapons": [
    "lunch",
    "banana",
    "tissue"
  ],
  "map": {
    "width": 3740,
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
      "x": 501.66666666666663,
      "platform": -1
    },
    {
      "type": "chopsticks",
      "x": 673.3333333333333,
      "platform": -1
    },
    {
      "type": "wrapper",
      "x": 967.5,
      "platform": 1
    },
    {
      "type": "banana",
      "x": 1016.6666666666666,
      "platform": -1
    },
    {
      "type": "orange",
      "x": 1188.3333333333335,
      "platform": -1
    },
    {
      "type": "rice",
      "x": 1457.5,
      "platform": 2
    },
    {
      "type": "leaf",
      "x": 1531.6666666666667,
      "platform": -1
    },
    {
      "type": "lunch",
      "x": 1703.3333333333333,
      "platform": -1
    },
    {
      "type": "paperCup",
      "x": 1947.5,
      "platform": 3
    },
    {
      "type": "paperBowl",
      "x": 2046.6666666666667,
      "platform": -1
    },
    {
      "type": "tissue",
      "x": 2218.333333333333,
      "platform": -1
    },
    {
      "type": "straw",
      "x": 2437.5,
      "platform": 4
    },
    {
      "type": "chopsticks",
      "x": 2561.6666666666665,
      "platform": -1
    },
    {
      "type": "wrapper",
      "x": 2733.3333333333335,
      "platform": -1
    },
    {
      "type": "banana",
      "x": 2927.5,
      "platform": 5
    },
    {
      "type": "orange",
      "x": 3076.6666666666665,
      "platform": -1
    },
    {
      "type": "rice",
      "x": 3248.3333333333335,
      "platform": -1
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
        "q_leaf",
        "q_lunch",
        "q_paperCup",
        "q_paperBowl",
        "extra_paperContainer"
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
        "q_leaf",
        "q_lunch",
        "q_paperCup",
        "q_paperBowl",
        "extra_paperContainer"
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
        "q_leaf",
        "q_lunch",
        "q_paperCup",
        "q_paperBowl",
        "extra_paperContainer"
      ]
    },
    {
      "x": 2750,
      "questionIds": [
        "q_tissue",
        "q_straw",
        "q_chopsticks",
        "q_wrapper",
        "q_banana",
        "q_orange",
        "q_rice",
        "q_leaf",
        "q_lunch",
        "q_paperCup",
        "q_paperBowl",
        "extra_paperContainer"
      ]
    }
  ],
  "boss": {
    "type": "boss06",
    "hp": 280,
    "damage": 12,
    "speed": 41,
    "attackRange": 100,
    "attackInterval": 2.4,
    "windup": 0.75,
    "recovery": 0.65,
    "entryHeal": 40
  },
  "sorting": {
    "count": 11,
    "pool": [
      "tissue",
      "straw",
      "chopsticks",
      "wrapper",
      "banana",
      "orange",
      "rice",
      "leaf",
      "lunch",
      "paperCup",
      "paperBowl"
    ]
  },
  "background": "assets/img/backgrounds/level06.svg",
  "monsterDefaults": {
    "hp": 78,
    "damage": 8,
    "speed": 60,
    "patrolRange": 85,
    "spacing": 46
  }
};
