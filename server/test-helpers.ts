import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

export function wavBytes(seconds = 1): Buffer {
	const rate = 8000;
	const channels = 1;
	const bits = 16;
	const dataSize = rate * seconds * channels * (bits / 8);
	const buffer = Buffer.alloc(44 + dataSize);
	buffer.write("RIFF", 0, "ascii");
	buffer.writeUInt32LE(36 + dataSize, 4);
	buffer.write("WAVE", 8, "ascii");
	buffer.write("fmt ", 12, "ascii");
	buffer.writeUInt32LE(16, 16);
	buffer.writeUInt16LE(1, 20);
	buffer.writeUInt16LE(channels, 22);
	buffer.writeUInt32LE(rate, 24);
	buffer.writeUInt32LE(rate * channels * (bits / 8), 28);
	buffer.writeUInt16LE(channels * (bits / 8), 32);
	buffer.writeUInt16LE(bits, 34);
	buffer.write("data", 36, "ascii");
	buffer.writeUInt32LE(dataSize, 40);
	for (let i = 0; i < dataSize / 2; i += 1) {
		buffer.writeInt16LE(Math.round(Math.sin((i / rate) * 440 * 2 * Math.PI) * 8000), 44 + i * 2);
	}
	return buffer;
}

export async function makeTempLibrary(): Promise<string> {
	const root = await fs.mkdtemp(path.join(os.tmpdir(), "traxer-walk-"));
	await fs.mkdir(path.join(root, "Rock", "Live"), { recursive: true });
	await fs.mkdir(path.join(root, "Jazz"), { recursive: true });
	await fs.writeFile(path.join(root, "Rock", "Intro.wav"), wavBytes(2));
	await fs.writeFile(path.join(root, "Rock", "Live", "Solo.mp3"), Buffer.from("fake mp3 payload"));
	await fs.writeFile(path.join(root, "Jazz", "Take.wav"), wavBytes(1));
	await fs.writeFile(path.join(root, "notes.txt"), "kein audio");
	await fs.writeFile(path.join(root, "._Ghost.mp3"), "apple double metadata");
	return root;
}

export async function cleanTempLibrary(root: string): Promise<void> {
	await fs.rm(root, { recursive: true, force: true });
}
