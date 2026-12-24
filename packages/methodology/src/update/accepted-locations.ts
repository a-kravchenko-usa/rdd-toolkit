/**
 * The location sets that an update may write into a project, as pure literal data: one list of
 * location-set identities (see `updateLocationSetIdentity`), no file name, import, function or
 * computed value. Core refuses an update whose bundled methodology has an identity that is not
 * listed here. Adding an identity needs explicit Product Owner approval of its inventory (shown
 * by the development `locations` command); the development-time anchor pins this list.
 */
export const ACCEPTED_UPDATE_LOCATION_SETS = [
  "13582c6c70682572ad0f20834a86bc3dd8f5c6f2acf5446b3b44c6b7327f2257",
  "b01c5dbe14bb2130804a362f2001c2b9ae0ed27623a2a1837e8502bc2099f496",
  "f224ae73fd540c3ff6b0fb46cee3584f8d730674c1e44f404ec367fae45cef05",
  "cb3ab98af854fed7fd59e399561ea0e90d26f145fe3640bc2f3a6ad629669350",
] as const;
