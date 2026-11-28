export default {
  "id": 7,
  "name": "校慶廣場",
  "categories": [
    "paper",
    "paperContainer",
    "general"
  ],
  "weapons": [
    "cardboard",
    "paperCup",
    "straw"
  ],
  "map": {
    "width": 3980,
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
      },
      {
        "x": 3300,
        "y": 410,
        "width": 240
      }
    ]
  },
  "monsters": [
    {
      "type": "newspaper",
      "x": 477.5,
      "platform": 0
    },
    {
      "type": "cardboard",
      "x": 496.5,
      "platform": -1
    },
    {
      "type": "exam",
      "x": 663.0,
      "platform": -1
    },
    {
      "type": "notebook",
      "x": 967.5,
      "platform": 1
    },
    {
      "type": "tissue",
      "x": 996.0,
      "platform": -1
    },
    {
      "type": "straw",
      "x": 1162.5,
      "platform": -1
    },
    {
      "type": "chopsticks",
      "x": 1457.5,
      "platform": 2
    },
    {
      "type": "wrapper",
      "x": 1495.5,
      "platform": -1
    },
    {
      "type": "lunch",
      "x": 1662.0,
      "platform": -1
    },
    {
      "type": "paperCup",
      "x": 1947.5,
      "platform": 3
    },
    {
      "type": "paperBowl",
      "x": 1995.0,
      "platform": -1
    },
    {
      "type": "newspaper",
      "x": 2161.5,
      "platform": -1
    },
    {
      "type": "cardboard",
      "x": 2437.5,
      "platform": 4
    },
    {
      "type": "exam",
      "x": 2494.5,
      "platform": -1
    },
    {
      "type": "notebook",
      "x": 2661.0,
      "platform": -1
    },
    {
      "type": "tissue",
      "x": 2927.5,
      "platform": 5
    },
    {
      "type": "straw",
      "x": 2994.0,
      "platform": -1
    },
    {
      "type": "chopsticks",
      "x": 3160.5,
      "platform": -1
    },
    {
      "type": "wrapper",
      "x": 3417.5,
      "platform": 6
    },
    {
      "type": "lunch",
      "x": 3493.5,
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
        "q_newspaper",
        "q_cardboard",
        "q_exam",
        "q_notebook",
        "q_tissue",
        "q_straw",
        "q_chopsticks",
        "q_wrapper",
        "q_lunch",
        "q_paperCup",
        "q_paperBowl",
        "extra_paperContainer"
      ]
    },
    {
      "x": 1450,
      "questionIds": [
        "q_newspaper",
        "q_cardboard",
        "q_exam",
        "q_notebook",
        "q_tissue",
        "q_straw",
        "q_chopsticks",
        "q_wrapper",
        "q_lunch",
        "q_paperCup",
        "q_paperBowl",
        "extra_paperContainer"
      ]
    },
    {
      "x": 2100,
      "questionIds": [
        "q_newspaper",
        "q_cardboard",
        "q_exam",
        "q_notebook",
        "q_tissue",
        "q_straw",
        "q_chopsticks",
        "q_wrapper",
        "q_lunch",
        "q_paperCup",
        "q_paperBowl",
        "extra_paperContainer"
      ]
    },
    {
      "x": 2750,
      "questionIds": [
        "q_newspaper",
        "q_cardboard",
        "q_exam",
        "q_notebook",
        "q_tissue",
        "q_straw",
        "q_chopsticks",
        "q_wrapper",
        "q_lunch",
        "q_paperCup",
        "q_paperBowl",
        "extra_paperContainer"
      ]
    }
  ],
  "boss": {
    "type": "boss07",
    "hp": 300,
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
      "newspaper",
      "cardboard",
      "exam",
      "notebook",
      "tissue",
      "straw",
      "chopsticks",
      "wrapper",
      "lunch",
      "paperCup",
      "paperBowl"
    ]
  },
  "background": "assets/img/backgrounds/level07.svg",
  "monsterDefaults": {
    "hp": 81,
    "damage": 8,
    "speed": 62,
    "patrolRange": 85,
    "spacing": 46
  }
};
