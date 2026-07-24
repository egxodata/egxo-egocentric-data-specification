# Changelog

All notable changes to the EGXO Egocentric Data Specification are recorded here.

The project follows [Semantic Versioning](https://semver.org/).

## 1.1.1 - 2026-07-24

Archive metadata correction.

### Fixed

- Croissant package version, citation text, publication date, and immutable
  distribution URLs now identify release `v1.1.1`
- Zenodo deposition metadata now references the `egxodata` GitHub organization
  after the repository transfer
- `CITATION.cff` and the README now include the version DOI and all-versions DOI

## 1.1.0 - 2026-07-24

Interoperability release.

### Added

- Machine-readable EGXO-to-LeRobot v3 crosswalk
- Machine-readable EGXO-to-RLDS crosswalk
- Executable generator for LeRobot conversion-manifest and observational RLDS examples
- Explicit non-mappings for robot actions, state, rewards, and discount values
- Interoperability documentation and target-loader acceptance gates

### Scope

The generated examples describe honest observation-only mappings. They are not
native LeRobot shards or a serialized TFDS build, and they do not fabricate
robot-native control signals from human video.

## 1.0.3 - 2026-07-23

Real public-preview evidence release.

### Added

- Byte-for-byte companion metadata record for the real EGXO dishwashing public preview
- Measured media properties, checksums, reviewed temporal phases, QA states, and explicit rights limits
- Documentation separating real RGB-only evidence from the schema-complete synthetic RGB and IMU example
- Validation locks for the companion source checksum, media facts, annotations, and licensing boundaries

### Scope

The linked public-preview media is not included in the repository. Model training and redistribution require a separate written license.

## 1.0.2 - 2026-07-23

Croissant interoperability release.

### Fixed

- Croissant 1.0 context, machine identifiers, version, and immutable distribution URLs now pass the official `mlcroissant` loader

## 1.0.1 - 2026-07-23

Distribution metadata release.

### Added

- Hugging Face dataset-card metadata and synthetic reference split
- Zenodo deposition metadata for archival publication

### Fixed

- Citation guidance no longer states that a DOI exists before the Zenodo record is published

## 1.0.0 - 2026-07-23

First public release.

### Added

- JSON Schema Draft 2020-12 episode contract
- Synthetic example episode in JSON and JSONL
- Metadata dictionary with field, unit, requirement, and null guidance
- RGB and IMU synchronization guide
- Automated, manual, rights, and buyer-ingest QA checklist
- Rights and provenance implementation guidance
- MLCommons Croissant metadata
- Citation metadata and public canonical guide

### Scope

This release contains no participant media or training corpus. It standardizes how an egocentric robotics-data episode can be described and reviewed.
