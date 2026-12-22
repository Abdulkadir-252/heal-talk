import { test } from "node:test";
import assert from "node:assert/strict";
import { detectCrisis } from "./crisis.ts";

test("recognises crisis language in English and Turkish", () => {
  for (const t of ["I want to die", "I've been thinking about suicide", "I keep hurting myself", "I want to end it all",
    "İntihar etmeyi düşünüyorum", "Ölmek istiyorum", "KENDİME ZARAR veriyorum"]) {
    assert.equal(detectCrisis(t), true, t);
  }
});

test("does not flag ordinary sentences", () => {
  for (const t of ["I want to end my week with a walk", "This deadline is killing me", "I feel anxious before exams", "Sınavdan önce çok stresliyim"]) {
    assert.equal(detectCrisis(t), false, t);
  }
});

test("recognises English crisis words typed in capitals (Turkish lowercasing turns I into ı)", () => {
  assert.equal(detectCrisis("I WANT TO KILL MYSELF"), true);
  assert.equal(detectCrisis("thinking about SUICIDE"), true);
  assert.equal(detectCrisis("İNTİHAR etmeyi düşünüyorum"), true);
});
