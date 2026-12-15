import path from "node:path";
import { BinFolderName, MaxDecodeBytes, MaxWalkDirs, MaxWalkFiles } from "../src/lib/enums.ts";
import { AUDIO_EXTENSIONS } from "../src/lib/track.ts";

export const API_PORT = 8787;
export const API_HOST = "0.0.0.0";
export const VOLUMES_DIR = "/Volumes";
export const DEMO_ROOT = path.join(process.cwd(), "fixtures", "demo-library");
export const NETWORK_FS_TYPES = ["smbfs", "nfs", "afpfs", "webdav", "cifs", "afp"] as const;
export const BIN_NAME = BinFolderName;
export const BIN_MARKER = ".traxer-bin";
export const AUDIO_EXTS = AUDIO_EXTENSIONS;
export const MAX_WALK_DEPTH = 32;
export const MAX_WALK_FILES = MaxWalkFiles;
export const MAX_WALK_DIRS = MaxWalkDirs;
export const MAX_BODY_BYTES = 1_048_576;
export const BROWSE_LIMIT = 100;
export const MAX_DECODE_BYTES = MaxDecodeBytes;
