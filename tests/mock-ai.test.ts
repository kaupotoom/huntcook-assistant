import { describe, expect, it } from "vitest";
import recipesJson from "../data/recipes.json";
import { composeAnswer, parseMinutes, parsePeople, type RecipeData } from "../lib/mock-ai";

const recipes = recipesJson as RecipeData[];
const settings = { temperature: 0.5, topP: 0 };
const ask = (text: string, extra = {}) =>
  composeAnswer(text, "gpt-4", { ...settings, ...extra }, recipes);
const gameOf = (slug: string | null) => recipes.find((r) => r.slug === slug)?.game;

describe("choosing a recipe", () => {
  it.each([
    ["I have moose, what can I cook?", "moose"],
    ["roe deer dinner", "roe deer"],
    ["something with wild boar", "wild boar"],
    ["Pheasant please", "pheasant"],
    ["how do I cook a hare", "hare"],
  ])("%s", (text, game) => expect(gameOf(ask(text).recipeSlug)).toBe(game));

  it("matches a dish by name", () => {
    expect(ask("moose meatballs").recipeSlug).toBe("moose-meatballs");
    expect(ask("wild boar goulash").recipeSlug).toBe("wild-boar-goulash");
    expect(ask("burgers for the grill").recipeSlug).toBe("venison-burger");
  });

  it("matches by ingredient", () => {
    expect(ask("I have apples and cider").recipeSlug).toBe("pheasant-casserole");
  });

  it("respects the time limit", () => {
    const slug = ask("moose in under 60 minutes").recipeSlug;
    expect(slug).toBe("moose-meatballs");
  });

  it("says so when nothing is quick enough", () => {
    const answer = ask("wild boar in 20 minutes");
    expect(answer.content).toContain("Nothing that fits");
    expect(gameOf(answer.recipeSlug)).toBe("wild boar");
  });

  it("does not invent a recipe for unknown meat or topics", () => {
    expect(ask("beaver stew").recipeSlug).toBeNull();
    expect(ask("what is the capital of France").recipeSlug).toBeNull();
  });
});

describe("numbers", () => {
  it("reads time and people", () => {
    expect(parseMinutes("ready in 1.5 hours")).toBe(90);
    expect(parseMinutes("30 min")).toBe(30);
    expect(parsePeople("moose for 6 people")).toBe(6);
    expect(parsePeople("moose for 6")).toBe(6);
    expect(parsePeople("cook for 45 minutes")).toBeNull();
    expect(parsePeople("cook for 2 hours")).toBeNull();
  });

  it("scales ingredients", () => {
    expect(ask("moose meatballs for 8 people").content).toContain("1200 g minced moose");
  });

  it("rounds whole things up", () => {
    expect(ask("moose stew for 8 people").content).toContain("3 bay leaves");
  });
});

describe("conversation", () => {
  it("keeps the recipe for follow-up questions", () => {
    const next = { lastRecipeSlug: "moose-stew" };
    expect(ask("shopping list for 4 people", next).recipeSlug).toBe("moose-stew");
    expect(ask("how long does it take?", next).content).toContain("3 h");
  });

  it("offers another recipe for the same meat", () => {
    const answer = ask("give me another one", { lastRecipeSlug: "moose-stew" });
    expect(answer.recipeSlug).not.toBe("moose-stew");
    expect(gameOf(answer.recipeSlug)).toBe("moose");
  });
});

describe("settings", () => {
  it("system prompt changes the kind of answer", () => {
    expect(ask("moose", { systemPrompt: "food safety adviser" }).content).toContain("71 °C");
    expect(ask("moose", { systemPrompt: "shopping helper" }).content).toContain("Shopping list");
  });

  it("gives the bird temperature for birds", () => {
    const { content } = ask("safe temperature for duck");
    expect(content).toContain("74 °C");
    expect(content).not.toContain("71 °C");
  });

  it("warns about Trichinella in wild boar", () => {
    expect(ask("is raw wild boar safe").content).toContain("Trichinella");
  });

  it("temperature and Top-P change the answer", () => {
    expect(ask("moose", { temperature: 0.9 }).content).toContain("Serving idea");
    expect(ask("moose", { temperature: 0.1 }).content).not.toContain("Tip");
    expect(ask("moose", { topP: 1 }).content).toContain("Other options");
    expect(ask("moose", { topP: 0 }).content).not.toContain("Other options");
  });

  it("mentions an attached file by name", () => {
    expect(ask("moose", { fileName: "photo.jpg" }).content).toContain("photo.jpg");
  });
});
