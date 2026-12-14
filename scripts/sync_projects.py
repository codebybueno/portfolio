import json
import os
import re
import shutil
import urllib.error
import urllib.request
from datetime import datetime, timezone

GITHUB_USER = os.getenv("GITHUB_USER", "codebybueno")
PORTFOLIO_TOKEN = os.getenv("PORTFOLIO_TOKEN", "").strip()
GITHUB_TOKEN = PORTFOLIO_TOKEN or os.getenv("GITHUB_TOKEN", "").strip()

# Trava de segurança: qualquer repo com uma destas tags NUNCA entra no portfólio
BLOCKED_TOPICS = {
    "institucional",
    "trabalho",
    "corporativo",
    "privado-interno",
    "nao-publicar",
}

CONTROL_TOPICS = {
    "portfolio",
    "em-producao",
    "em-desenvolvimento",
    "pessoal",
    "lab",
    "jogo",
    "restrito",
    "acesso-livre",
} | BLOCKED_TOPICS

# Títulos personalizados com emoji para seus repositórios atuais
# Novos repositórios com a tag 'portfolio' entram automaticamente mesmo sem estar aqui!
CUSTOM_TITLES = {
    "gapp-cc-cme": "🏥 GAPP CME",
    "cme-online": "📋 CME Online",
    "cme-web": "🌐 CME Web",
    "gerador-zpl": "🏷️ Gerador ZPL",
    "gerador-qr": "🔳 Gerador QR",
    "doc-flow-generator": "📄 DocFlow",
    "gloster-manager-pro": "🐦 Gloster Manager Pro",
    "bee-manager-pro": "🐝 Bee Manager Pro",
    "apis-life": "🐝 Apis Life",
    "the-legend-of-madson": "👻 The Legend of Madson",
    "secret-room": "🛋️ Secret Room",
    "receitas-da-familia": "🍲 Receitas da Família",
    "mapa-opme": "🗺️ Mapa OPME",
    "mapa-gestor": "📊 Mapa Gestor",
}

IGNORED_COMMIT_PREFIXES = ("merge ", "revert ", "wip")
ORDER_REGEX = re.compile(r"^ordem-(\d+)$")


def github_request(url: str, accept: str = "application/vnd.github+json") -> bytes:
    headers = {
        "Accept": accept,
        "User-Agent": "codebybueno-portfolio-sync",
    }
    if GITHUB_TOKEN:
        headers["Authorization"] = f"Bearer {GITHUB_TOKEN}"

    req = urllib.request.Request(url, headers=headers)
    with urllib.request.urlopen(req, timeout=15) as resp:
        return resp.read()


def github_get_json(url: str):
    return json.loads(github_request(url).decode("utf-8"))


def extract_order(topics: list[str]) -> int:
    for topic in topics:
        match = ORDER_REGEX.match(topic)
        if match:
            return int(match.group(1))
    return 9999


def sync_project_preview(owner: str, repo_name: str, slug: str, remote_stem: str) -> str:
    """
    Busca docs/<remote_stem>.(jpg|jpeg|png|webp) no repositório do projeto
    e salva em assets/<slug>/<remote_stem>.<ext>.
    """
    target_dir = os.path.join("assets", slug)
    os.makedirs(target_dir, exist_ok=True)

    for ext in ("jpg", "jpeg", "png", "webp"):
        api_url = f"https://api.github.com/repos/{owner}/{repo_name}/contents/docs/{remote_stem}.{ext}"
        try:
            img_bytes = github_request(api_url, accept="application/vnd.github.raw+json")
            out_ext = "jpg" if ext == "jpeg" else ext

            # Remove versões antigas com outra extensão na mesma pasta dedicada
            for old_ext in ("jpg", "png", "webp"):
                old_file = os.path.join(target_dir, f"{remote_stem}.{old_ext}")
                if os.path.exists(old_file) and old_ext != out_ext:
                    os.remove(old_file)

            local_path = os.path.join(target_dir, f"{remote_stem}.{out_ext}")
            with open(local_path, "wb") as f:
                f.write(img_bytes)
            print(f"   🖼️ Prévia sincronizada: {repo_name}/docs/{remote_stem}.{ext} -> {local_path}")
            return f"./assets/{slug}/{remote_stem}.{out_ext}"
        except urllib.error.HTTPError as e:
            if e.code == 404:
                continue
            print(f"   ⚠️ Erro HTTP {e.code} em {repo_name}/docs/{remote_stem}.{ext}")
        except Exception as e:
            print(f"   ⚠️ Falha ao baixar prévia de {repo_name}: {e}")

    # Se não houver arquivo novo no repo, verifica se já existe localmente na pasta dedicada
    for ext in ("jpg", "png", "webp"):
        candidate = os.path.join(target_dir, f"{remote_stem}.{ext}")
        if os.path.exists(candidate):
            return f"./assets/{slug}/{remote_stem}.{ext}"

    return ""


def cleanup_orphan_asset_dirs(active_slugs: set[str]):
    """Remove subpastas em assets/ de projetos que saíram do portfólio."""
    if not os.path.isdir("assets"):
        return
    for entry in os.listdir("assets"):
        full_path = os.path.join("assets", entry)
        if os.path.isdir(full_path) and entry not in active_slugs:
            shutil.rmtree(full_path)
            print(f"   🧹 Pasta de assets removida (projeto fora do portfólio): assets/{entry}")


def fetch_recent_commits(owner: str, repo_name: str, limit: int = 3):
    url = f"https://api.github.com/repos/{owner}/{repo_name}/commits?per_page=10"
    try:
        commits = github_get_json(url)
    except Exception:
        return []

    updates = []
    for item in commits:
        commit_info = item.get("commit", {})
        message = (commit_info.get("message") or "").splitlines()[0].strip()
        if not message or message.lower().startswith(IGNORED_COMMIT_PREFIXES):
            continue
        updates.append(
            {
                "message": message,
                "date": commit_info.get("author", {}).get("date"),
            }
        )
        if len(updates) >= limit:
            break
    return updates


def format_stack(topics: list[str], primary_language: str | None) -> list[str]:
    stack = [
        t.replace("-", " ").title()
        for t in topics
        if t not in CONTROL_TOPICS and not ORDER_REGEX.match(t)
    ]
    if not stack and primary_language:
        stack = [primary_language]
    return stack or ["Python", "Streamlit"]


def main():
    if PORTFOLIO_TOKEN:
        repos_url = "https://api.github.com/user/repos?affiliation=owner&per_page=100&sort=pushed"
    else:
        print("ℹ️ PORTFOLIO_TOKEN não definido: lendo apenas repositórios públicos.")
        repos_url = f"https://api.github.com/users/{GITHUB_USER}/repos?per_page=100&sort=pushed"

    repos = github_get_json(repos_url)
    projects = []

    for repo in repos:
        repo_name = repo["name"]
        slug = repo_name.lower()

        # Nunca incluir o próprio repositório do portfólio
        if slug == "portfolio":
            continue

        topics = [t.lower() for t in repo.get("topics", [])]
        blocked = BLOCKED_TOPICS.intersection(topics)

        if blocked:
            if "portfolio" in topics:
                print(f"   🛡️ BLOQUEADO por segurança ({', '.join(sorted(blocked))}): {repo_name}")
            continue

        if "portfolio" not in topics:
            continue

        owner = repo["owner"]["login"]
        is_private = repo.get("private", False)

        title = CUSTOM_TITLES.get(slug) or repo_name.replace("-", " ").replace("_", " ").title()
        status = "desenvolvimento" if "em-desenvolvimento" in topics else "producao"
        access = "livre" if "acesso-livre" in topics else "restrito"

        if any(tag in topics for tag in ("pessoal", "lab", "jogo")):
            category = "pessoal"
        else:
            category = status

        order = extract_order(topics)

        homepage = (repo.get("homepage") or "").strip()
        if homepage and not homepage.startswith(("http://", "https://")):
            homepage = "https://" + homepage

        # Repositório privado sem Website fica sem link (nunca expõe URL privada 404)
        project_url = homepage if homepage else ("" if is_private else repo.get("html_url", ""))
        if not project_url:
            print(f"   ℹ️ '{repo_name}' sem campo Website (exibirá 'Demonstração sob consulta').")

        img_pc = sync_project_preview(owner, repo_name, slug, "preview-pc")
        img_mobile = sync_project_preview(owner, repo_name, slug, "preview-mobile")

        projects.append(
            {
                "slug": slug,
                "title": title,
                "category": category,
                "status": status,
                "access": access,
                "order": order,
                "description": repo.get("description") or "Projeto autoral em evolução.",
                "url": project_url,
                "stack": format_stack(topics, repo.get("language")),
                "img_pc": img_pc,
                "img_mobile": img_mobile,
                "updated_at": repo.get("pushed_at"),
                "updates": fetch_recent_commits(owner, repo_name, limit=3),
            }
        )

    if not projects:
        print("⚠️ Nenhum repositório elegível com a tag 'portfolio' encontrado. Mantendo data/projects.json atual.")
        return

    # Ordena cada categoria por: ordem-N crescente -> último push decrescente
    def sort_group(items):
        # Primero ordena por data decrescente (desempate), depois por ordem crescente (estável)
        by_date = sorted(items, key=lambda p: p["updated_at"] or "", reverse=True)
        return sorted(by_date, key=lambda p: p["order"])

    ordered = (
        sort_group([p for p in projects if p["category"] == "producao"])
        + sort_group([p for p in projects if p["category"] == "desenvolvimento"])
        + sort_group([p for p in projects if p["category"] == "pessoal"])
    )

    cleanup_orphan_asset_dirs({p["slug"] for p in ordered})

    output = {
        "generated_at": datetime.now(timezone.utc).isoformat().replace("+00:00", "Z"),
        "projects": ordered,
    }

    os.makedirs("data", exist_ok=True)
    with open("data/projects.json", "w", encoding="utf-8") as f:
        json.dump(output, f, ensure_ascii=False, indent=2)

    print(f"✅ Sincronizados {len(output['projects'])} projetos com sucesso.")


if __name__ == "__main__":
    main()
