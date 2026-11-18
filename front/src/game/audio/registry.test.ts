import { existsSync } from "node:fs";
import { join } from "node:path";

import { LEVEL_REGISTRY } from "../data/LevelConfig";
import { LEVEL_AUDIO_MANIFESTS } from "./registry";

describe("LEVEL_AUDIO_MANIFESTS", () => {
  it.each(
    Object.entries(LEVEL_AUDIO_MANIFESTS),
  )("%s belongs to a registered level", (id, manifest) => {
    expect(manifest.levelId).toBe(id);
    expect(LEVEL_REGISTRY[id]).toBeDefined();
  });

  it.each(
    Object.entries(LEVEL_AUDIO_MANIFESTS),
  )("%s points its music to a file in public/assets", (_id, manifest) => {
    if (!manifest.music) return;
    expect(
      existsSync(
        join(__dirname, "../../../public/assets", manifest.music.path),
      ),
    ).toBe(true);
  });

  it.each(
    Object.entries(LEVEL_AUDIO_MANIFESTS),
  )("%s points its sound effects to files in public/assets", (_id, manifest) => {
    const paths = (manifest.sfx ?? []).flatMap((sfx) =>
      "paths" in sfx ? sfx.paths : [sfx.path],
    );
    const missing = paths.filter(
      (path) => !existsSync(join(__dirname, "../../../public/assets", path)),
    );
    expect(missing).toEqual([]);
  });
});
