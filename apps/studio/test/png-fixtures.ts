import { crc32, deflateSync } from "node:zlib";

// Story v2.2/005: PNG files made for tests, chunk by chunk, so that each way of being wrong is exact.

export const chunk = (type: string, data: Buffer, crc?: number): Buffer => {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "latin1"), data]);
  const sum = Buffer.alloc(4);
  sum.writeUInt32BE(crc ?? crc32(body));
  return Buffer.concat([length, body, sum]);
};

export const SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

export const header = (width: number, height: number): Buffer => {
  const data = Buffer.alloc(13);
  data.writeUInt32BE(width, 0);
  data.writeUInt32BE(height, 4);
  data.set([8, 2, 0, 0, 0], 8);
  return chunk("IHDR", data);
};

/** A real, decodable picture of one colour; `extra` chunks go between the header and the data. */
export function png(width: number, height: number = width, options: { colour?: readonly [number, number, number]; extra?: readonly Buffer[]; pad?: number } = {}): Buffer {
  const row = Buffer.concat([Buffer.from([0]), Buffer.from(Array.from({ length: width }, () => options.colour ?? [200, 40, 40]).flat())]);
  const pixels = width <= 4096 && height <= 4096 ? deflateSync(Buffer.concat(Array.from({ length: height }, () => row))) : deflateSync(row);
  // a private chunk of zeros, to make a file of a size
  const padding = options.pad === undefined ? [] : [chunk("zzZz", Buffer.alloc(options.pad))];
  return Buffer.concat([SIGNATURE, header(width, height), ...(options.extra ?? []), ...padding, chunk("IDAT", pixels), chunk("IEND", Buffer.alloc(0))]);
}
