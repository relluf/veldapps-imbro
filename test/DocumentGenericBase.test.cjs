"use strict";
const fs = require("fs");
const assert = require("assert/strict");
const path = require("path");
const cases = [["Document.bro.js", "Tabs<Document.xml>"], ["Document.bro-gld/full.js", "Tabs<Document.csv>"]];
for(const [file, base] of cases) {
 const source = fs.readFileSync(path.join(__dirname, "../src/vcl-comps/Tabs$", file), "utf8");
 assert(source.includes('"' + base + '"'), file + ": generieke documentbasis ontbreekt");
 assert(!source.includes('"./' + base + '"') && !source.includes('"../' + base + '"'), file + ": pakketrelatieve basis blijft bestaan");
}
console.log("Generieke documentbases gecontroleerd: " + cases.length);
