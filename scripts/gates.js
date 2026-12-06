// Gates do projeto. Roda TODAS as verificações (não para na primeira falha).
//  G1 sintaxe de todos os .js; G2 features não importam outras features;
//  G3 estado.json coerente com o repositório; G4 testes automatizados.
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const root = path.join(__dirname, '..');
const failures = [];

function walk(dir, out = []) {
  for (const name of fs.readdirSync(dir)) {
    if (name === 'node_modules' || name.startsWith('.')) continue;
    const p = path.join(dir, name);
    if (fs.statSync(p).isDirectory()) walk(p, out);
    else if (p.endsWith('.js')) out.push(p);
  }
  return out;
}

function gate(name, fn) {
  try {
    const problems = fn();
    if (problems.length) {
      failures.push(name);
      console.log(`FAIL ${name}`);
      problems.forEach((p) => console.log(`  - ${p}`));
    } else console.log(`PASS ${name}`);
  } catch (e) {
    failures.push(name);
    console.log(`FAIL ${name}: ${e.message}`);
  }
}

const files = ['src', 'scripts', 'test']
  .map((d) => path.join(root, d))
  .filter(fs.existsSync)
  .flatMap((d) => walk(d));

gate('G1 sintaxe', () =>
  files.flatMap((f) => {
    const r = spawnSync(process.execPath, ['--check', f], { encoding: 'utf8' });
    return r.status === 0 ? [] : [`${path.relative(root, f)}: ${r.stderr.trim().split('\n')[0]}`];
  })
);

gate('G2 features isoladas (uma feature não importa outra)', () => {
  const problems = [];
  for (const f of files.filter((x) => x.includes(`${path.sep}features${path.sep}`))) {
    const own = f.split(`${path.sep}features${path.sep}`)[1].split(path.sep)[0];
    const src = fs.readFileSync(f, 'utf8');
    for (const m of src.matchAll(/require\(['"]([^'"]+)['"]\)/g)) {
      const mm = m[1].match(/features\/(\d\d-[\w-]+)/) || m[1].match(/^\.\.\/(\d\d-[\w-]+)/);
      if (mm && mm[1] !== own) problems.push(`${path.relative(root, f)} importa ${mm[1]}`);
    }
  }
  return problems;
});

gate('G3 estado.json', () => {
  const p = path.join(root, 'estado.json');
  const st = JSON.parse(fs.readFileSync(p, 'utf8'));
  const problems = [];
  for (const [id, f] of Object.entries(st.features || {})) {
    if (f.ultimo_relatorio && !fs.existsSync(path.join(root, f.ultimo_relatorio)))
      problems.push(`${id}: relatório inexistente (${f.ultimo_relatorio})`);
  }
  return problems;
});

gate('G4 testes automatizados', () => {
  const r = spawnSync(process.execPath, [path.join(__dirname, 'run-tests.js')], { encoding: 'utf8' });
  return r.status === 0 ? [] : [(r.stdout + r.stderr).split('\n').slice(-15).join('\n')];
});

if (failures.length) {
  console.log(`\ngates: REPROVADO (${failures.length}): ${failures.join('; ')}`);
  process.exit(1);
}
console.log('\ngates: APROVADO');
