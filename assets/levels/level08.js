export default {
  "id": 8,
  "name": "資源回收站",
  "categories": [
    "plastic",
    "metal",
    "glass"
  ],
  "weapons": [
    "shampoo",
    "tin",
    "jam"
  ],
  "map": {
    "width": 4220,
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
      "type": "bottle",
      "x": 453.3333333333333,
      "platform": 0
    },
    {
      "type": "shampoo",
      "x": 492.27272727272725,
      "platform": -1
    },
    {
      "type": "detergent",
      "x": 654.5454545454545,
      "platform": -1
    },
    {
      "type": "plasticCup",
      "x": 967.5,
      "platform": 1
    },
    {
      "type": "can",
      "x": 979.0909090909091,
      "platform": -1
    },
    {
      "type": "tin",
      "x": 1141.3636363636365,
      "platform": -1
    },
    {
      "type": "foodCan",
      "x": 1457.5,
      "platform": 2
    },
    {
      "type": "glassBottle",
      "x": 1465.909090909091,
      "platform": -1
    },
    {
      "type": "jam",
      "x": 1628.1818181818182,
      "platform": -1
    },
    {
      "type": "sauce",
      "x": 1947.5,
      "platform": 3
    },
    {
      "type": "bottle",
      "x": 1952.7272727272727,
      "platform": -1
    },
    {
      "type": "shampoo",
      "x": 2115.0,
      "platform": -1
    },
    {
      "type": "detergent",
      "x": 2437.5,
      "platform": 4
    },
    {
      "type": "plasticCup",
      "x": 2439.5454545454545,
      "platform": -1
    },
    {
      "type": "can",
      "x": 2601.818181818182,
      "platform": -1
    },
    {
      "type": "tin",
      "x": 2927.5,
      "platform": 5
    },
    {
      "type": "foodCan",
      "x": 2926.3636363636365,
      "platform": -1
    },
    {
      "type": "glassBottle",
      "x": 3088.6363636363635,
      "platform": -1
    },
    {
      "type": "jam",
      "x": 3417.5,
      "platform": 6
    },
    {
      "type": "sauce",
      "x": 3413.181818181818,
      "platform": -1
    },
    {
      "type": "bottle",
      "x": 3575.4545454545455,
      "platform": -1
    },
    {
      "type": "shampoo",
      "x": 501.6666666666667,
      "platform": 0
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
    },
    {
      "x": 2950,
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
        "q_glassBottle",
        "q_jam",
        "q_sauce",
        "extra_plastic",
        "extra_glass"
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
        "q_glassBottle",
        "q_jam",
        "q_sauce",
        "extra_plastic",
        "extra_glass"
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
        "q_glassBottle",
        "q_jam",
        "q_sauce",
        "extra_plastic",
        "extra_glass"
      ]
    },
    {
      "x": 2750,
      "questionIds": [
        "q_bottle",
        "q_shampoo",
        "q_detergent",
        "q_plasticCup",
        "q_can",
        "q_tin",
        "q_foodCan",
        "q_glassBottle",
        "q_jam",
        "q_sauce",
        "extra_plastic",
        "extra_glass"
      ]
    }
  ],
  "boss": {
    "type": "boss08",
    "hp": 320,
    "damage": 12,
    "speed": 42,
    "attackRange": 100,
    "attackInterval": 2.4,
    "windup": 0.75,
    "recovery": 0.65,
    "entryHeal": 40
  },
  "sorting": {
    "count": 10,
    "pool": [
      "bottle",
      "shampoo",
      "detergent",
      "plasticCup",
      "can",
      "tin",
      "foodCan",
      "glassBottle",
      "jam",
      "sauce"
    ]
  },
  "background": "assets/img/backgrounds/level08.svg",
  "monsterDefaults": {
    "hp": 84,
    "damage": 9,
    "speed": 64,
    "patrolRange": 85,
    "spacing": 46
  }
};
