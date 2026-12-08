#!/usr/bin/env python3
"""Render a reviewed 六阶推进法 roadshow data contract into deterministic offline HTML and ZIP."""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import stat
import sys
import tempfile
import zipfile
from pathlib import Path, PurePosixPath
from typing import Any


SAFE_STEM = re.compile(r"^[a-z0-9][a-z0-9._-]{0,159}$")
SHA256 = re.compile(r"^[0-9a-f]{64}$")
SCHEMA_VERSION = "aipm.roadshow-report/v3"
OUTPUT_TYPES = {"Dialogue", "Artifact", "Action Trace", "Decision Card"}
CAPABILITY_ID = re.compile(r"^CAP-[0-9]{2,3}$")
USE_CASE_ID = re.compile(r"^UC-(?:[0-9]{2,3}|B[0-9]{2,3})$")
CAPABILITY_TYPES = {
    "T1 模型理解",
    "T2 模型生成",
    "T3 Agent 知识",
    "T4 Agent 记忆",
    "T5 Agent 工具",
    "T6 定时任务",
    "T7 Skill / SOP",
    "T8 自主进化",
}
COVERAGE_KINDS = (
    "主路径",
    "歧义 / 缺失",
    "失败 / 部分成功",
    "权限 / 安全",
    "暂停 / 退出",
)


def _sha256(payload: bytes) -> str:
    return hashlib.sha256(payload).hexdigest()


def _mapping(value: object, label: str) -> dict[str, Any]:
    if not isinstance(value, dict):
        raise ValueError(f"{label}_must_be_mapping")
    return value


def _list(value: object, label: str, *, exact: int | None = None, minimum: int | None = None, maximum: int | None = None) -> list[Any]:
    if not isinstance(value, list):
        raise ValueError(f"{label}_must_be_list")
    if exact is not None and len(value) != exact:
        raise ValueError(f"{label}_must_have_{exact}")
    if minimum is not None and len(value) < minimum:
        raise ValueError(f"{label}_too_short")
    if maximum is not None and len(value) > maximum:
        raise ValueError(f"{label}_too_long")
    return value


def _text(value: object, label: str) -> str:
    if not isinstance(value, str) or not value.strip():
        raise ValueError(f"{label}_missing")
    return value.strip()


def _integer(value: object, label: str, *, minimum: int | None = None, maximum: int | None = None) -> int:
    if not isinstance(value, int) or isinstance(value, bool):
        raise ValueError(f"{label}_must_be_integer")
    if minimum is not None and value < minimum:
        raise ValueError(f"{label}_too_small")
    if maximum is not None and value > maximum:
        raise ValueError(f"{label}_too_large")
    return value


def _text_fields(value: object, label: str, fields: tuple[str, ...]) -> dict[str, Any]:
    row = _mapping(value, label)
    for field in fields:
        _text(row.get(field), f"{label}_{field}")
    return row


def _source_artifacts(value: object) -> list[dict[str, str]]:
    rows = _list(value, "source_artifacts", minimum=1)
    normalized: list[dict[str, str]] = []
    seen: set[str] = set()
    for index, raw in enumerate(rows):
        row = _mapping(raw, f"source_artifact_{index}")
        if set(row) != {"path", "sha256"}:
            raise ValueError("source_artifact_schema_invalid")
        path = _text(row["path"], "source_artifact_path")
        pure = PurePosixPath(path)
        if pure.is_absolute() or not pure.parts or ".." in pure.parts or "\\" in path or path in seen:
            raise ValueError("unsafe_source_artifact_path")
        digest = _text(row["sha256"], "source_artifact_sha256")
        if not SHA256.fullmatch(digest):
            raise ValueError("source_artifact_sha256_invalid")
        seen.add(path)
        normalized.append({"path": path, "sha256": digest})
    return normalized


def validate_contract(value: object) -> dict[str, Any]:
    data = _mapping(value, "roadshow")
    required = {
        "schema_version", "html_consent_current_request", "source_artifacts", "meta",
        "discover", "define", "design", "demo", "detect", "close",
    }
    if set(data) != required:
        raise ValueError("roadshow_top_level_schema_invalid")
    if data.get("schema_version") != SCHEMA_VERSION:
        raise ValueError("roadshow_schema_version_invalid")
    if data.get("html_consent_current_request") is not True:
        raise ValueError("html_consent_required")
    _source_artifacts(data["source_artifacts"])

    _text_fields(data["meta"], "meta", ("app_name", "creator", "product_type", "one_liner", "promise"))

    discover = _text_fields(data["discover"], "discover", ("direction", "hypothesis", "decision"))
    for item in _list(discover.get("evidence"), "discover_evidence", exact=3):
        _text(item, "discover_evidence_item")
    for gate in _list(discover.get("gates"), "discover_gates", exact=4):
        _text_fields(gate, "discover_gate", ("name", "status", "detail"))

    define = _text_fields(data["define"], "define", ("jtbd", "value", "boundary"))
    for item in _list(define.get("p0"), "define_p0", exact=3):
        _text(item, "define_p0_item")
    for item in _list(define.get("story"), "define_story", minimum=5, maximum=8):
        row = _text_fields(item, "define_story_item", ("id", "title", "story_sentence"))
        sentence = row["story_sentence"]
        if "作为" not in sentence or not any(token in sentence for token in ("我想", "我希望")) or "以便" not in sentence:
            raise ValueError("story_sentence_invalid")
    for item in _list(define.get("metrics"), "define_metrics", exact=4):
        _text_fields(item, "define_metric", ("role", "name", "detail"))

    design = _text_fields(data["design"], "design", ("excluded_capability",))
    for item in _list(design.get("journey"), "journey", minimum=6, maximum=8):
        _text_fields(item, "journey_item", ("id", "name", "note"))
    key_moment = _text_fields(
        design.get("key_moment"),
        "journey_key_moment",
        ("stage_id", "current_state", "target_state", "advantage"),
    )
    journey_ids = {item["id"] for item in design["journey"]}
    if key_moment["stage_id"] not in journey_ids:
        raise ValueError("journey_key_moment_stage_invalid")
    use_cases = _list(design.get("use_cases"), "use_cases")
    if len(use_cases) != 4:
        raise ValueError("use_cases_must_have_four")
    for item in use_cases:
        row = _text_fields(item, "use_case", ("id", "name", "detail", "kind"))
        output = _text_fields(row.get("example"), "use_case_example", ("type", "title", "summary", "proof"))
        if output["type"] not in OUTPUT_TYPES:
            raise ValueError("use_case_example_type_invalid")
        for example_item in _list(output.get("items"), "use_case_example_items", minimum=2, maximum=8):
            _text_fields(example_item, "use_case_example_item", ("label", "text"))
    if sum(item.get("boundary") is True for item in use_cases) != 1:
        raise ValueError("use_cases_boundary_count_invalid")
    seen_capability_ids: set[str] = set()
    for item in _list(design.get("capabilities"), "capabilities", minimum=5, maximum=8):
        row = _text_fields(
            item,
            "capability",
            ("id", "name", "business_result", "primary_type", "boundary"),
        )
        capability_id = row["id"]
        if not CAPABILITY_ID.fullmatch(capability_id) or capability_id in seen_capability_ids:
            raise ValueError("capability_id_invalid")
        seen_capability_ids.add(capability_id)
        source_use_cases = _list(row.get("source_use_cases"), "capability_source_use_cases", minimum=1, maximum=4)
        if any(not USE_CASE_ID.fullmatch(_text(value, "capability_source_use_case")) for value in source_use_cases):
            raise ValueError("capability_use_case_invalid")
        primary_type = row["primary_type"]
        if primary_type not in CAPABILITY_TYPES:
            raise ValueError("capability_primary_type_invalid")
        supporting_types = _list(row.get("supporting_types"), "capability_supporting_types", maximum=5)
        normalized_supporting_types = [_text(value, "capability_supporting_type") for value in supporting_types]
        if (
            any(value not in CAPABILITY_TYPES for value in normalized_supporting_types)
            or primary_type in normalized_supporting_types
            or len(set(normalized_supporting_types)) != len(normalized_supporting_types)
        ):
            raise ValueError("capability_supporting_types_invalid")
        design_fields = _list(row.get("design_fields"), "capability_design_fields")
        if not 1 <= len(design_fields) <= 2:
            raise ValueError("capability_design_fields_invalid")
        for field in design_fields:
            _text_fields(field, "capability_design_field", ("name", "value"))

    demo = _text_fields(
        data["demo"], "demo",
        ("gt_version", "gt_status", "gt_note", "coverage_note", "evidence_boundary", "mode"),
    )
    gt_cases = _list(demo.get("gt_cases"), "gt_cases", minimum=1)
    for item in gt_cases:
        _text_fields(item, "gt_case", ("id", "case", "precondition", "trigger", "expected", "criteria", "trace_state"))
    if _integer(demo.get("gt_case_total"), "gt_case_total", minimum=1) != len(gt_cases):
        raise ValueError("gt_case_total_mismatch")
    _integer(demo.get("gt_atomic_total"), "gt_atomic_total", minimum=1)
    _integer(demo.get("gt_page_size"), "gt_page_size", minimum=3, maximum=8)
    for item in _list(demo.get("common_rules"), "common_rules", exact=3):
        _text(item, "common_rule")
    coverage = _list(demo.get("coverage"), "coverage")
    if len(coverage) != 5:
        raise ValueError("coverage_must_have_five")
    for expected, item in zip(COVERAGE_KINDS, coverage, strict=True):
        row = _text_fields(item, "coverage_item", ("count", "kind", "sample"))
        if row["kind"] != expected:
            raise ValueError("coverage_kind_order_invalid")
    for item in _list(demo.get("demo_script"), "demo_script", exact=4):
        _text(item, "demo_script_item")
    _text_fields(demo.get("app_square"), "app_square", ("app_name", "version", "status", "entry", "how_to_try"))

    detect = _text_fields(data["detect"], "detect", ("evaluation_type", "decision_question", "scale", "per_case", "engine_note"))
    if not isinstance(detect.get("optional"), bool):
        raise ValueError("detect_optional_invalid")
    evaluations = _list(detect.get("use_case_evaluations"), "use_case_evaluations")
    expected_use_case_ids = [row["id"] for row in use_cases]
    actual_use_case_ids: list[str] = []
    for item in evaluations:
        row = _text_fields(item, "use_case_evaluation", ("use_case_id", "use_case_name", "decision"))
        actual_use_case_ids.append(row["use_case_id"])
        for dimension in _list(row.get("dimensions"), "evaluation_dimensions", minimum=2, maximum=5):
            _text_fields(dimension, "evaluation_dimension", ("name", "focus", "pass_rule"))
    if actual_use_case_ids != expected_use_case_ids:
        raise ValueError("evaluation_use_case_coverage_invalid")
    for item in _list(detect.get("dataset"), "detect_dataset", exact=3):
        _text_fields(item, "detect_dataset_item", ("value", "label", "note"))
    for item in _list(detect.get("engine"), "detect_engine", exact=6):
        _text(item, "detect_engine_item")

    close = _text_fields(data["close"], "close", ("final_line", "action"))
    for field in ("shown", "unproven"):
        for item in _list(close.get(field), f"close_{field}", exact=3):
            _text(item, f"close_{field}_item")
    return data


def _safe_json_for_script(value: dict[str, Any]) -> str:
    payload = json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(",", ":"))
    return (
        payload.replace("&", "\\u0026")
        .replace("<", "\\u003c")
        .replace(">", "\\u003e")
        .replace("\u2028", "\\u2028")
        .replace("\u2029", "\\u2029")
    )


def _safe_output_root(path: Path) -> Path:
    absolute = path.absolute()
    for candidate in (absolute, *absolute.parents):
        if candidate.exists() and candidate.is_symlink():
            raise ValueError("unsafe_output_root")
    return absolute


def _deterministic_zip(path: Path, stem: str, html: bytes) -> None:
    info = zipfile.ZipInfo(f"{stem}/index.html", date_time=(1980, 1, 1, 0, 0, 0))
    info.compress_type = zipfile.ZIP_DEFLATED
    info.create_system = 3
    info.external_attr = (stat.S_IFREG | 0o644) << 16
    with zipfile.ZipFile(path, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=9) as archive:
        archive.writestr(info, html)


def render(*, input_path: Path, output_root: Path, stem: str) -> dict[str, Any]:
    if not SAFE_STEM.fullmatch(stem):
        raise ValueError("unsafe_stem")
    if input_path.is_symlink() or not input_path.is_file():
        raise ValueError("input_missing_or_unsafe")
    try:
        raw = json.loads(input_path.read_text(encoding="utf-8"))
    except (OSError, UnicodeDecodeError, json.JSONDecodeError) as exc:
        raise ValueError("input_json_invalid") from exc
    data = validate_contract(raw)
    template_path = Path(__file__).resolve().parents[1] / "assets/templates/roadshow-report.html.tpl"
    template = template_path.read_text(encoding="utf-8")
    marker = "{{ ROADSHOW_DATA_JSON }}"
    if template.count(marker) != 1:
        raise ValueError("roadshow_template_marker_invalid")
    html = template.replace(marker, _safe_json_for_script(data)).encode("utf-8")

    output_root = _safe_output_root(output_root)
    html_root = output_root / stem
    zip_path = output_root / f"{stem}.zip"
    receipt_path = output_root / "receipts" / f"{stem}.roadshow.receipt.json"
    for target in (html_root, zip_path, receipt_path):
        if target.exists() or target.is_symlink():
            raise ValueError(f"version_collision:{target.name}")

    output_root.parent.mkdir(parents=True, exist_ok=True)
    stage_parent = Path(tempfile.mkdtemp(prefix=".aipm-roadshow-", dir=output_root.parent))
    try:
        stage_html_root = stage_parent / stem
        stage_html_root.mkdir(parents=True)
        stage_html = stage_html_root / "index.html"
        stage_html.write_bytes(html)
        stage_zip = stage_parent / f"{stem}.zip"
        _deterministic_zip(stage_zip, stem, html)
        with zipfile.ZipFile(stage_zip) as archive:
            if archive.testzip() is not None or archive.namelist() != [f"{stem}/index.html"]:
                raise ValueError("zip_readback_failed")
            if archive.read(archive.namelist()[0]) != html:
                raise ValueError("zip_payload_mismatch")
        source_rows = _source_artifacts(data["source_artifacts"])
        source_aggregate = _sha256(
            (json.dumps(source_rows, ensure_ascii=False, sort_keys=True, separators=(",", ":")) + "\n").encode("utf-8")
        )
        receipt = {
            "schema_version": "aipm.roadshow-readback/v1",
            "status": "ready_for_optional_delivery",
            "stem": stem,
            "html_relative_path": f"{stem}/index.html",
            "zip_relative_path": f"{stem}.zip",
            "html_sha256": _sha256(html),
            "zip_sha256": _sha256(stage_zip.read_bytes()),
            "source_artifact_count": len(source_rows),
            "source_artifact_aggregate_sha256": source_aggregate,
            "read_back": True,
            "external_delivery_authority": "none",
        }
        stage_receipts = stage_parent / "receipts"
        stage_receipts.mkdir()
        stage_receipt = stage_receipts / receipt_path.name
        stage_receipt.write_text(json.dumps(receipt, ensure_ascii=False, sort_keys=True, separators=(",", ":")) + "\n", encoding="utf-8")

        output_root.mkdir(exist_ok=True)
        os.replace(stage_html_root, html_root)
        os.replace(stage_zip, zip_path)
        (output_root / "receipts").mkdir(exist_ok=True)
        os.replace(stage_receipt, receipt_path)
        if html_root.joinpath("index.html").read_bytes() != html or _sha256(zip_path.read_bytes()) != receipt["zip_sha256"]:
            raise IOError("final_readback_mismatch")
        return receipt
    finally:
        for path in sorted(stage_parent.rglob("*"), reverse=True):
            if path.is_file():
                path.unlink()
            elif path.is_dir():
                path.rmdir()
        stage_parent.rmdir()


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input", required=True, type=Path)
    parser.add_argument("--output-root", required=True, type=Path)
    parser.add_argument("--stem", required=True)
    args = parser.parse_args()
    try:
        receipt = render(input_path=args.input, output_root=args.output_root, stem=args.stem)
    except (OSError, ValueError, TypeError, KeyError) as exc:
        print(str(exc), file=sys.stderr)
        return 2
    print(json.dumps(receipt, ensure_ascii=False, sort_keys=True, separators=(",", ":")))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
