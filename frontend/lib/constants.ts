import type { HobbyVariant, Place } from "./types";

export const MALAYSIAN_CITIES = [
  "Kuala Lumpur",
  "Petaling Jaya",
  "Shah Alam",
  "Subang Jaya",
  "Johor Bahru",
  "George Town",
  "Ipoh",
  "Kuching",
  "Kota Kinabalu",
  "Melaka",
  "Seremban",
  "Kuantan",
  "Kota Bharu",
  "Alor Setar",
  "Miri",
  "Sandakan",
  "Putrajaya",
  "Cyberjaya",
];

export const CITY_COORDS: Record<string, [number, number]> = {
  "Kuala Lumpur": [3.139, 101.6869],
  "Petaling Jaya": [3.1073, 101.6067],
  "Shah Alam": [3.0738, 101.5183],
  "Subang Jaya": [3.0567, 101.5851],
  "Johor Bahru": [1.4927, 103.7414],
  "George Town": [5.4141, 100.3288],
  Ipoh: [4.5975, 101.0901],
  Kuching: [1.5533, 110.3592],
  "Kota Kinabalu": [5.9804, 116.0735],
  Melaka: [2.1896, 102.2501],
  Seremban: [2.7258, 101.9424],
  Kuantan: [3.8077, 103.326],
  "Kota Bharu": [6.1254, 102.2381],
  "Alor Setar": [6.1248, 100.3678],
  Miri: [4.3995, 113.9914],
  Sandakan: [5.8394, 118.1172],
  Putrajaya: [2.9264, 101.6964],
  Cyberjaya: [2.9225, 101.655],
};

export const HOBBIES = [
  { name: "Painting", icon: "Palette", prompt: "I want to try painting" },
  { name: "Music", icon: "Music", prompt: "I want to learn music" },
  { name: "Fitness", icon: "Dumbbell", prompt: "I want to start a fitness hobby" },
  { name: "Gaming", icon: "Gamepad2", prompt: "I want to try gaming as a hobby" },
  { name: "Photography", icon: "Camera", prompt: "I want to try photography" },
  { name: "Craft", icon: "Scissors", prompt: "I want to learn a craft hobby" },
  { name: "Gardening", icon: "Sprout", prompt: "I want to start gardening" },
  { name: "Cooking", icon: "ChefHat", prompt: "I want to learn cooking" },
];

const defaults: HobbyVariant[] = [
  {
    name: "Beginner Essentials",
    description: "A practical starter path with accessible tools and forgiving materials.",
    difficulty: "easy",
    estimated_cost_myr: { min: 120, max: 450 },
  },
  {
    name: "Creative Studio",
    description: "A richer setup with more room to experiment and grow.",
    difficulty: "moderate",
    estimated_cost_myr: { min: 250, max: 800 },
  },
  {
    name: "Performance Track",
    description: "A focused path for learners who want durable gear from day one.",
    difficulty: "challenging",
    estimated_cost_myr: { min: 500, max: 1500 },
  },
];

export const VARIANT_PRESETS: Record<string, HobbyVariant[]> = {
  Painting: [
    {
      name: "Watercolor",
      description: "Gentle, portable, and easy to clean. Good for sketchbooks and travel.",
      difficulty: "easy",
      estimated_cost_myr: { min: 120, max: 400 },
    },
    {
      name: "Acrylic",
      description: "Fast drying, versatile, and beginner friendly for canvas work.",
      difficulty: "easy",
      estimated_cost_myr: { min: 150, max: 500 },
    },
    {
      name: "Oil Painting",
      description: "Rich colors and classic blending, with more setup and cleanup.",
      difficulty: "moderate",
      estimated_cost_myr: { min: 240, max: 900 },
    },
  ],
  Photography: [
    {
      name: "Phone Photography",
      description: "Composition, lighting, and editing using the camera you already own.",
      difficulty: "easy",
      estimated_cost_myr: { min: 80, max: 350 },
    },
    {
      name: "Mirrorless Basics",
      description: "A dedicated camera path for portraits, streets, and travel.",
      difficulty: "moderate",
      estimated_cost_myr: { min: 1200, max: 3500 },
    },
    {
      name: "Film Photography",
      description: "Slower, tactile shooting with recurring film and lab costs.",
      difficulty: "challenging",
      estimated_cost_myr: { min: 350, max: 1200 },
    },
  ],
};

export function variantsFor(hobby: string) {
  return VARIANT_PRESETS[hobby] ?? defaults;
}

export function fallbackPlaces(city: string, hobby: string): Place[] {
  const [lat, lng] = CITY_COORDS[city] ?? CITY_COORDS["Kuala Lumpur"];
  return [
    {
      name: `${city} Hobby Supply`,
      type: "store",
      relevance: `Supplies and starter materials for ${hobby || "your hobby"}.`,
      distance_km: 1.2,
      lat: lat + 0.01,
      lng: lng + 0.01,
    },
    {
      name: `${city} Community Workshop`,
      type: "workshop",
      relevance: "Beginner classes and weekend meetups.",
      distance_km: 3.4,
      lat: lat - 0.012,
      lng: lng + 0.014,
    },
    {
      name: `${city} Learning Studio`,
      type: "class",
      relevance: "Structured lessons for first-time learners.",
      distance_km: 5,
      lat: lat + 0.016,
      lng: lng - 0.012,
    },
  ];
}
