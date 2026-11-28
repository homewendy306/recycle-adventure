export default {
  "id": 3,
  "name": "販賣機區",
  "categories": [
    "metal",
    "plastic"
  ],
  "weapons": [
    "can",
    "bottle"
  ],
  "map": {
    "width": 3020,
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
      "type": "bottle",
      "x": 477.5,
      "platform": 0
    },
    {
      "type": "shampoo",
      "x": 527.5,
      "platform": -1
    },
    {
      "type": "detergent",
      "x": 725.0,
      "platform": -1
    },
    {
      "type": "plasticCup",
      "x": 967.5,
      "platform": 1
    },
    {
      "type": "can",
      "x": 1120.0,
      "platform": -1
    },
    {
      "type": "tin",
      "x": 1317.5,
      "platform": -1
    },
    {
      "type": "foodCan",
      "x": 1457.5,
      "platform": 2
    },
    {
      "type": "bottle",
      "x": 1712.5,
      "platform": -1
    },
    {
      "type": "shampoo",
      "x": 1910.0,
      "platform": -1
    },
    {
      "type": "detergent",
      "x": 1947.5,
      "platform": 3
    },
    {
      "type": "plasticCup",
      "x": 2305.0,
      "platform": -1
    },
    {
      "type": "can",
      "x": 2502.5,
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
    }
  ],
  "chests": [
    {
      "x": 800,
      "questionIds": [
        "q_bottle",
        "q_shampoo",
        "q_detergent",
        "q_plasticCup",
        "q_can",
        "q_tin",
        "q_foodCan",
        "extra_plastic"
      ]
    },
    {
      "x": 1450,
      "questionIds": [
        "q_bottle",
        "q_shampoo",
        "q_detergent",
        "q_plasticCup",
        "q_can",
        "q_tin",
        "q_foodCan",
        "extra_plastic"
      ]
    },
    {
      "x": 2100,
      "questionIds": [
        "q_bottle",
        "q_shampoo",
        "q_detergent",
        "q_plasticCup",
        "q_can",
        "q_tin",
        "q_foodCan",
        "extra_plastic"
      ]
    }
  ],
  "boss": {
    "type": "boss03",
    "hp": 220,
    "damage": 11,
    "speed": 39,
    "attackRange": 100,
    "attackInterval": 2.4,
    "windup": 0.75,
    "recovery": 0.65,
    "entryHeal": 40
  },
  "sorting": {
    "count": 7,
    "pool": [
      "bottle",
      "shampoo",
      "detergent",
      "plasticCup",
      "can",
      "tin",
      "foodCan"
    ]
  },
  "background": "assets/img/backgrounds/level03.svg",
  "monsterDefaults": {
    "hp": 69,
    "damage": 7,
    "speed": 54,
    "patrolRange": 85,
    "spacing": 46
  }
};
