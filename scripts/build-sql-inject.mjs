import fs from "node:fs";

const sql = fs.readFileSync(
  "supabase/migrations/20261202010000_cms_rbac_media.sql",
  "utf8",
);

const expr = `(function(){
  const sql = ${JSON.stringify(sql)};
  const models = window.monaco && window.monaco.editor && window.monaco.editor.getModels && window.monaco.editor.getModels();
  if (models && models[0]) {
    models[0].setValue(sql);
    return { ok: true, via: "monaco", len: sql.length };
  }
  const ta = document.querySelector("textarea");
  if (ta) {
    const setter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, "value").set;
    setter.call(ta, sql);
    ta.dispatchEvent(new Event("input", { bubbles: true }));
    return { ok: true, via: "textarea", len: sql.length };
  }
  return { ok: false };
})()`;

fs.writeFileSync(
  "C:/Users/Administrator/.cursor/projects/c-Users-Administrator-Documents-NUC-Website/agent-tools/inject-sql.js",
  expr,
);
console.log("bytes", Buffer.byteLength(expr));
