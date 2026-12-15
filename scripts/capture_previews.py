import json
import os
import sys
from playwright.sync_api import sync_playwright

FORCE = "--force" in sys.argv
INCLUDE_RESTRICTED = "--include-restricted" in sys.argv
PROJECTS_FILE = "data/projects.json"


def wake_and_wait_streamlit(page):
    """Acorda apps dormindo no Streamlit Cloud e aguarda o carregamento real."""
    try:
        wake_btn = page.get_by_role("button", name="Yes, get this app back up!")
        if wake_btn.is_visible(timeout=3000):
            print("      ⏰ App dormindo no Streamlit Cloud — acordando...")
            wake_btn.click()
            page.wait_for_timeout(12000)
    except Exception:
        pass

    # Aguarda container principal do Streamlit (se for app Streamlit)
    try:
        page.wait_for_selector('[data-testid="stAppViewContainer"]', timeout=25000)
    except Exception:
        pass

    # Aguarda spinners/skeletons sumirem e animações assentarem
    page.wait_for_timeout(4500)


def capture_viewport(browser, url: str, out_path: str, width: int, height: int, is_mobile: bool):
    context = browser.new_context(
        viewport={"width": width, "height": height},
        device_scale_factor=2 if is_mobile else 1,
        is_mobile=is_mobile,
        has_touch=is_mobile,
        locale="pt-BR",
        color_scheme="dark",
    )
    page = context.new_page()
    try:
        page.goto(url, wait_until="domcontentloaded", timeout=45000)
        wake_and_wait_streamlit(page)
        page.screenshot(path=out_path, type="jpeg", quality=82, full_page=False)
        print(f"      ✅ Salvo: {out_path}")
        return True
    except Exception as e:
        print(f"      ⚠️ Falha ao capturar ({width}x{height}): {e}")
        return False
    finally:
        context.close()


def main():
    if not os.path.exists(PROJECTS_FILE):
        print("❌ data/projects.json não encontrado.")
        return

    with open(PROJECTS_FILE, "r", encoding="utf-8") as f:
        data = json.load(f)

    updated = False

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)

        for project in data.get("projects", []):
            slug = project["slug"]
            url = (project.get("url") or "").strip()
            access = project.get("access", "restrito")

            if not url:
                print(f"⏭️ {slug}: sem URL configurada, pulando.")
                continue

            if access != "livre" and not INCLUDE_RESTRICTED:
                print(f"🔒 {slug}: projeto restrito (mantendo prints manuais de docs/).")
                continue

            out_dir = os.path.join("assets", slug)
            os.makedirs(out_dir, exist_ok=True)

            pc_path = os.path.join(out_dir, "preview-pc.jpg")
            mob_path = os.path.join(out_dir, "preview-mobile.jpg")

            if not FORCE and os.path.exists(pc_path) and os.path.exists(mob_path):
                print(f"✅ {slug}: já possui prévias (use --force para atualizar).")
                continue

            print(f"📸 Capturando {slug} ({url})...")
            ok_pc = capture_viewport(browser, url, pc_path, 1280, 800, is_mobile=False)
            ok_mob = capture_viewport(browser, url, mob_path, 390, 844, is_mobile=True)

            if ok_pc:
                project["img_pc"] = f"./assets/{slug}/preview-pc.jpg"
                updated = True
            if ok_mob:
                project["img_mobile"] = f"./assets/{slug}/preview-mobile.jpg"
                updated = True

        browser.close()

    if updated:
        with open(PROJECTS_FILE, "w", encoding="utf-8") as f:
            json.dump(data, f, ensure_ascii=False, indent=2)
        print("🎉 Capturas finalizadas e data/projects.json atualizado.")
    else:
        print("ℹ️ Nenhuma nova captura gerada.")


if __name__ == "__main__":
    main()
