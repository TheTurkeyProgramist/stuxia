import { describe, it, expect } from "bun:test";
import { muxOggOpus } from "./turkeyEncode.js";
import { parseTurkeyFile, serializeTurkey, PRESETS, TURKEY_TAG } from "./turkeyFormat.js";

describe("Ogg-мультиплексор .turkey", () => {
  it("збирає файл, який читається як .turkey", () => {
    const json = serializeTurkey(PRESETS["zhyvyi-zvuk"]);
    const packets = Array.from({ length: 120 }, (_, i) => new Uint8Array(40 + (i % 7) * 50).fill(i));
    const bytes = muxOggOpus({ packets, channels: 2, comments: { TITLE: "Тест", [TURKEY_TAG]: json } });
    expect(String.fromCharCode(...bytes.subarray(0, 4))).toBe("OggS");
    const parsed = parseTurkeyFile(bytes);
    expect(parsed.ok).toBe(true);
    expect(parsed.value.name).toBe("Живий звук");
  });
});

describe("обкладинка в .turkey", () => {
  it("велика обкладинка на кількох сторінках Ogg читається назад, правила теж", async () => {
    const { buildPictureComment } = await import("./turkeyEncode.js");
    const { readTurkeyCover, readTurkeyTags } = await import("./turkeyFormat.js");
    const img = new Uint8Array(150000).map((_, i) => (i * 7) & 255);
    const pic = buildPictureComment(img, "image/jpeg", 600, 600);
    const json = serializeTurkey(PRESETS["zhyvyi-zvuk"]);
    const packets = Array.from({ length: 30 }, () => new Uint8Array(100));
    const bytes = muxOggOpus({ packets, channels: 2, comments: { TITLE: "Обкладинка", [TURKEY_TAG]: json, METADATA_BLOCK_PICTURE: pic } });
    expect(parseTurkeyFile(bytes).ok).toBe(true);
    expect(readTurkeyTags(bytes).TITLE).toBe("Обкладинка");
    const cover = readTurkeyCover(bytes);
    expect(cover.type).toBe("image/jpeg");
    const back = new Uint8Array(await cover.arrayBuffer());
    expect(back.length).toBe(img.length);
    expect(back[12345]).toBe(img[12345]);
    // лише початок файлу (як читає застосунок) — правила все одно знаходяться
    expect(parseTurkeyFile(bytes.subarray(0, 64 * 1024)).ok).toBe(true);
  });
});
