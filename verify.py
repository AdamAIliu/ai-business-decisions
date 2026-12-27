"""Run python3 verify.py from an extracted release. Uses the Python standard library."""
from pathlib import Path
from zipfile import ZipFile
from hashlib import sha256
import json
import re
import subprocess
import sys
from xml.etree import ElementTree as ET

root = Path(__file__).resolve().parent


def read(name):
    return (root / name).read_text(encoding="utf-8")


def require(ok, context):
    if not ok:
        raise SystemExit(str(context))


def check_course(lang):
    course = json.loads(read(f"{lang}/course.json"))
    syllabus = read(f"{lang}/guide/syllabus.md")
    exercises = read(f"{lang}/practice/workbook.md").replace(r"\_", "_")
    checks = re.split(r"^## ", read(f"{lang}/practice/self-check.md"), flags=re.M)[1:]
    require(len(checks) == len(course["plan"]) == len(course["questions"]) == 36, lang)
    answers = []
    for n, (lesson, question, block) in enumerate(zip(course["plan"], course["questions"], checks), 1):
        key = f"{n:02d}"
        label = f"{lang}, lesson {key}"
        article = read(f"{lang}/lessons/{key}.md")
        require(lesson["id"] == key and article.startswith("# " + lesson["title"] + "\n"), label)
        require(all(lesson[k] in syllabus for k in ("title", "goal", "task", "check")), label + " syllabus")
        require(all(lesson[k] in exercises for k in ("task", "check", "worksheet")), label + " worksheet")
        prompt, options, correct, reason = question
        listed = re.findall(r"^- [A-C]\s+(.+)$", block, re.M)
        require(prompt in block and reason in block and options == listed, label + " quiz")
        require("**" + "ABC"[correct] in block, label + " answer")
        answers.append(correct)
    return answers


def check_workbooks():
    catalog = json.loads(read("tools/catalog.json"))
    require(len(catalog) == 9, "Expected nine tools")
    paths = [root / "tools" / t["file"] for t in catalog]
    paths += [root / "units" / n for n in ("first-case.xlsx", "pricing-cad.xlsx")]
    for path in paths:
        with ZipFile(path) as z:
            require(z.testzip() is None, path.name)
            require(not any("externalLinks/" in n or "vbaProject" in n for n in z.namelist()), path.name)
            counts = []
            for i in (1, 2):
                sheet = ET.fromstring(z.read(f"xl/worksheets/sheet{i}.xml"))
                cells = [c for c in sheet.iterfind(".//{*}c") if c.find("{*}f") is not None]
                require(all(c.get("t") != "e" and c.find("{*}v") is not None for c in cells), path.name)
                counts.append(len(cells))
            require(counts[0] == counts[1] > 0, path.name)


def check_downloads():
    for archive in ("books/reader.zip", "tools/business-tools.zip", "huddle/teach-pricing.zip"):
        with ZipFile(root / archive) as z:
            require(z.testzip() is None, archive)
            for name in ("LICENSE", "LICENSE-CONTENT.md"):
                require(z.read(name) == (root / name).read_bytes(), (archive, name))


def check_books():
    release = json.loads(read("books/edition.json"))
    files = release["files"]
    for rel, expected in files.items():
        if sha256((root / rel).read_bytes()).hexdigest() != expected:
            raise SystemExit(f"Changed since the print review: {rel}. Check both editions before release.")


if __name__ == "__main__":
    if not __debug__:
        raise SystemExit("Run without Python optimization flags.")
    subprocess.run([sys.executable, "build.py", "--check"], cwd=root, check=True)
    require(check_course("en") == check_course("zh"), "Compare answer keys")
    check_workbooks()
    check_downloads()
    check_books()
    print("OK · quizzes, worksheets, workbook structure and print release inventory")

