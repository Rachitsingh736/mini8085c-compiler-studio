from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]


def test_start_script_never_kills_unrelated_processes():
    text = (ROOT / "start.sh").read_text()
    assert "kill -9" not in text
    assert "Address already in use" not in text or "Reusing" in text
    assert "/api/health" in text
    assert "will not kill unrelated" in text


def test_package_script_excludes_node_modules():
    text = (ROOT / "scripts" / "package.sh").read_text()
    assert "node_modules" in text
    assert "Mini8085C-Submission.zip" in text
