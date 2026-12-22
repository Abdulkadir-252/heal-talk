import assert from "node:assert/strict";
import { test } from "node:test";
import { photoUrl, sniffImage } from "./photo.ts";

test("recognises real images by their bytes, not their name", () => {
  assert.equal(sniffImage(new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0])), "image/jpeg");
  assert.equal(sniffImage(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0])), "image/png");
  assert.equal(sniffImage(new TextEncoder().encode("RIFF\0\0\0\0WEBPVP8 ")), "image/webp");
});

test("rejects anything that isn't one of those images", () => {
  assert.equal(sniffImage(new TextEncoder().encode("<svg onload=alert(1)>")), null);
  assert.equal(sniffImage(new TextEncoder().encode("<html><script>")), null);
  assert.equal(sniffImage(new TextEncoder().encode("GIF89a")), null);
  assert.equal(sniffImage(new Uint8Array([])), null);
});

test("photo URLs change when the photo changes", () => {
  assert.equal(photoUrl("u1", null), null);
  assert.equal(photoUrl("u1", new Date(1000)), "/api/photos/u1?v=1000");
});
