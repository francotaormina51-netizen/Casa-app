"""Costruisce il sito: public/ (sito vero) e prova/ (con server finto per i test)."""
import json
import shutil
from pathlib import Path

BASE = Path(__file__).parent
SRC = BASE / "src"
CATALOGO = Path("/home/claude/catalogo/output/catalogo.json")
cfg_file = BASE / "config.json"
cfg = json.loads(cfg_file.read_text()) if cfg_file.exists() else {"url": "", "key": ""}

cat = json.loads(CATALOGO.read_text(encoding="utf-8"))
gruppi = [{"id": g["id"], "nome": g["nome"]["it"], "categoria": g["categoria"]} for g in cat["gruppi"]]
catalogo_json = "[\n" + ",\n".join(json.dumps(o, ensure_ascii=False) for o in cat["oggetti"]) + "\n]\n"

ORDINE = ["core.js", "api.js", "views0.js", "views1.js", "views2.js"]
js = "\n".join((SRC / f).read_text(encoding="utf-8") for f in ORDINE)
css = (SRC / "styles.css").read_text(encoding="utf-8")
tpl = (SRC / "index.template.html").read_text(encoding="utf-8")


def costruisci(out: Path, finta: bool):
    if out.exists():
        shutil.rmtree(out)
    (out / "img").mkdir(parents=True)
    (out / "vendor").mkdir()
    libs = '<script src="finta.js"></script>' if finta else '<script src="vendor/supabase.js"></script>'
    html = (tpl.replace("/*CSS*/", css)
               .replace("/*LIBRERIE*/", libs)
               .replace("/*CONFIG*/", json.dumps(cfg))
               .replace("/*GRUPPI*/", json.dumps(gruppi, ensure_ascii=False))
               .replace("/*JS*/", js))
    (out / "index.html").write_text(html, encoding="utf-8")
    (out / "catalogo.json").write_text(catalogo_json, encoding="utf-8")
    for p in (BASE / "img").glob("*.png"):
        shutil.copy(p, out / "img" / p.name)
    manifest = {
        "name": "DailyHome", "short_name": "DailyHome", "lang": "it", "start_url": "./", "scope": "./",
        "display": "standalone", "background_color": "#FBF1EA", "theme_color": "#FBF1EA",
        "icons": [
            {"src": "img/icona-192.png", "sizes": "192x192", "type": "image/png"},
            {"src": "img/icona-512.png", "sizes": "512x512", "type": "image/png"},
            {"src": "img/icona-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable"},
        ],
    }
    (out / "manifest.webmanifest").write_text(json.dumps(manifest, ensure_ascii=False, indent=1), encoding="utf-8")
    if finta:
        shutil.copy(SRC / "finta.js", out / "finta.js")
    else:
        shutil.copy(BASE / "vendor/package/dist/umd/supabase.js", out / "vendor/supabase.js")
        import hashlib
        files = ["./", "./index.html", "./catalogo.json", "./vendor/supabase.js", "./manifest.webmanifest"] + \
            sorted("./img/" + p.name for p in (out / "img").glob("*.png"))
        h = hashlib.sha256()
        for f in files[1:]:
            h.update((out / f[2:]).read_bytes())
        sw = (SRC / "sw.js").read_text(encoding="utf-8").replace("__VERSIONE__", h.hexdigest()[:12]).replace("__FILE__", json.dumps(files))
        (out / "sw.js").write_text(sw, encoding="utf-8")
    print(out.name, "index.html", len(html) // 1024, "KB")


costruisci(BASE / "public", finta=False)
costruisci(BASE / "prova", finta=True)
