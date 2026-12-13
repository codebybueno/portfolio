import json
import os
import urllib.error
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

# Ajuste as chaves (em minúsculo, sem espaços) caso algum repositório tenha nome diferente
CUSTOM_DISPLAY = {
    "gappcccme": {"title": "🏥 GAPP CME", "asset": "gapp"},
    "gapp-cme": {"title": "🏥 GAPP CME", "asset": "gapp"},
    "cmepedidos": {"title": "📋 CME Pedidos", "asset": "cmepedidos"},
    "cme-pedidos": {"title": "📋 CME Pedidos", "asset": "cmepedidos"},
    "solicitacaounidades": {"title": "🏢 Solicitação de Unidades", "asset": "solicitacao"},
    "solicitacao-unidades": {"title": "🏢 Solicitação de Unidades", "asset": "solicitacao"},
    "geradorzpl": {"title": "🏷️ Gerador ZPL", "asset": "zpl"},
    "gerador-zpl": {"title": "🏷️ Gerador ZPL", "asset": "zpl"},
    "trackcme": {"title": "🔍 Track CME", "asset": "track"},
    "track-cme": {"title": "🔍 Track CME", "asset": "track"},
    "docflowgenerator": {"title": "📄 DocFlow", "asset": "docflow"},
    "docflow": {"title": "📄 DocFlow", "asset": "docflow"},
}

IGNORED_COMMIT_PREFIXES = ("merge ", "revert ", "wip")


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


def sync_preview_image(owner: str, repo_name: str, remote_stem: str, local_stem: str) -> str:
    """
    Tenta baixar docs/<remote_stem>.(jpg|jpeg|png) do repositório (público ou privado)
    e salvar em assets/<local_stem>.<ext>. Se não existir no repo do projeto,
    mantém o arquivo já existente em assets/ (se houver).
    """
    os.makedirs("assets", exist_ok=True)

    for ext in ("jpg", "jpeg", "png"):
        api_url = f"https://api.github.com/repos/{owner}/{repo_name}/contents/docs/{remote_stem}.{ext}"
        try:
            img_bytes = github_request(api_url, accept="application/vnd.github.raw+json")
            out_ext = "jpg" if ext == "jpeg" else ext
            local_path = f"assets/{local_stem}.{out_ext}"
            with open(local_path, "wb") as f:
                f.write(img_bytes)
            print(f"   🖼️ Prévia sincronizada: {repo_name}/docs/{remote_stem}.{ext} -> {local_path}")
            return f"./{local_path}"
        except urllib.error.HTTPError as e:
            if e.code == 404:
                continue
            print(f"   ⚠️ Erro HTTP {e.code} ao ler prévia de {repo_name}: {remote_stem}.{ext}")
        except Exception as e:
            print(f"   ⚠️ Falha ao baixar prévia de {repo_name}: {e}")

    # Fallback para arquivo já existente localmente na pasta assets/
    for ext in ("jpg", "png", "webp"):
        candidate = f"assets/{local_stem}.{ext}"
        if os.path.exists(candidate):
            return f"./{candidate}"

    return f"./assets/{local_stem}.jpg"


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
        if not message:
            continue
        if message.lower().startswith(IGNORED_COMMIT_PREFIXES):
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
    stack = [t.replace("-", " ").title() for t in topics if t not in CONTROL_TOPICS]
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
        topics = [t.lower() for t in repo.get("topics", [])]
        if "portfolio" not in topics:
            continue

        repo_name = repo["name"]
        owner = repo["owner"]["login"]
        is_private = repo.get("private", False)

        custom = CUSTOM_DISPLAY.get(repo_name.lower(), {})
        title = custom.get("title") or repo_name.replace("-", " ").replace("_", " ").title()
        asset_key = custom.get("asset") or repo_name.lower()

        status = "desenvolvimento" if "em-desenvolvimento" in topics else "producao"
        access = "livre" if "acesso-livre" in topics else "restrito"

        homepage = (repo.get("homepage") or "").strip()
        if homepage and not homepage.startswith(("http://", "https://")):
            homepage = "https://" + homepage

        # Em repositórios privados, nunca expor repo['html_url'] (daria 404 para visitantes)
        project_url = homepage if homepage else ("" if is_private else repo.get("html_url", ""))
        if not project_url:
            print(f"   ⚠️ Repositório privado '{repo_name}' sem campo Website (homepage) preenchido.")

        img_pc = sync_preview_image(owner, repo_name, "preview-pc", asset_key)
        img_mobile = sync_preview_image(owner, repo_name, "preview-mobile", f"{asset_key}_mobile")

        projects.append(
            {
                "slug": repo_name.lower(),
                "title": title,
                "status": status,
                "access": access,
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
        print("⚠️ Nenhum repositório com o tópico 'portfolio' encontrado. Mantendo data/projects.json atual.")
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

    print(f"✅ Sincronizados {len(output['projects'])} projetos com sucesso.")


if __name__ == "__main__":
    main()
