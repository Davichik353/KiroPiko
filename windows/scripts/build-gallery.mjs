// A single local file for a projector or an offline laptop. No Tauri bridge or user data.
import { build } from "vite";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";

const output = resolve(process.argv[2] || "dist/KiroPiko-wardrobe.html");
const result = await build({
  configFile: false, publicDir: false,
  build: { write: false, lib: { entry: "src/nova/character/gallery.ts", formats: ["es"] } },
});
const chunks = (Array.isArray(result) ? result : [result]).flatMap(r => r.output);
const code = chunks.find(c => c.isEntry).code;
const assets = new Set(code.match(/\/nova\/[a-z-]+\.png/g));
let bundle = code;
for (const path of assets) {
  const bytes = await readFile("public" + path);
  bundle = bundle.replaceAll(path, "data:image/png;base64," + bytes.toString("base64"));
}
const html = await readFile("animation-preview.html", "utf8");
const tag = 'src="./src/nova/character/gallery.ts">';
if (!html.includes(tag) || !assets.size) throw new Error("Missing gallery module or artwork");
await mkdir(dirname(output), {recursive:true});
await writeFile(output, html.replace(tag, () => ">" + bundle.replace(/<\/script/gi, "<\\/script")));
console.log(output);
