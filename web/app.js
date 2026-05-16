async function loadRegistry() {
  const resp = await fetch('./registry.json');
  if (!resp.ok) throw new Error('Failed to load registry.json');
  return resp.json();
}

async function loadUsages() {
  const resp = await fetch('./usages.json');
  if (!resp.ok) throw new Error('Failed to load usages.json');
  return resp.json();
}

function shaShort(sha) {
  return sha ? sha.slice(0, 7) : '';
}

function renderMarkdown(text) {
  return marked.parse(text);
}

function vendoringScript(entry) {
  const { repo, sha, module_path, manifest } = entry;
  const codelists = (manifest.codelists || []).map(c => c.path);
  const moduleDir = module_path.includes('/') ? module_path.split('/').slice(0, -1).join('/') : '';

  const lines = [];
  lines.push('# Vendor ' + entry.id + ' @ ' + shaShort(sha));
  lines.push('git fetch https://github.com/' + repo + ' main');
  lines.push('SHA=$(git rev-parse FETCH_HEAD)');
  lines.push('');
  lines.push('# Vendor module');
  if (moduleDir) lines.push('mkdir -p ' + moduleDir);
  lines.push('git show FETCH_HEAD:' + module_path + ' > ' + module_path);

  if (codelists.length > 0) {
    lines.push('');
    lines.push('# Vendor codelists');
    lines.push('mkdir -p codelists');
    for (const cl of codelists) {
      lines.push('git show FETCH_HEAD:' + cl + ' > ' + cl);
    }
  }

  lines.push('');
  lines.push('# Record what was vendored');
  lines.push('cat >> vendored.toml <<EOF');
  lines.push('');
  lines.push('[[vendored]]');
  lines.push('phenotype_id = "' + entry.id + '"');
  lines.push('source_repo   = "' + repo + '"');
  lines.push('module_path   = "' + module_path + '"');
  lines.push('sha           = "$SHA"');
  lines.push('vendored_at   = "$(date -u +%Y-%m-%d)"');
  lines.push('EOF');

  return lines.join('\n');
}
