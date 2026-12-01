import fs from "node:fs";

const sql = `
grant usage on schema public to postgres, anon, authenticated, service_role;
grant all on all tables in schema public to postgres, anon, authenticated, service_role;
grant all on all sequences in schema public to postgres, anon, authenticated, service_role;
grant all on all routines in schema public to postgres, anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to postgres, anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to postgres, anon, authenticated, service_role;
alter default privileges in schema public grant all on routines to postgres, anon, authenticated, service_role;
`;

const expr = `(function(){
  const sql = ${JSON.stringify(sql)};
  const models = window.monaco && window.monaco.editor && window.monaco.editor.getModels && window.monaco.editor.getModels();
  if (models && models[0]) {
    models[0].setValue(sql);
    return { ok: true, len: sql.length };
  }
  return { ok: false };
})()`;

fs.writeFileSync(
  "C:/Users/Administrator/.cursor/projects/c-Users-Administrator-Documents-NUC-Website/agent-tools/inject-grants.js",
  expr,
);
console.log("ok");
