"""Deterministic read-only router for published Course Knowledge."""

from __future__ import annotations

import argparse
import hashlib
import json
import re
import unicodedata
from pathlib import Path, PurePosixPath
from typing import Any

import yaml


REQUIRED = (
    "registry.yaml",
    "course-progress.yaml",
    "mappings/topic-course-map.yaml",
    "section-index.json",
    "qa-route-index.json",
    "course-checksums.sha256",
)


def _not_ready(error: str, **details: Any) -> dict[str, Any]:
    return {
        "status": "knowledge_not_ready",
        "error": error,
        **details,
        "sections": [],
        "fallback": "forbidden",
    }


def _safe_file(root: Path, relative: str) -> Path:
    rel = PurePosixPath(relative)
    if rel.is_absolute() or ".." in rel.parts or not rel.parts:
        raise ValueError("unsafe_runtime_reference")
    target = root.joinpath(*rel.parts)
    if target.is_symlink() or not target.is_file():
        raise FileNotFoundError(relative)
    target.resolve().relative_to(root.resolve())
    return target


def _load_yaml(path: Path) -> Any:
    return yaml.safe_load(path.read_text(encoding="utf-8"))


def _load_json(path: Path) -> Any:
    return json.loads(path.read_text(encoding="utf-8"))


def _sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def _explicit_unit(query: str) -> str | None:
    match = re.search(r"(?i)w\s*(\d+)\s*(?:s|session)\s*(\d+)", query)
    return f"w{int(match.group(1))}-session{int(match.group(2))}" if match else None


def _normalize_question(question: str) -> str:
    return "".join(
        character
        for character in unicodedata.normalize("NFKC", question).casefold()
        if character.isalnum()
    )


def _select_topic(query: str, manifest: dict[str, Any], routes: list[dict[str, Any]]) -> dict[str, Any] | None:
    query_lower = query.lower()
    candidates: list[tuple[int, str, dict[str, Any]]] = []
    topics = {item["topic_id"]: item for item in manifest.get("topics", [])}
    for route in routes:
        topic = topics.get(route.get("topic_id"), {})
        score = sum(len(str(keyword)) for keyword in topic.get("keywords", []) if str(keyword).lower() in query_lower)
        if str(route.get("topic_id", "")).lower() in query_lower:
            score += 100
        candidates.append((score, str(route.get("topic_id", "")), route))
    if not candidates:
        return None
    candidates.sort(key=lambda item: (-item[0], item[1]))
    return candidates[0][2] if candidates[0][0] > 0 or len(candidates) == 1 else None


def _global_topic_route(query: str, topic_map: dict[str, Any], index: dict[str, Any]) -> dict[str, Any] | None:
    query_lower = query.lower()
    normalized_query = _normalize_question(query)
    sections = {entry.get("section_id"): entry for entry in index.get("sections", [])}
    ranked: list[tuple[int, str, str, dict[str, Any]]] = []
    for route in topic_map.get("topics", []):
        topic_id = str(route.get("topic_id", ""))
        score = 0
        if normalized_query and normalized_query in {
            _normalize_question(str(variant)) for variant in route.get("user_query_variants", [])
        }:
            score += 10_000
        for keyword in route.get("keywords", []):
            normalized = str(keyword).strip().lower()
            if normalized and normalized in query_lower:
                score += 20 + len(normalized)
        for token in re.findall(r"[a-z0-9]+", topic_id.lower()):
            if len(token) >= 2 and re.search(rf"(?<![a-z0-9]){re.escape(token)}(?![a-z0-9])", query_lower):
                score += 10 + len(token)
        first_ref = next(iter(route.get("section_refs", [])), None)
        heading = str(sections.get(first_ref, {}).get("heading", ""))
        for segment in re.split(r"[\s，：｜、；—]+", heading):
            normalized = segment.strip().lower()
            if len(normalized) >= 2 and normalized in query_lower:
                score += 5 + len(normalized)
        ranked.append((score, str(route.get("course_unit_id", "")), topic_id, route))
    ranked.sort(key=lambda item: (-item[0], item[1], item[2]))
    if not ranked or ranked[0][0] == 0:
        return None
    if len(ranked) > 1 and ranked[0][0] == ranked[1][0] and ranked[0][1:3] != ranked[1][1:3]:
        return None
    return ranked[0][3]


def _qa_matches(query: str, qa_index: dict[str, Any]) -> list[dict[str, Any]]:
    if qa_index.get("schema_version") != "aipm.knowledge.course-qa-route-index/v1":
        raise ValueError("invalid qa route index")
    routes = qa_index.get("routes")
    counts = qa_index.get("counts")
    if not isinstance(routes, list) or counts != {
        "total": 352,
        "resolved": 310,
        "knowledge_not_ready": 42,
    }:
        raise ValueError("invalid qa route index")
    normalized_query = _normalize_question(query)
    expected_keys = {
        "qa_id", "question", "normalized_question", "question_sha256",
        "course_unit_id", "routing_status", "answer_section_ids", "answer_authority_ref",
    }
    matches = []
    for route in routes:
        if not isinstance(route, dict) or set(route) != expected_keys:
            raise ValueError("invalid qa route")
        question = route["question"]
        if (
            not isinstance(question, str)
            or route["normalized_question"] != _normalize_question(question)
            or route["question_sha256"] != hashlib.sha256(question.encode("utf-8")).hexdigest()
        ):
            raise ValueError("invalid qa route digest")
        status = route["routing_status"]
        refs = route["answer_section_ids"]
        if status == "resolved":
            if not isinstance(refs, list) or not 1 <= len(refs) <= 3 or not route["answer_authority_ref"]:
                raise ValueError("invalid resolved qa route")
        elif status == "knowledge_not_ready":
            if refs != [] or route["answer_authority_ref"] is not None:
                raise ValueError("invalid not-ready qa route")
        else:
            raise ValueError("invalid qa routing status")
        if normalized_query and route["normalized_question"] == normalized_query:
            matches.append(route)
    if matches:
        contracts = {
            json.dumps(
                {
                    key: item[key]
                    for key in ("course_unit_id", "routing_status", "answer_section_ids", "answer_authority_ref")
                },
                ensure_ascii=False,
                sort_keys=True,
            )
            for item in matches
        }
        if len(contracts) != 1:
            raise ValueError("conflicting normalized qa routes")
    return matches


def _ledger(root: Path) -> dict[str, str]:
    ledger: dict[str, str] = {}
    for line in _safe_file(root, "course-checksums.sha256").read_text(encoding="utf-8").splitlines():
        if not line.strip():
            continue
        digest, separator, relative = line.partition("  ")
        rel = PurePosixPath(relative)
        if separator != "  " or len(digest) != 64 or rel.is_absolute() or ".." in rel.parts or relative in ledger:
            raise ValueError("checksum_ledger_invalid")
        ledger[relative] = digest
    return ledger


def _verify_ledger_file(root: Path, ledger: dict[str, str], relative: str) -> Path:
    target = _safe_file(root, relative)
    if ledger.get(relative) != _sha256(target):
        raise RuntimeError(relative)
    return target


def route_course(knowledge_root: Path, query: str) -> dict[str, Any]:
    root = Path(knowledge_root)
    if root.is_symlink() or not root.is_dir():
        return _not_ready("unsafe_knowledge_root")
    for relative in REQUIRED:
        try:
            _safe_file(root, relative)
        except (FileNotFoundError, ValueError):
            return _not_ready("required_runtime_asset_missing", missing=relative)

    try:
        ledger = _ledger(root)
        registry = _load_yaml(_verify_ledger_file(root, ledger, "registry.yaml"))
        progress = _load_yaml(_verify_ledger_file(root, ledger, "course-progress.yaml"))
        topic_map = _load_yaml(_verify_ledger_file(root, ledger, "mappings/topic-course-map.yaml"))
        index = _load_json(_verify_ledger_file(root, ledger, "section-index.json"))
        qa_index = _load_json(_verify_ledger_file(root, ledger, "qa-route-index.json"))
        qa_matches = _qa_matches(query, qa_index)
    except RuntimeError as exc:
        return _not_ready("runtime_asset_hash_conflict", path=str(exc))
    except (OSError, ValueError, json.JSONDecodeError, yaml.YAMLError):
        return _not_ready("runtime_index_invalid")

    units = {item["course_unit_id"]: item for item in registry.get("units", [])}
    progress_states = {item["course_unit_id"]: item["status"] for item in progress.get("units", [])}
    qa_route = qa_matches[0] if qa_matches else None
    matched_qa_ids = [item["qa_id"] for item in qa_matches]
    if qa_route and qa_route["routing_status"] == "knowledge_not_ready":
        return _not_ready(
            "qa_route_not_ready",
            course_unit_id=qa_route["course_unit_id"],
            matched_qa_ids=matched_qa_ids,
            route_kind="qa_ledger",
        )
    unit_id = qa_route["course_unit_id"] if qa_route else _explicit_unit(query)
    preferred_route = None
    if unit_id is None and qa_route is None:
        preferred_route = _global_topic_route(query, topic_map, index)
        if preferred_route is not None:
            unit_id = preferred_route.get("course_unit_id")
    if unit_id is None:
        ranked = []
        for item in units.values():
            score = sum(1 for token in re.findall(r"[A-Za-z0-9_-]+|[\u4e00-\u9fff]{2,}", str(item.get("title", ""))) if token.lower() in query.lower())
            ranked.append((score, item["course_unit_id"]))
        ranked.sort(key=lambda item: (-item[0], item[1]))
        unit_id = ranked[0][1] if ranked and ranked[0][0] > 0 else None
    if unit_id not in units:
        return {"status": "unresolved", "error": "course_unit_not_found", "sections": []}

    unit = units[unit_id]
    if progress_states.get(unit_id) != unit.get("status"):
        return _not_ready("publication_state_conflict", course_unit_id=unit_id)
    try:
        manifest_ref = str(unit["manifest_ref"])
        manifest_path = _verify_ledger_file(root, ledger, manifest_ref)
        manifest = _load_yaml(manifest_path)
    except RuntimeError as exc:
        return _not_ready("runtime_asset_hash_conflict", path=str(exc))
    except (KeyError, OSError, ValueError, yaml.YAMLError):
        return _not_ready("unit_manifest_invalid", course_unit_id=unit_id)
    if manifest.get("course_unit_id") != unit_id or manifest.get("status") != unit.get("status"):
        return _not_ready("unit_manifest_conflict", course_unit_id=unit_id)
    if unit["status"] != "published":
        return {
            "status": unit["status"],
            "course_unit_id": unit_id,
            "title": unit.get("title"),
            "sections": [],
            "next_action": "wait_for_published_course_projection",
        }

    if unit_id == "w6-session1":
        roles = [item.get("role") for item in manifest.get("canonical_bodies", [])]
        qa_sets = manifest.get("qa_sets", [])
        if roles != ["owner_article", "final_script", "owner_visual_companion"] or manifest.get("conflict_order") != [
            "owner_article", "final_script", "owner_visual_companion", "classroom_real"
        ] or not any(item.get("qa_type") == "classroom_real" and item.get("count") == 9 for item in qa_sets):
            return _not_ready("w6s1_authority_contract_conflict", course_unit_id=unit_id)
    if unit_id == "w6-session2":
        roles = [item.get("role") for item in manifest.get("canonical_bodies", [])]
        qa_sets = {item.get("qa_type"): item for item in manifest.get("qa_sets", [])}
        if (
            roles != ["owner_article"]
            or manifest.get("conflict_order") != ["owner_article", "classroom_real", "teaching_predicted"]
            or qa_sets.get("classroom_real", {}).get("count") != 21
            or qa_sets.get("teaching_predicted", {}).get("count", 0) < 10
        ):
            return _not_ready("w6s2_authority_contract_conflict", course_unit_id=unit_id)

    mapped_routes = [route for route in topic_map.get("topics", []) if route.get("course_unit_id") == unit_id]
    indexed = {
        (route.get("course_unit_id"), route.get("topic_id")): route
        for route in index.get("routes", [])
    }
    routes = []
    for mapped in mapped_routes:
        indexed_route = indexed.get((unit_id, mapped.get("topic_id")))
        if indexed_route is None or indexed_route.get("section_refs") != mapped.get("section_refs"):
            return _not_ready("topic_route_conflict", course_unit_id=unit_id, topic_id=mapped.get("topic_id"))
        routes.append(mapped)
    route = (
        {"topic_id": "qa-ledger", "section_refs": qa_route["answer_section_ids"]}
        if qa_route
        else preferred_route if preferred_route in routes else _select_topic(query, manifest, routes)
    )
    if route is None:
        return {"status": "needs_clarification", "course_unit_id": unit_id, "sections": []}
    section_map = {entry["section_id"]: entry for entry in index.get("sections", [])}
    unit_prefix = PurePosixPath(manifest_path.parent.relative_to(root).as_posix())
    if qa_route:
        authority = PurePosixPath(str(qa_route["answer_authority_ref"]))
        expected_authority = (unit_prefix / authority).as_posix()
        if authority.is_absolute() or ".." in authority.parts or expected_authority not in {
            section_map[section_ref]["path"]
            for section_ref in qa_route["answer_section_ids"]
            if section_ref in section_map
        }:
            return _not_ready(
                "qa_authority_conflict",
                course_unit_id=unit_id,
                matched_qa_ids=matched_qa_ids,
            )
    loaded = []
    body_cache: dict[str, list[str]] = {}
    canonical = {}
    for body in manifest.get("canonical_bodies", []):
        relative = PurePosixPath(str(body.get("path", "")))
        if relative.is_absolute() or ".." in relative.parts or not relative.parts:
            return _not_ready("canonical_body_reference_invalid", course_unit_id=unit_id)
        canonical[(unit_prefix / relative).as_posix()] = body
    for section_ref in route.get("section_refs", [])[:3]:
        section = section_map.get(section_ref)
        if not isinstance(section, dict) or section.get("course_unit_id") != unit_id:
            return _not_ready("section_reference_invalid", course_unit_id=unit_id, section_ref=section_ref)
        try:
            body_path = _verify_ledger_file(root, ledger, str(section["path"]))
        except RuntimeError as exc:
            return _not_ready("runtime_asset_hash_conflict", path=str(exc))
        except (FileNotFoundError, ValueError):
            return _not_ready("section_body_missing", course_unit_id=unit_id, section_ref=section_ref)
        if _sha256(body_path) != section.get("sha256"):
            return _not_ready("section_hash_conflict", course_unit_id=unit_id, section_ref=section_ref)
        body_contract = canonical.get(section["path"])
        if body_contract and body_contract.get("runtime_sha256") != section.get("sha256"):
            return _not_ready("manifest_section_hash_conflict", course_unit_id=unit_id, section_ref=section_ref)
        lines = body_cache.setdefault(section["path"], body_path.read_text(encoding="utf-8").splitlines())
        start, end = section.get("start_line"), section.get("end_line")
        if not isinstance(start, int) or not isinstance(end, int) or start < 1 or end < start or end > len(lines):
            return _not_ready("section_range_invalid", course_unit_id=unit_id, section_ref=section_ref)
        loaded.append({
            "section_ref": section_ref,
            "source_role": body_contract["role"] if body_contract else "declared_supplement",
            "path": section["path"],
            "start_line": start,
            "end_line": end,
            "body": "\n".join(lines[start - 1:end]),
        })
    return {
        "status": "published",
        "course_unit_id": unit_id,
        "title": unit.get("title"),
        "topic_id": route["topic_id"],
        "sections": loaded,
        "metadata_files_read": 7,
        "content_files_read": len(body_cache),
        "total_files_read": 7 + len(body_cache),
        "fallback": "forbidden",
        "route_kind": "qa_ledger" if qa_route else "topic",
        "matched_qa_ids": matched_qa_ids,
    }


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--knowledge-root", required=True, type=Path)
    parser.add_argument("--query", required=True)
    args = parser.parse_args()
    print(json.dumps(route_course(args.knowledge_root, args.query), ensure_ascii=False, sort_keys=True))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
