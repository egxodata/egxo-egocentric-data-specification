import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const sourcePath = path.join(root, "examples/example-episode.json");
const outputDirectory = path.join(root, "examples/interop");
const source = JSON.parse(fs.readFileSync(sourcePath, "utf8"));

assert.equal(source.capture.viewpoint, "egocentric");
assert(source.streams.rgb.length > 0, "At least one RGB stream is required.");
assert(source.task.instruction, "A task instruction is required.");
assert(source.episode.duration_ns > 0, "A positive episode duration is required.");
assert(
  source.streams.rgb.every((stream) => stream.timestamp_file?.path),
  "Authoritative RGB timestamp files are required.",
);

const lerobot = {
  format: "LeRobotDataset",
  format_version: "3.0",
  artifact_type: "conversion_manifest",
  source_schema_version: source.schema_version,
  source_episode_id: source.episode.episode_id,
  dataset: {
    repo_id: "egxodata/replace-with-versioned-dataset",
    fps: source.streams.rgb[0].nominal_fps,
    task: source.task.instruction,
    episode_length_frames: source.streams.rgb[0].frame_count,
    observation_only: true,
  },
  video_features: source.streams.rgb.map((stream) => ({
    key: `observation.images.${stream.stream_id.replaceAll("-", "_")}`,
    source_path: stream.file.path,
    timestamp_source: stream.timestamp_file.path,
    shape: [stream.height_px, stream.width_px, 3],
    codec: stream.codec,
  })),
  sensor_features: source.streams.imu.map((stream) => ({
    key: `observation.imu.${stream.stream_id.replaceAll("-", "_")}`,
    source_path: stream.file.path,
    timestamp_field: stream.timestamp_field,
    sample_rate_hz: stream.nominal_sample_rate_hz,
    fields: [...stream.accelerometer_fields, ...stream.gyroscope_fields],
    alignment_policy: source.synchronization.interpolation_policy,
    maximum_alignment_error_ms: source.synchronization.maximum_alignment_error_ms,
  })),
  action_feature: null,
  action_status: "absent_no_robot_action_source",
  sidecars: {
    annotations: source.annotations,
    quality: source.quality,
    rights: source.rights,
    provenance: source.provenance,
  },
  publication_gate: [
    "Build native Parquet and sharded MP4 files.",
    "Write meta/info.json, meta/tasks.parquet, meta/episodes/ and meta/stats.json.",
    "Call finalize() before loading.",
    "Load with a pinned LeRobot v3 library and verify each frame's task against its source instruction before push_to_hub().",
  ],
};

const rlds = {
  format: "RLDS",
  artifact_type: "observational_episode_blueprint",
  source_schema_version: source.schema_version,
  episode_metadata: {
    episode_id: source.episode.episode_id,
    environment_config: source.task.environment,
    invalid: source.quality.acceptance_status !== "accepted",
    task_instruction: source.task.instruction,
    source_viewpoint: source.capture.viewpoint,
    rights_record_id: source.rights.rights_record_id,
  },
  step_schema: {
    mandatory: {
      is_first: "boolean",
      is_last: "boolean",
    },
    observation: {
      rgb: source.streams.rgb.map((stream) => ({
        stream_id: stream.stream_id,
        source_path: stream.file.path,
        timestamp_source: stream.timestamp_file.path,
      })),
      imu: source.streams.imu.map((stream) => ({
        stream_id: stream.stream_id,
        source_path: stream.file.path,
        timestamp_field: stream.timestamp_field,
      })),
      timestamp_ns: "int64",
    },
    omitted_optional_fields: {
      action: "absent_no_robot_action_source",
      reward: "absent_no_reward_definition",
      discount: "absent_no_return_definition",
      is_terminal: "derive_only_under_project_defined_terminal_semantics",
    },
  },
  expected_step_count: source.streams.rgb[0].frame_count,
  timeline: {
    reference_clock_id: source.synchronization.reference_clock_id,
    timestamp_unit: source.synchronization.timestamp_unit,
    first_step: { is_first: true, is_last: false },
    final_step: { is_first: false, is_last: true },
  },
  sidecars: {
    annotations: source.annotations,
    quality: source.quality,
    rights: source.rights,
    provenance: source.provenance,
  },
  publication_gate: [
    "Serialize as a real tf.data/TFDS dataset.",
    "Use an identical step structure across all episodes.",
    "Validate exactly one is_first and one is_last step.",
    "Load with the pinned downstream RLDS/TFDS stack.",
  ],
};

fs.mkdirSync(outputDirectory, { recursive: true });
fs.writeFileSync(
  path.join(outputDirectory, "lerobot-v3-conversion-manifest.json"),
  `${JSON.stringify(lerobot, null, 2)}\n`,
);
fs.writeFileSync(
  path.join(outputDirectory, "rlds-observational-episode.json"),
  `${JSON.stringify(rlds, null, 2)}\n`,
);

console.log(
  "Generated truthful LeRobot v3 and RLDS interoperability examples without fabricating robot actions, rewards, or states.",
);

