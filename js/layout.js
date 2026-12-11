/* Offline copy of assets/game/station-layout.json for direct-file preview. */
window.stationLayout = {
  "width": 640,
  "height": 400,
  "spawn": {
    "x": 110,
    "y": 103
  },
  "walkable": [
    {
      "x": 194,
      "y": 82,
      "w": 49,
      "h": 28
    },
    {
      "x": 404,
      "y": 82,
      "w": 49,
      "h": 28
    },
    {
      "x": 194,
      "y": 278,
      "w": 49,
      "h": 28
    },
    {
      "x": 404,
      "y": 278,
      "w": 49,
      "h": 28
    },
    {
      "x": 97,
      "y": 160,
      "w": 28,
      "h": 80
    },
    {
      "x": 306,
      "y": 160,
      "w": 28,
      "h": 80
    },
    {
      "x": 515,
      "y": 160,
      "w": 28,
      "h": 80
    },
    {
      "x": 18,
      "y": 27,
      "w": 184,
      "h": 149
    },
    {
      "x": 228,
      "y": 27,
      "w": 184,
      "h": 149
    },
    {
      "x": 438,
      "y": 27,
      "w": 184,
      "h": 149
    },
    {
      "x": 18,
      "y": 222,
      "w": 184,
      "h": 149
    },
    {
      "x": 228,
      "y": 222,
      "w": 184,
      "h": 149
    },
    {
      "x": 438,
      "y": 222,
      "w": 184,
      "h": 149
    }
  ],
  "obstacles": [
    {
      "x": 18,
      "y": 27,
      "w": 184,
      "h": 46
    },
    {
      "x": 40,
      "y": 123,
      "w": 50,
      "h": 25
    },
    {
      "x": 228,
      "y": 27,
      "w": 184,
      "h": 46
    },
    {
      "x": 250,
      "y": 123,
      "w": 50,
      "h": 25
    },
    {
      "x": 438,
      "y": 27,
      "w": 184,
      "h": 46
    },
    {
      "x": 460,
      "y": 123,
      "w": 50,
      "h": 25
    },
    {
      "x": 18,
      "y": 222,
      "w": 75,
      "h": 46
    },
    {
      "x": 127,
      "y": 222,
      "w": 75,
      "h": 46
    },
    {
      "x": 40,
      "y": 318,
      "w": 50,
      "h": 25
    },
    {
      "x": 228,
      "y": 222,
      "w": 75,
      "h": 46
    },
    {
      "x": 337,
      "y": 222,
      "w": 75,
      "h": 46
    },
    {
      "x": 250,
      "y": 318,
      "w": 50,
      "h": 25
    },
    {
      "x": 438,
      "y": 222,
      "w": 75,
      "h": 46
    },
    {
      "x": 547,
      "y": 222,
      "w": 75,
      "h": 46
    },
    {
      "x": 460,
      "y": 318,
      "w": 50,
      "h": 25
    }
  ],
  "rooms": [
    {
      "id": "airlock",
      "title": "Arrivals",
      "x": 18,
      "y": 27,
      "w": 184,
      "h": 149,
      "accent": "#74d7cf"
    },
    {
      "id": "coil",
      "title": "Tesla core",
      "x": 228,
      "y": 27,
      "w": 184,
      "h": 149,
      "accent": "#ffc77f"
    },
    {
      "id": "logic",
      "title": "Logic relay",
      "x": 438,
      "y": 27,
      "w": 184,
      "h": 149,
      "accent": "#b0df8f"
    },
    {
      "id": "crew",
      "title": "Crew quarters",
      "x": 18,
      "y": 222,
      "w": 184,
      "h": 149,
      "accent": "#e6acad"
    },
    {
      "id": "teaching",
      "title": "Teaching deck",
      "x": 228,
      "y": 222,
      "w": 184,
      "h": 149,
      "accent": "#9cb2f3"
    },
    {
      "id": "robotics",
      "title": "Motor bay",
      "x": 438,
      "y": 222,
      "w": 184,
      "h": 149,
      "accent": "#ecac73"
    }
  ],
  "terminals": [
    {
      "room": "airlock",
      "console": {
        "x": 65,
        "y": 135
      },
      "interactFrom": {
        "x": 65,
        "y": 114
      },
      "lamp": {
        "x": 190,
        "y": 81
      }
    },
    {
      "room": "coil",
      "console": {
        "x": 275,
        "y": 135
      },
      "interactFrom": {
        "x": 275,
        "y": 114
      },
      "lamp": {
        "x": 400,
        "y": 81
      }
    },
    {
      "room": "logic",
      "console": {
        "x": 485,
        "y": 135
      },
      "interactFrom": {
        "x": 485,
        "y": 114
      },
      "lamp": {
        "x": 610,
        "y": 81
      }
    },
    {
      "room": "crew",
      "console": {
        "x": 65,
        "y": 330
      },
      "interactFrom": {
        "x": 65,
        "y": 309
      },
      "lamp": {
        "x": 190,
        "y": 276
      }
    },
    {
      "room": "teaching",
      "console": {
        "x": 275,
        "y": 330
      },
      "interactFrom": {
        "x": 275,
        "y": 309
      },
      "lamp": {
        "x": 400,
        "y": 276
      }
    },
    {
      "room": "robotics",
      "console": {
        "x": 485,
        "y": 330
      },
      "interactFrom": {
        "x": 485,
        "y": 309
      },
      "lamp": {
        "x": 610,
        "y": 276
      }
    }
  ]
};
