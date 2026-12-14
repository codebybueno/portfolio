#!/usr/bin/env bash
set -u

# Sempre executa a partir da raiz do projeto, independente de onde for chamado
cd "$(dirname "$0")/.." || exit 1

PY=$(command -v python3 || command -v python)
export PYTHONDONTWRITEBYTECODE=1

echo "=========================================="
echo "🔍 AUDITORIA DO PORTFÓLIO (codebybueno)"
echo "=========================================="

echo ""
echo "1) Arquivos obrigatórios..."
FILES=(
  "index.html"
  "css/style.css"
  "js/app.js"
  "data/projects.json"
  "scripts/sync_projects.py"
  "scripts/verificar.sh"
  ".github/workflows/sync-portfolio.yml"
  ".gitignore"
)

for f in "${FILES[@]}"; do
  [ -f "$f" ] && echo "   ✅ $f" || echo "   ❌ FALTANDO: $f"
done

echo ""
echo "2) Sintaxe do Python (sem criar __pycache__)..."
if $PY -B -c "import ast; ast.parse(open('scripts/sync_projects.py', encoding='utf-8').read())"; then
  echo "   ✅ scripts/sync_projects.py sem erros de sintaxe"
else
  echo "   ❌ Erro de sintaxe em scripts/sync_projects.py"
fi

echo ""
echo "3) Validando data/projects.json e pastas dedicadas em assets/..."
$PY -B - << 'PYEOF'
import json, os

with open("data/projects.json", encoding="utf-8") as f:
    data = json.load(f)

projects = data.get("projects", [])
print(f"   ✅ JSON válido ({len(projects)} projetos)")

cats = {}
for p in projects:
    c = p.get("category", p.get("status", "producao"))
    cats[c] = cats.get(c, 0) + 1
print(f"   📊 Por seção: {cats}")

# Verifica imagens soltas na raiz de assets/
if os.path.isdir("assets"):
    loose = [
        f for f in os.listdir("assets")
        if os.path.isfile(os.path.join("assets", f)) and f != ".gitkeep"
    ]
    if loose:
        print(f"   ⚠️ Arquivos soltos fora de pastas dedicadas em assets/: {', '.join(loose)}")
    else:
        print("   ✅ Pasta assets/ limpa (sem imagens antigas soltas na raiz)")

    subdirs = sorted([d for d in os.listdir("assets") if os.path.isdir(os.path.join("assets", d))])
    print(f"   📁 Pastas de projetos em assets/ ({len(subdirs)}): {', '.join(subdirs) if subdirs else 'nenhuma ainda (aguardando sync)'}")
PYEOF

echo ""
echo "4) Testando leitura da API do GitHub..."
$PY -B - << 'PYEOF'
import json, os, urllib.request

token = os.getenv("PORTFOLIO_TOKEN", "").strip()
headers = {
    "Accept": "application/vnd.github+json",
    "User-Agent": "portfolio-audit"
}

if token:
    headers["Authorization"] = f"Bearer {token}"
    url = "https://api.github.com/user/repos?affiliation=owner&per_page=100&sort=pushed"
    mode = "públicos + privados (PORTFOLIO_TOKEN ativo)"
else:
    url = "https://api.github.com/users/codebybueno/repos?per_page=100&sort=pushed"
    mode = "somente públicos (exporte PORTFOLIO_TOKEN para testar privados)"

BLOCKED = {"institucional", "trabalho", "corporativo", "privado-interno", "nao-publicar"}

try:
    req = urllib.request.Request(url, headers=headers)
    with urllib.request.urlopen(req, timeout=15) as resp:
        repos = json.loads(resp.read().decode("utf-8"))
    print(f"   ✅ Modo: {mode} — {len(repos)} repos lidos")

    elegiveis = []
    bloqueados = []
    for r in repos:
        if r["name"].lower() == "portfolio":
            continue
        topics = [t.lower() for t in r.get("topics", [])]
        if BLOCKED.intersection(topics):
            bloqueados.append((r["name"], sorted(BLOCKED.intersection(topics))))
        elif "portfolio" in topics:
            elegiveis.append(r)

    print(f"   🚀 Elegíveis com tag 'portfolio': {len(elegiveis)}")
    for r in elegiveis:
        vis = "privado" if r.get("private") else "público"
        print(f"      - {r['name']} ({vis}) | topics: {r.get('topics', [])} | site: {r.get('homepage') or 'VAZIO'}")

    if bloqueados:
        print(f"   🛡️ Protegidos por tag de bloqueio: {len(bloqueados)}")
        for name, tags in bloqueados:
            print(f"      - {name} ({', '.join(tags)})")
except Exception as e:
    print(f"   ⚠️ Falha ao consultar API: {e}")
PYEOF

echo ""
echo "5) Git e domínio..."
[ -f "CNAME" ] && echo "   ✅ CNAME: $(cat CNAME)" || echo "   ℹ️ Sem CNAME"
git status -s
echo "=========================================="
