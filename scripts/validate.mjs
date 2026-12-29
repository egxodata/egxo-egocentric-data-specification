import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const version = fs.readFileSync(path.join(root, "VERSION"), "utf8").trim();
const packageManifest = JSON.parse(
  fs.readFileSync(path.join(root, "package.json"), "utf8"),
);
const packageLock = JSON.parse(
  fs.readFileSync(path.join(root, "package-lock.json"), "utf8"),
);
const croissant = JSON.parse(
  fs.readFileSync(path.join(root, "metadata/croissant.json"), "utf8"),
);
const zenodo = JSON.parse(
  fs.readFileSync(path.join(root, ".zenodo.json"), "utf8"),
);
const citationRaw = fs.readFileSync(path.join(root, "CITATION.cff"), "utf8");
const readmeRaw = fs.readFileSync(path.join(root, "README.md"), "utf8");
const schema = JSON.parse(
  fs.readFileSync(path.join(root, "schema/egxo-egocentric-episode.schema.json"), "utf8"),
);
const example = JSON.parse(
  fs.readFileSync(path.join(root, "examples/example-episode.json"), "utf8"),
);
const companionPath = path.join(root, "examples/real-public-preview-companion.json");
const companionRaw = fs.readFileSync(companionPath, "utf8");
const companion = JSON.parse(companionRaw);
const lerobotCrosswalk = JSON.parse(
  fs.readFileSync(path.join(root, "interop/lerobot-v3-crosswalk.json"), "utf8"),
);
const rldsCrosswalk = JSON.parse(
  fs.readFileSync(path.join(root, "interop/rlds-crosswalk.json"), "utf8"),
);
const lerobotExample = JSON.parse(
  fs.readFileSync(
    path.join(root, "examples/interop/lerobot-v3-conversion-manifest.json"),
    "utf8",
  ),
);
const rldsExample = JSON.parse(
  fs.readFileSync(
    path.join(root, "examples/interop/rlds-observational-episode.json"),
    "utf8",
  ),
);
const jsonlLines = fs
  .readFileSync(path.join(root, "data/example-episode.jsonl"), "utf8")
  .trim()
  .split("\n")
  .filter(Boolean);

const ajv = new Ajv2020({ allErrors: true, strict: true });
addFormats(ajv);
const validate = ajv.compile(schema);

assert.equal(packageManifest.version, version, "package.json and VERSION must match.");
assert.equal(packageLock.version, version, "package-lock.json and VERSION must match.");
assert.equal(
  packageLock.packages[""].version,
  version,
  "The package-lock root package version must match VERSION.",
);
assert.equal(croissant.version, version, "Croissant and package versions must match.");
assert(
  croissant.distribution.every((file) =>
    file.contentUrl.includes(`/v${version}/`),
  ),
  "Every Croissant distribution must use the immutable current release tag.",
);
assert(
  croissant.citeAs.includes(`version ${version}`),
  "The Croissant citation must identify the current package version.",
);
assert.equal(
  zenodo.related_identifiers.some(
    (identifier) =>
      identifier.identifier ===
      "https://github.com/egxodata/egxo-egocentric-data-specification",
  ),
  true,
  "Zenodo metadata must reference the organization-owned repository.",
);
assert.equal(
  citationRaw.includes(`version: ${version}`),
  true,
  "CITATION.cff must identify the current package version.",
);
const citationDoi = citationRaw.match(/^doi: "([^"]+)"$/m)?.[1];
assert(citationDoi, "CITATION.cff must contain the version DOI.");
assert(
  croissant.citeAs.includes(citationDoi),
  "Croissant and CFF citation metadata must use the same version DOI.",
);
assert(
  readmeRaw.includes(`https://doi.org/${citationDoi}`),
  "README citation guidance must link the version DOI.",
);

assert.equal(validate(example), true, ajv.errorsText(validate.errors, { separator: "\n" }));
assert.equal(jsonlLines.length, 1, "The public example JSONL must contain exactly one record.");
assert.deepEqual(JSON.parse(jsonlLines[0]), example, "JSON and JSONL examples must match.");
assert.equal(example.schema_version, schema.properties.schema_version.const);
assert.equal(example.release.release_version, example.schema_version);
assert.equal(example.capture.viewpoint, "egocentric");

const startedAt = Date.parse(example.episode.started_at);
const endedAt = Date.parse(example.episode.ended_at);
assert.equal(
  (endedAt - startedAt) * 1_000_000,
  example.episode.duration_ns,
  "Episode wall-clock bounds and duration_ns must agree.",
);

for (const segment of example.annotations.segments) {
  assert(segment.start_ns < segment.end_ns, `${segment.segment_id} has inverted bounds.`);
  assert(segment.end_ns <= example.episode.duration_ns, `${segment.segment_id} exceeds episode duration.`);
}

for (const rgb of example.streams.rgb) {
  assert.equal(rgb.clock_id, example.synchronization.rgb_clock_id);
  assert(rgb.first_timestamp_ns < rgb.last_timestamp_ns);
}

for (const imu of example.streams.imu) {
  assert.equal(imu.clock_id, example.synchronization.imu_clock_id);
}

assert.equal(example.rights.release_eligibility, "eligible");
assert.equal(example.quality.acceptance_status, "accepted");
assert.equal(example.rights.model_training_permission, "not_applicable");
assert.match(example.rights.media_license, /No media is included/);

assert.equal(
  crypto.createHash("sha256").update(companionRaw).digest("hex"),
  "5b12afbd592576021bab6613f1fe70f0ef64c6aa7a98d9750592cc0a4ada0900",
  "The real companion must remain byte-identical to the published public evidence record.",
);
assert.equal(companion.asset.id, "dishwashing-object-cleaning");
assert.equal(companion.asset.viewpoint, "egocentric");
assert.equal(companion.asset.source_identity_fields, "removed");
assert.equal(companion.media.duration_seconds, 10);
assert.equal(companion.media.width, 960);
assert.equal(companion.media.height, 540);
assert.equal(companion.media.frame_rate_fps, 24);
assert.equal(companion.media.codec, "H.264");
assert.equal(companion.media.audio, "removed");
assert.equal(
  companion.media.video_sha256,
  "ce71a3740742875ea1fafce8e2629c9ab430a04294244a25191cde0788e99878",
);
assert.equal(companion.annotations.temporal_segments.length, 4);
assert.equal(companion.qa.find((check) => check.id === "technical-integrity")?.status, "passed");
assert.equal(companion.qa.find((check) => check.id === "publication-approval")?.status, "approved");
assert.equal(companion.rights.public_marketing, "approved");
assert.equal(companion.rights.model_training, "separate written license required");
assert.equal(companion.rights.redistribution, "separate written license required");
assert.equal(Object.hasOwn(companion, "streams"), false, "Do not invent unpublished sensor streams.");
assert(
  companion.known_limitations.some((limitation) => limitation.includes("no IMU")),
  "The companion must disclose that no IMU stream is published.",
);
assert.equal(
  validate(companion),
  false,
  "The rights-limited real companion must not masquerade as a schema-complete episode.",
);

assert.equal(lerobotCrosswalk.target.version, "3.0");
const taskMappings = lerobotCrosswalk.field_mappings.filter(
  (mapping) => mapping.source === "task.instruction",
);
assert.equal(taskMappings.length, 1);
const [taskMapping] = taskMappings;
assert.equal(taskMapping.target, "meta/tasks.parquet");
assert.equal(taskMapping.required, true);
assert.equal(taskMapping.transform, "deduplicate_and_assign_integer_task_index");
assert.equal(lerobotExample.dataset.task, example.task.instruction);
const interopGuide = fs.readFileSync(
  path.join(root, "docs/lerobot-rlds-interoperability.md"),
  "utf8",
);
for (const text of [interopGuide, lerobotExample.publication_gate.join("\n")]) {
  assert(text.includes(taskMapping.target), "LeRobot v3 requires the Parquet task table.");
  assert.doesNotMatch(text, /meta\/tasks\.jsonl/, "Remove the legacy LeRobot task path.");
}
assert(
  lerobotCrosswalk.non_mappings.some((mapping) => mapping.target === "action"),
  "The LeRobot crosswalk must disclose the missing robot action source.",
);
assert.equal(lerobotExample.artifact_type, "conversion_manifest");
assert.equal(lerobotExample.dataset.observation_only, true);
assert.equal(lerobotExample.action_feature, null);
assert.equal(lerobotExample.source_episode_id, example.episode.episode_id);
assert.equal(lerobotExample.video_features.length, example.streams.rgb.length);
assert.equal(lerobotExample.sensor_features.length, example.streams.imu.length);

assert.equal(rldsCrosswalk.target.name, "RLDS");
assert(
  rldsCrosswalk.omitted_optional_fields.some((mapping) => mapping.target === "action"),
  "The RLDS crosswalk must disclose the missing robot action source.",
);
assert.equal(rldsExample.artifact_type, "observational_episode_blueprint");
assert.equal(rldsExample.episode_metadata.episode_id, example.episode.episode_id);
assert.equal(rldsExample.step_schema.mandatory.is_first, "boolean");
assert.equal(rldsExample.step_schema.mandatory.is_last, "boolean");
assert.equal(rldsExample.step_schema.omitted_optional_fields.action, "absent_no_robot_action_source");
assert.equal(Object.hasOwn(rldsExample.step_schema, "action"), false);

console.log(
  "Validated release metadata, schema, synthetic JSON, JSONL mirror, clocks, episode bounds, QA, rights, real RGB-only evidence, and truthful LeRobot/RLDS mappings.",
);
