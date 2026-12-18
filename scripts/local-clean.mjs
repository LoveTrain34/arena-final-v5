// После локальной сборки убираем из пакета то, что нужно только сайту (экономим вес exe/apk).
import { rmSync } from "node:fs";
import { resolve } from "node:path";
const dist = resolve(import.meta.dirname, "..", "dist-local");
for (const p of ["spravochnik.html", "og.jpg", "__grok"]) rmSync(resolve(dist, p), { recursive: true, force: true });
console.log("dist-local готов:", dist);
