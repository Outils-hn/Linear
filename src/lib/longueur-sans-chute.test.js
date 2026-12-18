import { expect, test } from "bun:test";
import { longueurSansChute } from "./longueur-sans-chute";

test("tige de 450 dans une barre de 3000, trait de 5 mm : 6 pieces, 495,8 mm sans chute", () => {
  const r = longueurSansChute(3000, 450, 5);
  expect(r.n).toBe(6);
  expect(r.longueur).toBe(495.8);
  expect(r.chuteActuelle).toBe(270); // 275 de reste - 5 mm de la derniere coupe
  // verification : 6 x 495,8 + 5 x 5 = 3000 (a 0,2 mm pres, par defaut)
  expect(6 * 495.8 + 5 * 5).toBeLessThanOrEqual(3000);
});

test("pieces de 320, trait de 5 mm : 9 par barre, 75 mm de chute (comme le schema)", () => {
  const r = longueurSansChute(3000, 320, 5);
  expect(r.n).toBe(9);
  expect(r.chuteActuelle).toBe(75);
  expect(r.longueur).toBe(328.8); // (3000 - 8 x 5) / 9 = 328,88
});

test("trait de 3 mm : 497,5 mm", () => {
  expect(longueurSansChute(3000, 450, 3).longueur).toBe(497.5);
});

test("rien a gagner ou piece trop longue", () => {
  expect(longueurSansChute(3000, 500, 0)).toBeNull(); // 6 x 500 = 3000 pile
  expect(longueurSansChute(3000, 3500, 5)).toBeNull();
});
