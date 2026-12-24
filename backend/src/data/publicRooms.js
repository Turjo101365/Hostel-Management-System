const PUBLIC_ROOM_CATEGORIES = ["single", "double", "triple", "shared"];

const PUBLIC_ROOM_CATEGORY_LABELS = {
  single: "Single Room",
  double: "Double Room",
  triple: "Triple Room",
  shared: "Shared Room",
};

const PUBLIC_ROOM_IMAGE_PATCHES = [
  {
    title: "Window View Single",
    image:
      "https://images.unsplash.com/photo-1560185007-cde436f6a4d0?auto=format&fit=crop&w=1200&q=80",
  },
  {
    title: "Study Hub Triple",
    image:
      "https://images.unsplash.com/photo-1566665797739-1674de7a421a?auto=format&fit=crop&w=1200&q=80",
  },
  {
    title: "Campus Triple Zone",
    image:
      "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1200&q=80",
  },
  {
    title: "Budget Shared Hall",
    image:
      "https://images.unsplash.com/photo-1519710164239-da123dc03ef4?auto=format&fit=crop&w=1200&q=80",
  },
];

const PUBLIC_ROOM_SHOWCASE_TEMPLATES = {
  single: [
    {
      title: "Solo Study Suite",
      capacity: "Capacity: 1 person",
      priceMin: 460,
      priceMax: 540,
      priceUnit: "/ month",
      description: "Quiet private room with a single bed, personal desk, and soft warm lighting.",
      image:
        "https://images.unsplash.com/photo-1631049307264-da0ec9d70304?auto=format&fit=crop&w=1200&q=80",
    },
    {
      title: "Quiet Corner Single",
      capacity: "Capacity: 1 person",
      priceMin: 480,
      priceMax: 590,
      priceUnit: "/ month",
      description: "Minimalist private room designed for focused study and low-noise living.",
      image:
        "https://images.unsplash.com/photo-1505693314120-0d443867891c?auto=format&fit=crop&w=1200&q=80",
    },
    {
      title: "Classic Solo Room",
      capacity: "Capacity: 1 person",
      priceMin: 430,
      priceMax: 500,
      priceUnit: "/ month",
      description: "Budget-friendly private stay with essential storage and comfortable bedding.",
      image:
        "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1200&q=80",
    },
    {
      title: "Premium Single Loft",
      capacity: "Capacity: 1 person",
      priceMin: 520,
      priceMax: 650,
      priceUnit: "/ month",
      description: "Spacious single room with upgraded interior finish and bright window corner.",
      image:
        "https://images.unsplash.com/photo-1484154218962-a197022b5858?auto=format&fit=crop&w=1200&q=80",
    },
    {
      title: "Serene Study Pod",
      capacity: "Capacity: 1 person",
      priceMin: 450,
      priceMax: 530,
      priceUnit: "/ month",
      description: "Compact and calm room layout ideal for independent daily routines.",
      image:
        "https://images.unsplash.com/photo-1560185007-cde436f6a4d0?auto=format&fit=crop&w=1200&q=80",
    },
    {
      title: "Window View Single",
      capacity: "Capacity: 1 person",
      priceMin: 500,
      priceMax: 620,
      priceUnit: "/ month",
      description: "Single occupancy room with city-view window, desk, and full-height wardrobe.",
      image:
        "https://images.unsplash.com/photo-1560185007-cde436f6a4d0?auto=format&fit=crop&w=1200&q=80",
    },
    {
      title: "Focus Elite Single",
      capacity: "Capacity: 1 person",
      priceMin: 540,
      priceMax: 680,
      priceUnit: "/ month",
      description: "Premium one-person room for students who want privacy and an elevated setup.",
      image:
        "https://images.unsplash.com/photo-1505691938895-1758d7feb511?auto=format&fit=crop&w=1200&q=80",
    },
  ],
  double: [
    {
      title: "Twin Comfort Room",
      capacity: "Capacity: 2 people",
      priceMin: 300,
      priceMax: 380,
      priceUnit: "/ person / month",
      description: "Two-bed shared room with separate desks and balanced movement space.",
      image:
        "https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=1200&q=80",
    },
    {
      title: "Partner Study Double",
      capacity: "Capacity: 2 people",
      priceMin: 330,
      priceMax: 420,
      priceUnit: "/ person / month",
      description: "Practical two-person setup for roommates with mixed study schedules.",
      image:
        "https://images.unsplash.com/photo-1611892440504-42a792e24d32?auto=format&fit=crop&w=1200&q=80",
    },
    {
      title: "Urban Twin Space",
      capacity: "Capacity: 2 people",
      priceMin: 340,
      priceMax: 430,
      priceUnit: "/ person / month",
      description: "Shared room with dual storage units and clean modern interior styling.",
      image:
        "https://images.unsplash.com/photo-1554995207-c18c203602cb?auto=format&fit=crop&w=1200&q=80",
    },
    {
      title: "Courtyard Double",
      capacity: "Capacity: 2 people",
      priceMin: 315,
      priceMax: 395,
      priceUnit: "/ person / month",
      description: "Comfortable two-bed room with a shared wardrobe and long study desk.",
      image:
        "https://images.unsplash.com/photo-1496417263034-38ec4f0b665a?auto=format&fit=crop&w=1200&q=80",
    },
    {
      title: "Smart Twin Studio",
      capacity: "Capacity: 2 people",
      priceMin: 325,
      priceMax: 410,
      priceUnit: "/ person / month",
      description: "Efficiently arranged room with strong natural light and tidy storage.",
      image:
        "https://images.unsplash.com/photo-1512918728675-ed5a9ecdebfd?auto=format&fit=crop&w=1200&q=80",
    },
    {
      title: "Balanced Buddy Room",
      capacity: "Capacity: 2 people",
      priceMin: 305,
      priceMax: 390,
      priceUnit: "/ person / month",
      description: "A value-friendly double room with two beds and organized shared space.",
      image:
        "https://images.unsplash.com/photo-1486304873000-235643847519?auto=format&fit=crop&w=1200&q=80",
    },
    {
      title: "Premium Twin Suite",
      capacity: "Capacity: 2 people",
      priceMin: 360,
      priceMax: 460,
      priceUnit: "/ person / month",
      description: "Higher-end double room with polished finish and wider study area.",
      image:
        "https://images.unsplash.com/photo-1501183638710-841dd1904471?auto=format&fit=crop&w=1200&q=80",
    },
  ],
  triple: [
    {
      title: "Trio Standard Room",
      capacity: "Capacity: 3 people",
      priceMin: 240,
      priceMax: 320,
      priceUnit: "/ person / month",
      description: "Three-bed room with grouped study setup and practical storage points.",
      image:
        "https://images.unsplash.com/photo-1566665797739-1674de7a421a?auto=format&fit=crop&w=1200&q=80",
    },
    {
      title: "Group Plus Triple",
      capacity: "Capacity: 3 people",
      priceMin: 260,
      priceMax: 350,
      priceUnit: "/ person / month",
      description: "Social room category suited to students who enjoy active shared living.",
      image:
        "https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=1200&q=80",
    },
    {
      title: "Study Hub Triple",
      capacity: "Capacity: 3 people",
      priceMin: 255,
      priceMax: 340,
      priceUnit: "/ person / month",
      description: "Includes three desks, wall shelves, and comfortable shared floor area.",
      image:
        "https://images.unsplash.com/photo-1566665797739-1674de7a421a?auto=format&fit=crop&w=1200&q=80",
    },
    {
      title: "Budget Trio Stay",
      capacity: "Capacity: 3 people",
      priceMin: 220,
      priceMax: 300,
      priceUnit: "/ person / month",
      description: "Cost-friendly triple occupancy with essential furniture and cozy beds.",
      image:
        "https://images.unsplash.com/photo-1584132967334-10e028bd69f7?auto=format&fit=crop&w=1200&q=80",
    },
    {
      title: "Campus Triple Zone",
      capacity: "Capacity: 3 people",
      priceMin: 250,
      priceMax: 335,
      priceUnit: "/ person / month",
      description: "Designed for collaborative routines with reliable shared utility space.",
      image:
        "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1200&q=80",
    },
    {
      title: "Bright Trio Corner",
      capacity: "Capacity: 3 people",
      priceMin: 265,
      priceMax: 355,
      priceUnit: "/ person / month",
      description: "Well-lit room with three beds and coordinated storage for daily comfort.",
      image:
        "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1200&q=80",
    },
    {
      title: "Premier Triple Room",
      capacity: "Capacity: 3 people",
      priceMin: 280,
      priceMax: 370,
      priceUnit: "/ person / month",
      description: "Enhanced triple room with upgraded furnishing and organized layout flow.",
      image:
        "https://images.unsplash.com/photo-1505691938895-1758d7feb511?auto=format&fit=crop&w=1200&q=80",
    },
  ],
  shared: [
    {
      title: "Shared Hall Classic",
      capacity: "Capacity: 4+ people",
      priceMin: 170,
      priceMax: 250,
      priceUnit: "/ person / month",
      description: "Community-style room with multiple beds and practical shared storage racks.",
      image:
        "https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=1200&q=80",
    },
    {
      title: "Social Shared Wing",
      capacity: "Capacity: 4+ people",
      priceMin: 180,
      priceMax: 270,
      priceUnit: "/ person / month",
      description: "Great for residents who prefer social, affordable group accommodation.",
      image:
        "https://images.unsplash.com/photo-1521783593447-5702b9bfd267?auto=format&fit=crop&w=1200&q=80",
    },
    {
      title: "Economy Shared Zone",
      capacity: "Capacity: 4+ people",
      priceMin: 160,
      priceMax: 230,
      priceUnit: "/ person / month",
      description: "Large occupancy setup with essential comfort and shared utility areas.",
      image:
        "https://images.unsplash.com/photo-1631679706909-1844bbd07221?auto=format&fit=crop&w=1200&q=80",
    },
    {
      title: "Shared Plus Dorm",
      capacity: "Capacity: 4+ people",
      priceMin: 190,
      priceMax: 280,
      priceUnit: "/ person / month",
      description: "Improved dorm layout with better ventilation and flexible common storage.",
      image:
        "https://images.unsplash.com/photo-1578683010236-d716f9a3f461?auto=format&fit=crop&w=1200&q=80",
    },
    {
      title: "Community Loft Shared",
      capacity: "Capacity: 4+ people",
      priceMin: 175,
      priceMax: 260,
      priceUnit: "/ person / month",
      description: "Loft-inspired shared room with multi-bed arrangement and central aisle.",
      image:
        "https://images.unsplash.com/photo-1519710164239-da123dc03ef4?auto=format&fit=crop&w=1200&q=80",
    },
    {
      title: "Open Dorm Study Bay",
      capacity: "Capacity: 4+ people",
      priceMin: 185,
      priceMax: 275,
      priceUnit: "/ person / month",
      description: "Shared room with grouped desks, reading lights, and community atmosphere.",
      image:
        "https://images.unsplash.com/photo-1464890100898-a385f744067f?auto=format&fit=crop&w=1200&q=80",
    },
    {
      title: "Budget Shared Hall",
      capacity: "Capacity: 4+ people",
      priceMin: 155,
      priceMax: 220,
      priceUnit: "/ person / month",
      description: "Most affordable shared option with clean setup and daily essentials.",
      image:
        "https://images.unsplash.com/photo-1519710164239-da123dc03ef4?auto=format&fit=crop&w=1200&q=80",
    },
  ],
};

const getRandomUnavailableIndexSet = (totalRooms) => {
  if (!Number.isInteger(totalRooms) || totalRooms <= 1) {
    return new Set();
  }

  const targetUnavailableCount = Math.floor(Math.random() * 3) + 1;
  const unavailableCount = Math.min(targetUnavailableCount, totalRooms - 1);
  const unavailableIndexes = new Set();

  while (unavailableIndexes.size < unavailableCount) {
    unavailableIndexes.add(Math.floor(Math.random() * totalRooms));
  }

  return unavailableIndexes;
};

const buildPublicRoomSeedRows = () => {
  const rows = [];
  let nextRoomId = 1;

  for (const category of PUBLIC_ROOM_CATEGORIES) {
    const templateRows = PUBLIC_ROOM_SHOWCASE_TEMPLATES[category] || [];
    const unavailableIndexes = getRandomUnavailableIndexSet(templateRows.length);

    templateRows.forEach((template, index) => {
      rows.push({
        id: nextRoomId,
        category,
        title: template.title,
        capacity: template.capacity,
        priceMin: template.priceMin,
        priceMax: template.priceMax,
        priceUnit: template.priceUnit,
        description: template.description,
        image: template.image,
        isAvailable: !unavailableIndexes.has(index),
        sortOrder: index + 1,
      });

      nextRoomId += 1;
    });
  }

  return rows;
};

module.exports = {
  PUBLIC_ROOM_CATEGORIES,
  PUBLIC_ROOM_CATEGORY_LABELS,
  PUBLIC_ROOM_IMAGE_PATCHES,
  PUBLIC_ROOM_SHOWCASE_TEMPLATES,
  getRandomUnavailableIndexSet,
  buildPublicRoomSeedRows,
};
