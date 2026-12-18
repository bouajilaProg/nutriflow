from html.parser import HTMLParser
from pathlib import Path
import sys
from urllib.parse import unquote, urlsplit


class References(HTMLParser):
    def __init__(self):
        super().__init__()
        self.paths = []

    def handle_starttag(self, tag, attrs):
        for name, value in attrs:
            if name in {"href", "src"} and value:
                self.paths.append((self.getpos()[0], value))


site = Path(sys.argv[1]).resolve()
if not (site / "index.html").is_file():
    sys.exit("The Pages artifact is missing its root index.html")

errors = []
pages = sorted(site.rglob("*.html"))
for page in pages:
    parser = References()
    parser.feed(page.read_text(encoding="utf-8"))
    parser.close()
    for line, reference in parser.paths:
        url = urlsplit(reference)
        if url.scheme or url.netloc or not url.path:
            continue
        path = unquote(url.path)
        target = (page.parent / path).resolve()
        if target.is_dir():
            target /= "index.html"
        if path.startswith("/") or not target.is_relative_to(site) or not target.is_file():
            errors.append(f"{page.relative_to(site)}:{line}: invalid local URL {reference!r}")

if errors:
    sys.exit("\n".join(errors))

print(f"Checked local references in {len(pages)} HTML pages")
