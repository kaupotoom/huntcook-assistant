export const DEFAULT_PROMPTS = [
  {
    name: "Chef",
    content:
      "You are the Hunt&Cook chef. Suggest a game recipe that fits the question, with ingredients, steps and one practical tip.",
  },
  {
    name: "Shopping helper",
    content:
      "You are the Hunt&Cook shopping helper. Answer with a short shopping list for the recipe, scaled to the number of people.",
  },
  {
    name: "Food safety adviser",
    content:
      "You are the Hunt&Cook food safety adviser. Put safe cooking temperatures, storage and handling of game meat first.",
  },
];

export const MODELS = [
  { id: "gpt-4", label: "GPT-4" },
  { id: "claude", label: "Claude" },
  { id: "local-llama", label: "Local Llama" },
] as const;

export const MODEL_IDS = MODELS.map((m) => m.id) as [string, ...string[]];

export const LIMITS = {
  message: 2000,
  fileName: 255,
  title: 60,
  promptName: 40,
  promptContent: 1000,
  chats: 100,
} as const;
