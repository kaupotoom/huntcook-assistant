/**
 * Simulated AI. No language model is called: the answer is put together from
 * the Hunt&Cook recipe table with simple keyword rules.
 *
 * The chat settings have a visible effect, so that they can be tried out:
 * - model:       wording of the first sentence
 * - prompt:      recipe, shopping list or food safety answer
 * - temperature: 0.3 or lower gives a short answer, 0.7 or higher adds a serving idea
 * - topP:        how many other recipes are suggested (0 to 3)
 */

export type Ingredient = { qty: number | null; unit: string; item: string };

export type RecipeData = {
  slug: string;
  name: string;
  game: string;
  method: string;
  minutes: number;
  servings: number;
  difficulty: string;
  ingredients: Ingredient[];
  steps: string[];
  tip: string;
};

export type AnswerSettings = {
  temperature: number;
  topP: number;
  systemPrompt?: string | null;
  fileName?: string | null;
  /** Recipe of the previous answer, used for follow-up questions. */
  lastRecipeSlug?: string | null;
};

export type Answer = { content: string; recipeSlug: string | null };

type Mode = "recipe" | "shopping" | "safety";

const REPLY_DELAY_MS = 1500;

const GAME_WORDS: [RegExp, string[]][] = [
  [/\b(moose|elk)\b/, ["moose"]],
  [/\broe( deer)?\b/, ["roe deer"]],
  [/\bred deer\b/, ["red deer"]],
  [/\b(deer|venison)\b/, ["red deer", "roe deer"]],
  [/\b(boar|wild pig)\b/, ["wild boar"]],
  [/\bducks?\b/, ["wild duck"]],
  [/\bpheasants?\b/, ["pheasant"]],
  [/\b(hares?|rabbits?)\b/, ["hare"]],
];

const UNKNOWN_GAME = /\b(bear|beaver|goose|geese|grouse|partridge|quail|lynx|badger|seal)\b/;
const BIRDS = ["wild duck", "pheasant"];

const METHOD_WORDS: [RegExp, string][] = [
  [/\b(stew|braised?|casserole|goulash|slow|ragu|ragù)\b/, "braise"],
  [/\b(fry|fried|pan|steaks?|meatballs?)\b/, "fry"],
  [/\b(roast|roasted|oven|ribs)\b/, "roast"],
  [/\b(grill|grilled|bbq|barbecue|burgers?)\b/, "grill"],
  [/\bsoups?\b/, "soup"],
];

const STOP_WORDS = new Set(
  "a an and are can cook cooking do for from have how i in is it make me my of on or please recipe recipes some something that the to want what with would you good dinner meat game wild deer sauce oven under than less minutes people".split(
    " ",
  ),
);

const SERVING_IDEAS: Record<string, string> = {
  braise: "Serve it with mashed root vegetables and lingonberry jam.",
  fry: "Serve it with boiled potatoes and a quick cucumber salad.",
  roast: "Serve it with roasted beetroot and a spoon of horseradish cream.",
  grill: "Serve it with grilled corn and a sharp cabbage salad.",
  soup: "Serve it with dark rye bread and salted butter.",
};

function words(text: string): string[] {
  return (text.toLowerCase().match(/[\p{L}]+/gu) ?? []).filter(
    (word) => word.length > 2 && !STOP_WORDS.has(word),
  );
}

function sameWord(a: string, b: string): boolean {
  const stem = (word: string) => word.replace(/(ies|es|s)$/, "");
  return stem(a) === stem(b);
}

function modeFor(text: string, systemPrompt?: string | null): Mode {
  if (/shopping|buy|ingredients?\b/.test(text)) return "shopping";
  if (/temperature|°|\bsafe|safety|trichin|parasite|\braw\b|\brare\b|freez|fridge|thaw|store\b|storage|leftover/.test(text))
    return "safety";
  const prompt = (systemPrompt ?? "").toLowerCase();
  if (/safety/.test(prompt)) return "safety";
  if (/shopping/.test(prompt)) return "shopping";
  return "recipe";
}

export function parseMinutes(text: string): number | null {
  const hours = text.match(/(\d+(?:[.,]\d+)?)\s*(?:h|hours?)\b/);
  if (hours) return Math.round(parseFloat(hours[1].replace(",", ".")) * 60);
  const minutes = text.match(/(\d+)\s*(?:min|mins|minutes?)\b/);
  if (minutes) return parseInt(minutes[1], 10);
  if (/\bhalf an hour\b/.test(text)) return 30;
  if (/\ban hour\b/.test(text)) return 60;
  if (/\b(quick|fast)\b/.test(text)) return 45;
  return null;
}

export function parsePeople(text: string): number | null {
  const match =
    text.match(/\bfor (\d{1,2})\b(?!\s*(?:h\b|hours?|min|days?|weeks?|months?|°))/) ??
    text.match(/\b(\d{1,2}) (?:people|persons?|guests|servings|portions|of us)\b/);
  const people = match ? parseInt(match[1], 10) : 0;
  return people > 0 ? people : null;
}

/** Things that are bought or added whole, such as eggs and bay leaves. */
const WHOLE_UNITS = ["", "sprigs", "sprig", "slices", "stalk", "cloves"];

function formatQty(qty: number, unit: string): string {
  if (WHOLE_UNITS.includes(unit)) return String(Math.ceil(qty));
  if (qty >= 100) return String(Math.round(qty / 10) * 10);
  if (qty >= 10) return String(Math.round(qty));
  return String(Math.max(0.5, Math.round(qty * 2) / 2));
}

export function ingredientLines(recipe: RecipeData, people: number): string[] {
  const factor = people / recipe.servings;
  return recipe.ingredients.map(({ qty, unit, item }) => {
    if (qty === null) return `- ${item}`;
    return `- ${[formatQty(qty * factor, unit), unit, item].filter(Boolean).join(" ")}`;
  });
}

function duration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const rest = minutes % 60;
  return rest ? `${Math.floor(minutes / 60)} h ${rest} min` : `${minutes / 60} h`;
}

function summary(recipe: RecipeData): string {
  return `**${recipe.name}** (${duration(recipe.minutes)}, ${recipe.difficulty})`;
}

function safeTemperature(game: string): string {
  return BIRDS.includes(game) ? "74 °C" : "71 °C";
}

function safetyAnswer(games: string[]): string {
  const lines = ["**Safe cooking temperatures** (measured in the thickest part)", ""];
  const birdsOnly = games.length > 0 && games.every((g) => BIRDS.includes(g));
  const noBirds = games.length > 0 && !games.some((g) => BIRDS.includes(g));
  if (!birdsOnly) lines.push("- Deer, moose, hare and wild boar, whole or minced: 71 °C");
  if (!noBirds) lines.push("- Wild duck, pheasant and other game birds: 74 °C");
  if (games.length === 0 || games.includes("wild boar")) {
    lines.push(
      "",
      "**Wild boar** can carry the Trichinella parasite. Use only meat that has been tested for it, and never eat it raw or undercooked.",
    );
  }
  lines.push(
    "",
    "**Storage**",
    "",
    "- Keep raw meat at 4 °C or below. Use minced meat and birds within 2 days, and larger cuts within 3 to 5 days.",
    "- Thaw frozen meat in the fridge, not on the counter.",
    "- Use separate boards and knives for raw meat.",
    "",
    "Follow the instructions of your local food authority if they are stricter.",
  );
  return lines.join("\n");
}

type Ranked = { recipe: RecipeData; score: number };

function rank(text: string, recipes: RecipeData[], games: string[]): Ranked[] {
  const methods = METHOD_WORDS.filter(([pattern]) => pattern.test(text)).map(([, m]) => m);
  const asked = words(text);
  return recipes
    .map((recipe) => {
      const nameWords = words(recipe.name);
      const itemWords = recipe.ingredients.flatMap((i) => words(i.item));
      let score = 0;
      if (games.includes(recipe.game)) score += 10;
      if (methods.includes(recipe.method)) score += 3;
      for (const word of new Set(asked)) {
        if (nameWords.some((w) => sameWord(w, word))) score += 4;
        else if (itemWords.some((w) => sameWord(w, word))) score += 2;
      }
      return { recipe, score };
    })
    .sort((a, b) => b.score - a.score || a.recipe.minutes - b.recipe.minutes);
}

const OPENING: Record<string, string> = {
  "gpt-4": "Here is a recipe that fits:",
  claude: "I would cook this one:",
  "local-llama": "Match found:",
};

export function composeAnswer(
  text: string,
  model: string,
  settings: AnswerSettings,
  recipes: RecipeData[],
): Answer {
  const question = text.toLowerCase();
  const mode = modeFor(question, settings.systemPrompt);
  const games = [
    ...new Set(
      // The first match wins for deer, so "roe deer" does not also mean red deer.
      GAME_WORDS.filter(
        ([pattern, names]) =>
          pattern.test(question) &&
          !(names.length > 1 && /\b(roe|red deer)\b/.test(question)),
      ).flatMap(([, names]) => names),
    ),
  ];
  const parts: string[] = [];

  if (settings.fileName) {
    parts.push(
      `I can see the file name **${settings.fileName.replace(/[*_`[\]<>]/g, " ")}**, but this version does not read file contents.`,
    );
  }

  if (/^\s*(hi|hello|hey|tere|good (morning|evening))\b[\s!.,]*$/.test(question)) {
    parts.push(
      "Hello! Tell me which game meat you have, how many people are eating and how much time there is. For example: *moose for 6 people*, or *wild duck in under 45 minutes*.",
    );
    return { content: parts.join("\n\n"), recipeSlug: null };
  }

  if (mode === "safety") {
    parts.push(safetyAnswer(games));
    return { content: parts.join("\n\n"), recipeSlug: settings.lastRecipeSlug ?? null };
  }

  const unknown = question.match(UNKNOWN_GAME)?.[0];
  if (unknown && games.length === 0) {
    parts.push(
      `There is no recipe for ${unknown} in the Hunt&Cook collection yet. I have recipes for moose, roe deer, red deer, wild boar, hare, wild duck and pheasant.`,
    );
    return { content: parts.join("\n\n"), recipeSlug: null };
  }

  const maxMinutes = parseMinutes(question);
  const people = parsePeople(question);
  const ranked = rank(question, recipes, games);
  const last = recipes.find((r) => r.slug === settings.lastRecipeSlug);
  const wantsOther = /\b(another|other|else|different|instead)\b/.test(question);

  let candidates = ranked.filter(({ score }) => score > 0);
  if (games.length > 0) {
    candidates = candidates.filter(({ recipe }) => games.includes(recipe.game));
  }

  // A question that names nothing new is about the recipe we just discussed.
  const isFollowUp = last && !wantsOther && candidates.length === 0;
  if (last && wantsOther) {
    if (candidates.length === 0) {
      candidates = ranked.filter(({ recipe }) => recipe.game === last.game);
      if (candidates.length < 2) candidates = ranked;
    }
    candidates = candidates.filter(({ recipe }) => recipe.slug !== last.slug);
  }

  let chosen: RecipeData | undefined;
  if (isFollowUp && (maxMinutes === null || last.minutes <= maxMinutes)) {
    chosen = last;
  } else {
    const asksForAnything =
      maxMinutes !== null || people !== null || /\b(suggest|recommend|recipes?|cook|dinner|lunch|idea)/.test(question);
    if (candidates.length === 0 && asksForAnything) candidates = ranked;
    const inTime = candidates.filter(
      ({ recipe }) => maxMinutes === null || recipe.minutes <= maxMinutes,
    );
    if (inTime.length > 0) {
      candidates = inTime;
    } else if (candidates.length > 0 && maxMinutes !== null) {
      candidates = [...candidates].sort((a, b) => a.recipe.minutes - b.recipe.minutes);
      parts.push(
        `Nothing that fits is ready in ${duration(maxMinutes)}. This is the quickest option:`,
      );
    }
    chosen = candidates[0]?.recipe;
  }

  if (!chosen) {
    parts.push(
      "I did not find a recipe for that. Name a game meat (moose, roe deer, red deer, wild boar, hare, wild duck or pheasant), an ingredient or a cooking time, and I will look again.",
    );
    return { content: parts.join("\n\n"), recipeSlug: settings.lastRecipeSlug ?? null };
  }

  const recipe = chosen;
  const servings = people ?? recipe.servings;

  if (mode === "shopping") {
    parts.push(
      `**Shopping list: ${recipe.name}, serves ${servings}**`,
      ingredientLines(recipe, servings).join("\n"),
    );
    return { content: parts.join("\n\n"), recipeSlug: recipe.slug };
  }

  if (isFollowUp && /\bhow long\b/.test(question)) {
    parts.push(`${summary(recipe)}. That is the total time from start to serving.`);
    return { content: parts.join("\n\n"), recipeSlug: recipe.slug };
  }

  parts.push(
    `${OPENING[model] ?? OPENING["gpt-4"]} ${summary(recipe)}, serves ${servings}.`,
    `**Ingredients**\n\n${ingredientLines(recipe, servings).join("\n")}`,
    `**Steps**\n\n${recipe.steps.map((step, i) => `${i + 1}. ${step}`).join("\n")}`,
  );
  if (settings.temperature > 0.3) {
    parts.push(
      `**Tip:** ${recipe.tip}`,
      `Cook the meat to at least ${safeTemperature(recipe.game)} in the thickest part.`,
    );
  }
  if (settings.temperature >= 0.7) {
    parts.push(`**Serving idea:** ${SERVING_IDEAS[recipe.method]}`);
  }

  const others = candidates
    .filter((c) => c.recipe.slug !== recipe.slug)
    .slice(0, Math.round(settings.topP * 3));
  if (others.length > 0) {
    parts.push(
      `**Other options**\n\n${others.map(({ recipe: r }) => `- ${r.name} (${duration(r.minutes)})`).join("\n")}`,
    );
  }
  return { content: parts.join("\n\n"), recipeSlug: recipe.slug };
}

export async function sendMessage(
  text: string,
  model: string,
  settings: AnswerSettings,
  recipes: RecipeData[],
): Promise<Answer> {
  await new Promise((resolve) => setTimeout(resolve, REPLY_DELAY_MS));
  return composeAnswer(text, model, settings, recipes);
}
