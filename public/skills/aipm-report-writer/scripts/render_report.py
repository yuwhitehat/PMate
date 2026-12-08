#!/usr/bin/env python3
"""Validate a reviewed business source and create local report projections."""

from __future__ import annotations

import argparse
import importlib.util
import json
import os
import shutil
import tempfile
from pathlib import Path, PurePosixPath
from typing import Any

import yaml


ARTIFACT_TYPES = ("markdown", "html", "zip")
BUNDLE_SENTINEL_SCHEMA = "aipm.report-bundle-completion/v1"
TRANSACTION_SCHEMA = "aipm.report-bundle-transaction/v1"


def _load_data(path: Path) -> dict[str, Any]:
    text = path.read_text(encoding="utf-8")
    value = json.loads(text) if path.suffix == ".json" else yaml.safe_load(text)
    if not isinstance(value, dict):
        raise ValueError(f"invalid_mapping:{path.name}")
    return value


def _has_symlink_component(path: Path) -> bool:
    absolute = path if path.is_absolute() else Path.cwd() / path
    return any(candidate.is_symlink() for candidate in (absolute, *absolute.parents))


def _within(root: Path, relative: object, *, label: str) -> Path:
    if not isinstance(relative, str):
        raise ValueError(f"{label}_missing")
    pure = PurePosixPath(relative)
    if pure.is_absolute() or not pure.parts or ".." in pure.parts or "\\" in relative:
        raise ValueError(f"unsafe_{label}")
    target = root.joinpath(*pure.parts)
    resolved_root = root.resolve()
    try:
        resolved = target.resolve(strict=True)
    except FileNotFoundError as exc:
        raise ValueError(f"{label}_missing") from exc
    if (
        not resolved.is_relative_to(resolved_root)
        or _has_symlink_component(target)
        or not target.is_file()
    ):
        raise ValueError(f"unsafe_{label}")
    return target


def _registry_path(workspace_root: Path) -> Path:
    candidates = (
        workspace_root / "report-projection-registry.yaml",
        workspace_root / "packages" / "reporting" / "projections" / "registry.json",
    )
    found = [path for path in candidates if path.is_file() and not path.is_symlink()]
    if len(found) != 1:
        raise ValueError("report_projection_registry_missing_or_ambiguous")
    return found[0]


def _engine_path(workspace_root: Path) -> Path:
    candidates = (
        workspace_root / "scripts" / "reporting" / "runtime" / "reporting_engine.py",
        workspace_root / "packages" / "reporting" / "runtime" / "reporting_engine.py",
    )
    found = [path for path in candidates if path.is_file() and not path.is_symlink()]
    if len(found) != 1:
        raise ValueError("reporting_engine_missing_or_ambiguous")
    return found[0]


def _load_engine(workspace_root: Path):
    path = _engine_path(workspace_root)
    spec = importlib.util.spec_from_file_location("aipm_reporting_engine", path)
    if spec is None or spec.loader is None:
        raise ValueError("reporting_engine_unloadable")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def _unique_entry(registry: dict[str, Any], global_template_id: str) -> dict[str, Any]:
    entries = registry.get("entries")
    if not isinstance(entries, list):
        raise ValueError("report_projection_entries_invalid")
    matches = [entry for entry in entries if isinstance(entry, dict) and entry.get("global_template_id") == global_template_id]
    if len(matches) != 1:
        raise ValueError("report_projection_not_unique")
    entry = matches[0]
    if entry.get("report_output") is not True:
        if entry.get("exclusion_reason") == "structured_runtime_state":
            raise ValueError("structured_runtime_state_not_reportable")
        raise ValueError("report_output_not_enabled")
    return entry


def _validate_projection_identity(entry: dict[str, Any], projection: dict[str, Any]) -> None:
    for field in (
        "global_template_id",
        "owner_skill",
        "template_id",
        "source_manifest",
        "source_template",
        "source_status",
        "accepted_source_sha256",
    ):
        if projection.get(field) != entry.get(field):
            raise ValueError(f"projection_registry_mismatch:{field}")
    required = projection.get("required_block_ids")
    if not isinstance(required, list) or not required or any(not isinstance(item, str) or not item for item in required):
        raise ValueError("required_block_ids_missing")


def _directory_payloads(root: Path) -> dict[str, bytes]:
    payloads: dict[str, bytes] = {}
    if root.is_symlink() or not root.is_dir():
        raise ValueError("version_collision:html")
    for path in sorted(root.rglob("*")):
        if path.is_symlink():
            raise ValueError("version_collision:html")
        if path.is_file():
            payloads[path.relative_to(root).as_posix()] = path.read_bytes()
    return payloads


def _sha256(payload: bytes) -> str:
    import hashlib

    return hashlib.sha256(payload).hexdigest()


def _path_sha256(path: Path, kind: str) -> str:
    if kind == "html":
        inventory = {
            name: _sha256(payload)
            for name, payload in sorted(_directory_payloads(path).items())
        }
        return _sha256(
            (json.dumps(inventory, ensure_ascii=False, sort_keys=True, separators=(",", ":")) + "\n").encode()
        )
    if path.is_symlink() or not path.is_file():
        raise ValueError(f"bundle_path_invalid:{kind}")
    return _sha256(path.read_bytes())


def _atomic_json(path: Path, value: dict[str, Any]) -> None:
    payload = (json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(",", ":")) + "\n").encode()
    temporary = path.parent / f".{path.name}.{os.getpid()}.tmp"
    temporary.write_bytes(payload)
    os.replace(temporary, path)


def _transaction_path(output_root: Path, stem: str) -> Path:
    return output_root / ".transactions" / f"{stem}.transaction.json"


def _completion_path(output_root: Path, stem: str) -> Path:
    return output_root / "receipts" / f"{stem}.bundle-complete.json"


def _managed_entry(output_root: Path, path: Path, kind: str) -> dict[str, str]:
    return {
        "relative_path": path.relative_to(output_root).as_posix(),
        "kind": kind,
        "sha256": _path_sha256(path, kind),
    }


def _remove_empty_bundle_dirs(output_root: Path) -> None:
    for candidate in (output_root / ".transactions", output_root / "receipts"):
        if candidate.is_dir() and not candidate.is_symlink() and not any(candidate.iterdir()):
            candidate.rmdir()


def _recover_incomplete_bundle(output_root: Path, stem: str) -> None:
    marker = _transaction_path(output_root, stem)
    if not marker.exists():
        return
    if marker.is_symlink() or not marker.is_file():
        raise ValueError("report_transaction_marker_unsafe")
    transaction = _load_data(marker)
    if (
        transaction.get("schema_version") != TRANSACTION_SCHEMA
        or transaction.get("stem") != stem
        or set(transaction) != {"schema_version", "stem", "managed"}
        or not isinstance(transaction.get("managed"), list)
    ):
        raise ValueError("report_transaction_marker_invalid")
    completion = _completion_path(output_root, stem)
    if completion.is_file() and not completion.is_symlink():
        marker.unlink()
        _remove_empty_bundle_dirs(output_root)
        return
    for entry in transaction["managed"]:
        if not isinstance(entry, dict) or set(entry) != {"relative_path", "kind", "sha256"}:
            raise ValueError("report_transaction_marker_invalid")
        pure = PurePosixPath(entry["relative_path"])
        if pure.is_absolute() or ".." in pure.parts or not pure.parts:
            raise ValueError("report_transaction_marker_invalid")
        target = output_root.joinpath(*pure.parts)
        if not target.exists() and not target.is_symlink():
            continue
        if target.is_symlink() or _path_sha256(target, entry["kind"]) != entry["sha256"]:
            raise ValueError(f"incomplete_bundle_conflict:{entry['relative_path']}")
        _remove_created(target)
    marker.unlink()
    _remove_empty_bundle_dirs(output_root)


def is_report_bundle_ready(output_root: Path, stem: str) -> bool:
    output_root = Path(output_root)
    completion = _completion_path(output_root, stem)
    if _transaction_path(output_root, stem).exists() or completion.is_symlink() or not completion.is_file():
        return False
    try:
        receipt = _load_data(completion)
        if (
            receipt.get("schema_version") != BUNDLE_SENTINEL_SCHEMA
            or receipt.get("stem") != stem
            or set(receipt) != {"schema_version", "stem", "artifact_types", "managed"}
            or not isinstance(receipt.get("artifact_types"), list)
            or not isinstance(receipt.get("managed"), list)
        ):
            return False
        for entry in receipt["managed"]:
            if not isinstance(entry, dict) or set(entry) != {"relative_path", "kind", "sha256"}:
                return False
            pure = PurePosixPath(entry["relative_path"])
            if pure.is_absolute() or ".." in pure.parts or not pure.parts:
                return False
            target = output_root.joinpath(*pure.parts)
            if target.is_symlink() or _path_sha256(target, entry["kind"]) != entry["sha256"]:
                return False
    except (OSError, ValueError, KeyError, TypeError, json.JSONDecodeError, yaml.YAMLError):
        return False
    return True


def _write_completion_sentinel(output_root: Path, stem: str, payload: dict[str, Any]) -> None:
    _atomic_json(_completion_path(output_root, stem), payload)


def _directory_identity(path: Path) -> tuple[int, int]:
    descriptor = os.open(path, os.O_RDONLY | os.O_DIRECTORY | getattr(os, "O_NOFOLLOW", 0))
    try:
        status = os.fstat(descriptor)
        return status.st_dev, status.st_ino
    finally:
        os.close(descriptor)


def _assert_directory_identity(path: Path, expected: tuple[int, int], label: str) -> None:
    try:
        actual = _directory_identity(path)
    except OSError as exc:
        raise ValueError(f"{label}_identity_changed") from exc
    if actual != expected:
        raise ValueError(f"{label}_identity_changed")


def _artifact_paths(root: Path, stem: str) -> dict[str, Path]:
    return {
        "markdown": root / f"{stem}.md",
        "html": root / stem,
        "zip": root / f"{stem}.zip",
    }


def _receipt_paths(root: Path, stem: str) -> dict[str, Path]:
    return {
        artifact_type: root / "receipts" / f"{stem}.{artifact_type}.receipt.json"
        for artifact_type in ARTIFACT_TYPES
    }


def _same_artifact(kind: str, first: Path, second: Path) -> bool:
    if kind == "html":
        return _directory_payloads(first) == _directory_payloads(second)
    if first.is_symlink() or second.is_symlink() or not first.is_file() or not second.is_file():
        return False
    return first.read_bytes() == second.read_bytes()


def _receipt_payload(stage_receipt: Path, status: str) -> tuple[dict[str, Any], bytes]:
    receipt = _load_data(stage_receipt)
    receipt["status"] = status
    payload = (
        json.dumps(receipt, ensure_ascii=False, sort_keys=True, separators=(",", ":")) + "\n"
    ).encode()
    return receipt, payload


def _preflight_final(
    *, stage_root: Path, output_root: Path, stem: str, engine: Any, artifact_types: tuple[str, ...]
) -> tuple[dict[str, str], dict[str, dict[str, Any]], dict[str, bytes]]:
    stage_artifacts = _artifact_paths(stage_root, stem)
    final_artifacts = _artifact_paths(output_root, stem)
    stage_receipts = _receipt_paths(stage_root, stem)
    final_receipts = _receipt_paths(output_root, stem)
    statuses: dict[str, str] = {}
    receipts: dict[str, dict[str, Any]] = {}
    receipt_payloads: dict[str, bytes] = {}

    for kind in artifact_types:
        staged = stage_artifacts[kind]
        final = final_artifacts[kind]
        if final.exists() or final.is_symlink():
            if not _same_artifact(kind, staged, final):
                raise engine.VersionCollision(f"version_collision:{kind}")
            statuses[kind] = "no_op"
        else:
            statuses[kind] = "created"

        receipt, payload = _receipt_payload(stage_receipts[kind], statuses[kind])
        receipts[kind] = receipt
        receipt_payloads[kind] = payload
        final_receipt = final_receipts[kind]
        if final_receipt.exists() or final_receipt.is_symlink():
            if final_receipt.is_symlink() or not final_receipt.is_file():
                raise ValueError(f"receipt_collision:{kind}")
            try:
                existing = _load_data(final_receipt)
            except (OSError, ValueError, json.JSONDecodeError, yaml.YAMLError) as exc:
                raise ValueError(f"receipt_collision:{kind}") from exc
            existing_without_status = {key: value for key, value in existing.items() if key != "status"}
            expected_without_status = {key: value for key, value in receipt.items() if key != "status"}
            if statuses[kind] != "no_op" or existing_without_status != expected_without_status:
                raise ValueError(f"receipt_collision:{kind}")
    return statuses, receipts, receipt_payloads


def _remove_created(path: Path) -> None:
    if path.is_dir() and not path.is_symlink():
        shutil.rmtree(path)
    elif path.exists() or path.is_symlink():
        path.unlink()


def _replace_receipt(source: Path, target: Path) -> None:
    os.replace(source, target)


def _commit_stage(
    *,
    stage_root: Path,
    output_root: Path,
    stem: str,
    statuses: dict[str, str],
    receipt_payloads: dict[str, bytes],
    artifact_types: tuple[str, ...],
    expected_parent_identity: tuple[int, int],
) -> None:
    output_created = False
    receipts_created = False
    moved: list[Path] = []
    receipt_backups: dict[Path, bytes | None] = {}
    temporary_receipts: list[Path] = []
    stage_artifacts = _artifact_paths(stage_root, stem)
    final_artifacts = _artifact_paths(output_root, stem)
    final_receipts = _receipt_paths(output_root, stem)
    marker: Path | None = None
    try:
        _assert_directory_identity(output_root.parent, expected_parent_identity, "output_parent")
        if not output_root.exists():
            output_root.mkdir()
            output_created = True
        receipt_root = output_root / "receipts"
        if not receipt_root.exists():
            receipt_root.mkdir()
            receipts_created = True
        transaction_root = output_root / ".transactions"
        if transaction_root.is_symlink():
            raise RuntimeError("commit_transaction_root_unsafe")
        transaction_root.mkdir(exist_ok=True)

        managed: list[dict[str, str]] = []
        for kind in artifact_types:
            if statuses[kind] != "created":
                continue
            staged = stage_artifacts[kind]
            final = final_artifacts[kind]
            managed.append(
                {
                    "relative_path": final.relative_to(output_root).as_posix(),
                    "kind": kind,
                    "sha256": _path_sha256(staged, kind),
                }
            )
        for kind in artifact_types:
            target = final_receipts[kind]
            if not target.exists() and not target.is_symlink():
                managed.append(
                    {
                        "relative_path": target.relative_to(output_root).as_posix(),
                        "kind": f"{kind}_receipt",
                        "sha256": _sha256(receipt_payloads[kind]),
                    }
                )
        marker = _transaction_path(output_root, stem)
        _atomic_json(
            marker,
            {"schema_version": TRANSACTION_SCHEMA, "stem": stem, "managed": managed},
        )

        for kind in (item for item in ("html", "zip", "markdown") if item in artifact_types):
            _assert_directory_identity(output_root.parent, expected_parent_identity, "output_parent")
            if statuses[kind] != "created":
                continue
            final = final_artifacts[kind]
            if final.exists() or final.is_symlink():
                raise RuntimeError(f"commit_race:{kind}")
            moved.append(final)
            if kind == "html":
                shutil.copytree(stage_artifacts[kind], final)
            else:
                shutil.copy2(stage_artifacts[kind], final)

        for kind in artifact_types:
            _assert_directory_identity(output_root.parent, expected_parent_identity, "output_parent")
            target = final_receipts[kind]
            if target.parent.is_symlink() or not target.parent.is_dir():
                raise RuntimeError("commit_receipt_root_unsafe")
            receipt_backups[target] = target.read_bytes() if target.is_file() and not target.is_symlink() else None
            temporary = target.parent / f".{target.name}.{os.getpid()}.tmp"
            temporary_receipts.append(temporary)
            temporary.write_bytes(receipt_payloads[kind])
            _replace_receipt(temporary, target)

        for kind in artifact_types:
            if not _same_artifact(kind, stage_artifacts[kind], final_artifacts[kind]):
                raise IOError(f"final_readback_mismatch:{kind}")
            if final_receipts[kind].read_bytes() != receipt_payloads[kind]:
                raise IOError(f"final_receipt_readback_mismatch:{kind}")
        completed_managed = [
            _managed_entry(output_root, final_artifacts[kind], kind)
            for kind in artifact_types
        ]
        completed_managed.extend(
            _managed_entry(output_root, final_receipts[kind], f"{kind}_receipt")
            for kind in artifact_types
        )
        _write_completion_sentinel(
            output_root,
            stem,
            {
                "schema_version": BUNDLE_SENTINEL_SCHEMA,
                "stem": stem,
                "artifact_types": list(artifact_types),
                "managed": completed_managed,
            },
        )
        _assert_directory_identity(output_root.parent, expected_parent_identity, "output_parent")
        marker.unlink()
        _remove_empty_bundle_dirs(output_root)
    except Exception:
        for temporary in temporary_receipts:
            if temporary.exists() or temporary.is_symlink():
                temporary.unlink()
        for target, previous in receipt_backups.items():
            if previous is None:
                if target.exists() or target.is_symlink():
                    target.unlink()
            else:
                target.write_bytes(previous)
        for path in reversed(moved):
            _remove_created(path)
        if marker is not None and (marker.exists() or marker.is_symlink()):
            marker.unlink()
        receipt_root = output_root / "receipts"
        if receipts_created and receipt_root.is_dir() and not any(receipt_root.iterdir()):
            receipt_root.rmdir()
        if output_created and output_root.is_dir() and not any(output_root.iterdir()):
            output_root.rmdir()
        elif output_root.is_dir():
            _remove_empty_bundle_dirs(output_root)
        raise


def render_report(
    *,
    workspace_root: Path,
    global_template_id: str,
    markdown_path: Path,
    output_root: Path,
    stem: str,
    owner_review_receipt_path: Path | None = None,
    requested_artifacts: tuple[str, ...] | list[str] | None = None,
    html_consent: bool | None = None,
) -> dict[str, Any]:
    workspace_root = Path(workspace_root)
    if _has_symlink_component(workspace_root) or not workspace_root.is_dir():
        raise ValueError("invalid_workspace_root")
    workspace_root = workspace_root.resolve()
    registry = _load_data(_registry_path(workspace_root))
    entry = _unique_entry(registry, global_template_id)

    source_manifest = _within(workspace_root, entry.get("source_manifest"), label="source_manifest")
    _load_data(source_manifest)
    source_template = _within(workspace_root, entry.get("source_template"), label="source_template")
    projection_path = _within(workspace_root, entry.get("projection_path"), label="projection_path")
    projection = _load_data(projection_path)
    _validate_projection_identity(entry, projection)

    engine = _load_engine(workspace_root)
    canonical_source = source_template.read_text(encoding="utf-8")
    engine.project_report(canonical_source, projection)

    markdown_path = Path(markdown_path)
    if _has_symlink_component(markdown_path) or not markdown_path.is_file():
        raise ValueError("reviewed_markdown_missing_or_unsafe")
    markdown = markdown_path.read_text(encoding="utf-8")
    if not markdown.strip():
        raise ValueError("reviewed_markdown_empty")
    if owner_review_receipt_path is None:
        raise ValueError("owner_review_receipt_required")
    owner_review_receipt_path = Path(owner_review_receipt_path)
    if _has_symlink_component(owner_review_receipt_path) or not owner_review_receipt_path.is_file():
        raise ValueError("owner_review_receipt_missing_or_unsafe")
    owner_review = _load_data(owner_review_receipt_path)
    owner_review = engine.validate_owner_review_receipt(
        owner_review,
        global_template_id=global_template_id,
        owner_skill=entry["owner_skill"],
        template_id=entry["template_id"],
        markdown=markdown,
    )
    presentation_markdown = engine.build_published_presentation(markdown, owner_review)

    requested = tuple(requested_artifacts or ("markdown",))
    if (
        not requested
        or len(set(requested)) != len(requested)
        or any(item not in ARTIFACT_TYPES for item in requested)
        or "markdown" not in requested
        or ("zip" in requested and "html" not in requested)
    ):
        raise ValueError("invalid_requested_artifacts")
    html_requested = "html" in requested or "zip" in requested
    if html_requested and html_consent is not True:
        artifact_types = ("markdown",)
        result_status = "markdown_ready_html_consent_required"
    else:
        artifact_types = tuple(item for item in ARTIFACT_TYPES if item in requested)
        result_status = "ready_for_optional_delivery"

    output_root = Path(output_root)
    if _has_symlink_component(output_root):
        raise ValueError("output_root_missing_or_unsafe")
    absolute_output = output_root if output_root.is_absolute() else Path.cwd() / output_root
    if absolute_output.exists() and not absolute_output.is_dir():
        raise ValueError("output_root_missing_or_unsafe")
    if not absolute_output.parent.is_dir() or _has_symlink_component(absolute_output.parent):
        raise ValueError("output_root_missing_or_unsafe")
    parent_identity = _directory_identity(absolute_output.parent)
    if absolute_output.exists():
        _recover_incomplete_bundle(absolute_output, stem)
    output_identity = _directory_identity(absolute_output) if absolute_output.exists() else None

    layout = {
        "global_template_id": projection["global_template_id"],
        "projection_id": projection["projection_id"],
        "projection_version": projection["projection_version"],
    }
    stage_root = Path(tempfile.mkdtemp(prefix=".aipm-report-staging.", dir=absolute_output.parent))
    try:
        if "html" in artifact_types:
            engine.project_report(presentation_markdown, layout, output_root=stage_root, stem=stem)
        if "zip" in artifact_types:
            engine.package_report(stage_root, stem)
            engine.verify_report_package(stage_root / f"{stem}.zip", expected_stem=stem)
        engine.publish_bytes(
            stage_root,
            f"{stem}.md",
            presentation_markdown.encode(),
            artifact_type="markdown",
        )
        statuses, receipts, receipt_payloads = _preflight_final(
            stage_root=stage_root,
            output_root=absolute_output,
            stem=stem,
            engine=engine,
            artifact_types=artifact_types,
        )
        if all(status == "no_op" for status in statuses.values()) and is_report_bundle_ready(
            absolute_output, stem
        ):
            return {
                "schema_version": "aipm.report-presentation-result/v1",
                "status": result_status,
                "local_only": True,
                "global_template_id": global_template_id,
                "receipts": receipts,
                "owner_review_receipt_id": owner_review["receipt_id"],
                "html_consent": html_consent is True,
            }
        _assert_directory_identity(absolute_output.parent, parent_identity, "output_parent")
        if output_identity is not None:
            _assert_directory_identity(absolute_output, output_identity, "output_root")
        _commit_stage(
            stage_root=stage_root,
            output_root=absolute_output,
            stem=stem,
            statuses=statuses,
            receipt_payloads=receipt_payloads,
            artifact_types=artifact_types,
            expected_parent_identity=parent_identity,
        )
        _assert_directory_identity(absolute_output.parent, parent_identity, "output_parent")
        if output_identity is None:
            output_identity = _directory_identity(absolute_output)
        _assert_directory_identity(absolute_output, output_identity, "output_root")
        if not is_report_bundle_ready(absolute_output, stem):
            raise IOError("report_bundle_completion_missing")
        return {
            "schema_version": "aipm.report-presentation-result/v1",
            "status": result_status,
            "local_only": True,
            "global_template_id": global_template_id,
            "receipts": receipts,
            "owner_review_receipt_id": owner_review["receipt_id"],
            "html_consent": html_consent is True,
        }
    finally:
        shutil.rmtree(stage_root, ignore_errors=True)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--workspace-root", type=Path, required=True)
    parser.add_argument("--global-template-id", required=True)
    parser.add_argument("--markdown", type=Path, required=True)
    parser.add_argument("--output-root", type=Path, required=True)
    parser.add_argument("--stem", required=True)
    parser.add_argument("--owner-review-receipt", type=Path, required=True)
    parser.add_argument(
        "--artifact",
        action="append",
        choices=ARTIFACT_TYPES,
        dest="requested_artifacts",
        help="Repeat for requested formats; default is markdown only.",
    )
    parser.add_argument(
        "--html-consent-current-request",
        action="store_true",
        help="Machine-readable current-request opt-in for HTML/ZIP generation.",
    )
    args = parser.parse_args()
    result = render_report(
        workspace_root=args.workspace_root,
        global_template_id=args.global_template_id,
        markdown_path=args.markdown,
        output_root=args.output_root,
        stem=args.stem,
        owner_review_receipt_path=args.owner_review_receipt,
        requested_artifacts=args.requested_artifacts,
        html_consent=args.html_consent_current_request,
    )
    print(json.dumps(result, ensure_ascii=False, sort_keys=True))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
