/**
 * The observed areas (Story v2/003, FR-001, D-1): the project-relative locations Studio examines, declared here and
 * nowhere else so that a later Story can add one without changing how any area is observed. In this Story the set is
 * exactly one area. Core takes the areas as input and names no layout entry (BR-3).
 */
export const OBSERVED_AREAS: readonly string[] = ["knowledge"];
