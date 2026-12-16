import { build } from "esbuild";
import { rmSync, mkdirSync, copyFileSync } from "node:fs";
rmSync("dist", { recursive: true, force: true });
mkdirSync("dist");
for (const name of ["index.html", "style.css"])
  copyFileSync("src/" + name, "dist/" + name);
for (const name of ["dm-sans", "fraunces"]) {
  const dir = "node_modules/@fontsource-variable/" + name;
  copyFileSync(
    dir + "/files/" + name + "-latin-wght-normal.woff2",
    "dist/" + name + ".woff2",
  );
  copyFileSync(dir + "/LICENSE", "dist/" + name + ".txt");
}
await build({
  entryPoints: ["src/app.js", "src/worker.js"],
  outdir: "dist",
  bundle: true,
  format: "esm",
  splitting: true,
  minify: true,
  target: "es2022",
  logLevel: "info",
});
