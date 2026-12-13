import json
import os
import urllib.request
from datetime import datetime, timezone

GITHUB_USER = os.getenv("GITHUB_USER", "codebybueno")
PORTFOLIO_TOKEN = os.getenv("PORTFOLIO_TOKEN", "").strip()
GITHUB_TOKEN = PORTFOLIO_TOKEN or os.getenv("GITHUB_TOKEN", "").strip()

CONTROL_TOPICS = {
    "portfolio",
    "em-producao",
    "em-desenvolvimento",
    "restrito",
    "acesso-livre",
}

CUSTOM_DISPLAY = {
    "gappcccme": {"title": "🏥 GAPP CME", "asset": "gapp"},
    "cmepedidos": {"title": "📋 CME Pedidos", "asset": "cmepedidos"},
    "solicitacaounidades": {"title": "🏢 Solicitação de Unidades", "asset": "solicitacao"},
    "geradorzpl": {"title": "🏷️ Gerador ZPL", "asset": "zpl"},
    "trackcme": {"title": "🔍 Track CME", "asset": "track"},
    "docflowgenerator": {"title": "📄 DocFlow", "asset": "docflow"},
}


def github_get(url: str):
    headers = {
        "Accept": "application/vnd.github+json",
        "User-Agent": "codebybueno-portfolio-sync",
    }
    if GITHUB_TOKEN:
        headers["Authorization"] = f"Bearer {GITHUB_TOKEN}"

    req = urllib.request.Request(url, headers=headers)
    with urllib.request.urlopen(req, timeout=15) as resp:
        return json.loads(resp.read().decode("utf-8"))


def url_exists(url: str) -> bool:
    try:
        req = urllib.request.Request(url, method="HEAD")
        with urllib.request.urlopen(req, timeout=5) as resp:
            return resp.status == 200
    except Exception:
        return False


def fetch_recent_commits(owner: str, repo_name: str, limit: int = 3):
    url = f"https://api.github.com/repos/{owner}/{repo_name}/commits?per_page={limit}"
    try:
        commits = github_get(url)
    except Exception:
        return []

    updates = []
    for item in commits:
        commit_info = item.get("commit", {})
        message = (commit_info.get("message") or "").splitlines()[0].strip()
        date = commit_info.get("author", {}).get("date")
        if message:
            updates.append({"message": message, "date": date})
    return updates


def format_stack(topics: list[str], primary_language: str | None) -> list[str]:
    stack = [t.replace("-", " ").title() for t in topics if t not in CONTROL_TOPICS]
    if not stack and primary_language:
        stack = [primary_language]
    return stack or ["Python", "Streamlit"]


def main():
    if PORTFOLIO_TOKEN:
        repos_url = "https://api.github.com/user/repos?affiliation=owner&per_page=100&sort=pushed"
    else:
        repos_url = f"https://api.github.com/users/{GITHUB_USER}/repos?per_page=100&sort=pushed"

    repos = github_get(repos_url)
    projects = []

    for repo in repos:
        topics = [t.lower() for t in repo.get("topics", [])]
        if "portfolio" not in topics:
            continue

        repo_name = repo["name"]
        owner = repo["owner"]["login"]
        default_branch = repo.get("default_branch", "main")
        is_private = repo.get("private", False)

        custom = CUSTOM_DISPLAY.get(repo_name.lower(), {})
        title = custom.get("title") or repo_name.replace("-", " ").replace("_", " ").title()
        asset_key = custom.get("asset") or repo_name.lower()

        status = "desenvolvimento" if "em-desenvolvimento" in topics else "producao"
        access = "livre" if "acesso-livre" in topics else "restrito"

        img_pc = f"./assets/{asset_key}.jpg"
        img_mobile = f"./assets/{asset_key}_mobile.jpg"

        if not is_private:
            raw_pc = f"https://raw.githubusercontent.com/{owner}/{repo_name}/{default_branch}/docs/preview-pc.jpg"
            raw_mob = f"https://raw.githubusercontent.com/{owner}/{repo_name}/{default_branch}/docs/preview-mobile.jpg"
            if url_exists(raw_pc):
                img_pc = raw_pc
            if url_exists(raw_mob):
                img_mobile = raw_mob

        projects.append(
            {
                "slug": repo_name.lower(),
                "title": title,
                "status": status,
                "access": access,
                "description": repo.get("description") or "Projeto em atualização.",
                "url": repo.get("homepage") or repo.get("html_url"),
                "stack": format_stack(topics, repo.get("language")),
                "img_pc": img_pc,
                "img_mobile": img_mobile,
                "updated_at": repo.get("pushed_at"),
                "updates": fetch_recent_commits(owner, repo_name, limit=3),
            }
        )

    if not projects:
        print("Nenhum repositório com o tópico 'portfolio' encontrado. Mantendo projects.json atual.")
        return

    prod = sorted(
        [p for p in projects if p["status"] == "producao"],
        key=lambda p: p["updated_at"] or "",
        reverse=True,
    )
    dev = sorted(
        [p for p in projects if p["status"] != "producao"],
        key=lambda p: p["updated_at"] or "",
        reverse=True,
    )

    output = {
        "generated_at": datetime.now(timezone.utc).isoformat().replace("+00:00", "Z"),
        "projects": prod + dev,
    }

    os.makedirs("data", exist_ok=True)
    with open("data/projects.json", "w", encoding="utf-8") as f:
        json.dump(output, f, ensure_ascii=False, indent=2)

    print(f"Sincronizados {len(output['projects'])} projetos com sucesso.")


if __name__ == "__main__":
    main()
