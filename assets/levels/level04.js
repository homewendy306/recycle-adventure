export default {
  "id": 4,
  "name": "校園花園",
  "categories": [
    "glass",
    "general"
  ],
  "weapons": [
    "glassBottle",
    "tissue"
  ],
  "map": {
    "width": 3260,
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
      "x": 516.4285714285714,
      "platform": -1
    },
    {
      "type": "chopsticks",
      "x": 702.8571428571429,
      "platform": -1
    },
    {
      "type": "wrapper",
      "x": 967.5,
      "platform": 1
    },
    {
      "type": "glassBottle",
      "x": 1075.7142857142858,
      "platform": -1
    },
    {
      "type": "jam",
      "x": 1262.142857142857,
      "platform": -1
    },
    {
      "type": "sauce",
      "x": 1457.5,
      "platform": 2
    },
    {
      "type": "tissue",
      "x": 1635.0,
      "platform": -1
    },
    {
      "type": "straw",
      "x": 1821.4285714285713,
      "platform": -1
    },
    {
      "type": "chopsticks",
      "x": 1947.5,
      "platform": 3
    },
    {
      "type": "wrapper",
      "x": 2194.285714285714,
      "platform": -1
    },
    {
      "type": "glassBottle",
      "x": 2380.714285714286,
      "platform": -1
    },
    {
      "type": "jam",
      "x": 2437.5,
      "platform": 4
    },
    {
      "type": "sauce",
      "x": 2753.5714285714284,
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
        "q_glassBottle",
        "q_jam",
        "q_sauce",
        "extra_glass"
      ]
    },
    {
      "x": 1450,
      "questionIds": [
        "q_tissue",
        "q_straw",
        "q_chopsticks",
        "q_wrapper",
        "q_glassBottle",
        "q_jam",
        "q_sauce",
        "extra_glass"
      ]
    },
    {
      "x": 2100,
      "questionIds": [
        "q_tissue",
        "q_straw",
        "q_chopsticks",
        "q_wrapper",
        "q_glassBottle",
        "q_jam",
        "q_sauce",
        "extra_glass"
      ]
    }
  ],
  "boss": {
    "type": "boss04",
    "hp": 240,
    "damage": 11,
    "speed": 40,
    "attackRange": 100,
    "attackInterval": 2.4,
    "windup": 0.75,
    "recovery": 0.65,
    "entryHeal": 40
  },
  "sorting": {
    "count": 7,
    "pool": [
      "tissue",
      "straw",
      "chopsticks",
      "wrapper",
      "glassBottle",
      "jam",
      "sauce"
    ]
  },
  "background": "assets/img/backgrounds/level04.svg",
  "monsterDefaults": {
    "hp": 72,
    "damage": 8,
    "speed": 56,
    "patrolRange": 85,
    "spacing": 46
  }
};
