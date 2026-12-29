# LeRobot v3 and RLDS Interoperability

EGXO episodes can be mapped into LeRobot v3 or RLDS without pretending that human first-person video contains robot actions.

## The hard boundary

Human egocentric data is normally **observation data**. RGB, IMU, language, temporal segments, pose, and task outcomes may support pretraining or human-to-robot transfer, but they do not automatically produce:

- robot joint state;
- end-effector state;
- action vectors;
- gripper commands;
- rewards; or
- discount factors.

The crosswalks therefore separate direct mappings, controlled transforms, sidecar metadata, and non-mappings.

## LeRobot v3

LeRobot v3 stores tabular signals in Parquet, visual streams in sharded MP4 files, and dataset/episode/task metadata under `meta/`. The EGXO mapping uses:

- `task.instruction` for the dataset-wide task table in `meta/tasks.parquet`;
- validated frame timestamps for Parquet `timestamp` values;
- RGB streams for named `observation.images.*` video features;
- IMU as optional custom observation features;
- episode boundaries for episode metadata; and
- EGXO sidecars for rights, QA, provenance, and annotation lineage.

The generated example is a **conversion manifest**, not a native LeRobot dataset. A real conversion must build Parquet and video shards, write complete metadata, call `finalize()`, and reopen the dataset with the pinned loader before publication.

With [LeRobot 0.7.1](https://github.com/huggingface/lerobot/blob/v0.7.1/src/lerobot/datasets/dataset_writer.py#L202-L294), pass the episode's instruction as `task` in every frame sent to `add_frame()`. Call `save_episode()` at each boundary. The writer reuses one `task_index` for repeated instructions across episodes.

Keep the instruction text as the pandas index named `task` and the integer `task_index` column equal to the zero-based row position. The [reader](https://github.com/huggingface/lerobot/blob/v0.7.1/src/lerobot/datasets/utils.py#L174-L176) resolves each frame's `task_index` by position. Sorting the table by text can silently swap labels even when the episode summaries look correct. Test distinct and repeated instructions and compare each loaded frame's task with its source instruction.

When no robot action source exists, `action` remains absent. An observation-only package can still support visual pretraining and representation learning, but it should not be advertised as action-ready policy data.

## RLDS

RLDS represents a dataset as episodes containing step datasets. `is_first` and `is_last` are mandatory step fields; observation, action, reward, terminal, and discount fields are optional under the published format.

An EGXO observational conversion can map:

- sampled RGB and optional aligned IMU to `observation`;
- episode boundaries to `is_first` and `is_last`;
- stable episode identity and minimized environment context to episode metadata; and
- acceptance status to an `invalid` policy.

It must omit `action`, `reward`, and `discount` when those semantics do not exist. All episodes in one RLDS build should use the same step structure.

The original `google-research/rlds` repository was archived and made read-only on 2025-11-29. The format remains useful, but a production team should pin the exact TensorFlow Datasets and downstream loader versions it actually supports.

## Generate the examples

```bash
npm run export:interop
```

This reads `examples/example-episode.json`, validates the required mapping inputs, and writes:

- `examples/interop/lerobot-v3-conversion-manifest.json`
- `examples/interop/rlds-observational-episode.json`

The examples contain references to synthetic files only. They are mapping evidence, not media or training data.

## Project acceptance test

Before calling a release interoperable:

1. produce the actual target serialization;
2. load it with the pinned target library;
3. verify episode and task boundaries;
4. compare decoded frame timestamps with the EGXO source;
5. verify optional IMU alignment within the declared residual error;
6. confirm rights and provenance survive the conversion; and
7. inspect a deterministic sample after loading.

## Primary references

- [LeRobotDataset v3 documentation](https://huggingface.co/docs/lerobot/main/lerobot-dataset-v3)
- [RLDS repository and format documentation](https://github.com/google-research/rlds)

