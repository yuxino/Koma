import { once } from "node:events";
import { Duplex } from "node:stream";
import Fastify from "fastify";
import multipart from "@fastify/multipart";
import { describe, expect, it } from "vitest";
import { observeMultipartCompletion } from "./multipart-completion.js";

function sendRawMultipart(
  app: ReturnType<typeof Fastify>,
  boundary: string,
  chunks: Buffer[],
  onAfterFirst?: () => Promise<void>
): Promise<{ status: number; body: string }> {
  return new Promise((resolve, reject) => {
    const contentLength = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
    const headers = Buffer.from(
      `POST /upload HTTP/1.1\r\nHost: local\r\nConnection: close\r\n` +
      `Content-Type: multipart/form-data; boundary=${boundary}\r\n` +
      `Content-Length: ${contentLength}\r\n\r\n`
    );
    let response = "";
    const socket = new Duplex({
      read() {},
      write(chunk, _encoding, callback) {
        response += chunk.toString();
        callback();
      }
    });
    socket.once("finish", () => {
      const [head = "", body = ""] = response.split("\r\n\r\n");
      const status = Number(head.split(" ")[1] || 0);
      socket.destroy();
      resolve({ status, body });
    });
    socket.once("error", reject);
    app.server.emit("connection", socket);

    void (async () => {
      try {
        const first = Buffer.concat([headers, chunks[0]!]);
        for (let offset = 0; offset < first.length; offset += 65_536) {
          socket.push(first.subarray(offset, offset + 65_536));
        }
        if (onAfterFirst) await onAfterFirst();
        for (const chunk of chunks.slice(1)) socket.push(chunk);
      } catch (error) {
        reject(error);
      }
    })();
  });
}

describe("observeMultipartCompletion", () => {
  it("yields all trailing fields even when raw request closes while file consumption is paused", async () => {
    const app = Fastify();
    // Fix stream watermarks explicitly so Windows (16 KiB default) behaves identically to Linux/macOS.
    await app.register(multipart, { highWaterMark: 65_536, fileHwm: 65_536, limits: { files: 1, fileSize: 1024 * 1024 } });

    let releaseFile!: () => void;
    const fileGate = new Promise<void>((resolve) => { releaseFile = resolve; });
    let rawClosed!: () => void;
    const rawClosedPromise = new Promise<void>((resolve) => { rawClosed = resolve; });

    app.post("/upload", async (request, reply) => {
      const fields: Record<string, string> = {};
      request.raw.once("close", rawClosed);
      const completion = observeMultipartCompletion(request.raw);
      try {
        for await (const part of request.parts({ limits: { files: 1, fields: 8 } })) {
          if (part.type === "field") {
            fields[part.fieldname] = String(part.value);
          } else {
            // Deterministically hold file consumption until request.raw has reached EOF and closed.
            await fileGate;
            for await (const _chunk of part.file) {
              // drain
            }
          }
        }
        completion.assertComplete();
        return reply.code(200).send(fields);
      } finally {
        completion.dispose();
      }
    });
    await app.ready();

    try {
      const boundary = "deterministic-backpressure-boundary";
      const head = Buffer.concat([
        Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="a.mp4"\r\nContent-Type: video/mp4\r\n\r\n`),
        Buffer.alloc(70 * 1024, 65),
        Buffer.from(`\r\n--${boundary}\r\nContent-Disposition: form-data; name="instruction"\r\n\r\nExtract product names\r\n--${boundary}\r\n`)
      ]);
      const tail = Buffer.from(
        `Content-Disposition: form-data; name="outputSchema"\r\n\r\n{"products":[]}\r\n--${boundary}\r\n` +
        `Content-Disposition: form-data; name="artifactFormats"\r\n\r\njson\r\n--${boundary}--\r\n`
      );

      const responsePromise = sendRawMultipart(app, boundary, [head, tail], async () => {
        await new Promise((resolve) => setTimeout(resolve, 10));
      });
      await rawClosedPromise;
      releaseFile();
      const response = await responsePromise;
      expect(response.status).toBe(200);
      expect(JSON.parse(response.body)).toEqual({
        instruction: "Extract product names",
        outputSchema: '{"products":[]}',
        artifactFormats: "json"
      });
    } finally {
      await app.close();
    }
  });

  it("accepts a small complete file even when async setup delays consuming the file stream", async () => {
    const app = Fastify();
    await app.register(multipart, { limits: { files: 1, fileSize: 1024 * 1024 } });

    app.post("/upload", async (request, reply) => {
      const fields: Record<string, string> = {};
      const completion = observeMultipartCompletion(request.raw);
      try {
        for await (const part of request.parts({ limits: { files: 1, fields: 8 } })) {
          if (part.type === "field") {
            fields[part.fieldname] = String(part.value);
          } else {
            // Simulate async createJob() before draining a small buffered file.
            await new Promise((resolve) => setTimeout(resolve, 25));
            for await (const _chunk of part.file) {
              // drain
            }
          }
        }
        completion.assertComplete();
        return reply.code(200).send(fields);
      } catch (error) {
        return reply.code(400).send({ error: (error as Error).message });
      } finally {
        completion.dispose();
      }
    });
    await app.ready();

    try {
      const boundary = "small-delayed-file-boundary";
      const body = Buffer.concat([
        Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="small.mp4"\r\nContent-Type: video/mp4\r\n\r\n`),
        Buffer.alloc(4 * 1024, 65),
        Buffer.from(`\r\n--${boundary}\r\nContent-Disposition: form-data; name="instruction"\r\n\r\nExtract product names\r\n--${boundary}\r\n`),
        Buffer.from(`Content-Disposition: form-data; name="outputSchema"\r\n\r\n{"products":[]}\r\n--${boundary}--\r\n`)
      ]);
      const response = await sendRawMultipart(app, boundary, [body]);
      expect(response.status).toBe(200);
      expect(JSON.parse(response.body)).toEqual({
        instruction: "Extract product names",
        outputSchema: '{"products":[]}'
      });
    } finally {
      await app.close();
    }
  });

  it.each([
    { label: "without backpressure", fileSize: 4 * 1024, fileDelayMs: 0 },
    { label: "under file backpressure", fileSize: 70 * 1024, fileDelayMs: 25 }
  ])("fails promptly instead of hanging on a malformed trailing header $label", async ({ fileSize, fileDelayMs }) => {
    const app = Fastify();
    await app.register(multipart, { limits: { files: 1, fileSize: 1024 * 1024 } });

    app.post("/upload", async (request, reply) => {
      const completion = observeMultipartCompletion(request.raw);
      try {
        for await (const part of request.parts({ limits: { files: 1, fields: 8 } })) {
          if (part.type === "file") {
            if (fileDelayMs) await new Promise((resolve) => setTimeout(resolve, fileDelayMs));
            for await (const _chunk of part.file) {
              // drain
            }
          }
        }
        completion.assertComplete();
        return reply.code(200).send({ ok: true });
      } catch (error) {
        return reply.code(400).send({ error: (error as Error).message });
      } finally {
        completion.dispose();
      }
    });
    await app.ready();

    try {
      const boundary = "malformed-header-boundary";
      const head = Buffer.concat([
        Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="a.mp4"\r\nContent-Type: video/mp4\r\n\r\n`),
        Buffer.alloc(fileSize, 65),
        Buffer.from(`\r\n--${boundary}\r\nContent-Disposition: form-data; name="instruction"\r\n\r\nExtract product names\r\n--${boundary}\r\n`)
      ]);
      // Missing \r\n\r\n after header line before closing delimiter: busboy never emits finish/error.
      const brokenTail = Buffer.from(`Content-Disposition: form-data; name="outputSchema"\r\n--${boundary}--\r\n`);

      const response = await Promise.race([
        sendRawMultipart(app, boundary, [head, brokenTail]),
        once(AbortSignal.timeout(1_500), "abort").then(() => { throw new Error("Multipart request hung"); })
      ]);
      expect(response.status).toBe(400);
      expect(JSON.parse(response.body).error).toContain("视频上传不完整");
    } finally {
      await app.close();
    }
  });

  it("handles trailing CRLF split across chunks after the closing boundary under backpressure", async () => {
    const app = Fastify();
    await app.register(multipart, { limits: { files: 1, fileSize: 1024 * 1024 } });

    let externalCloseFired = false;
    app.post("/upload", async (request, reply) => {
      const fields: Record<string, string> = {};
      const completion = observeMultipartCompletion(request.raw);
      try {
        for await (const part of request.parts({ limits: { files: 1, fields: 8 } })) {
          // Register an unrelated close listener after request.parts() starts piping.
          if (!externalCloseFired) request.raw.once("close", () => { externalCloseFired = true; });
          if (part.type === "field") {
            fields[part.fieldname] = String(part.value);
          } else {
            await new Promise((resolve) => setTimeout(resolve, 10));
            for await (const _chunk of part.file) {
              // drain
            }
          }
        }
        completion.assertComplete();
        return reply.code(200).send(fields);
      } catch (error) {
        return reply.code(400).send({ error: (error as Error).message });
      } finally {
        completion.dispose();
      }
    });
    await app.ready();

    try {
      const boundary = "split-crlf-epilogue-boundary";
      const payload = Buffer.concat([
        Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="a.mp4"\r\nContent-Type: video/mp4\r\n\r\n`),
        Buffer.alloc(70 * 1024, 65),
        Buffer.from(`\r\n--${boundary}--\r\n`)
      ]);
      for (const tailBytes of [1, 2, 3, 4]) {
        externalCloseFired = false;
        const splitAt = payload.length - tailBytes;
        const response = await sendRawMultipart(
          app,
          boundary,
          [payload.subarray(0, splitAt), payload.subarray(splitAt)],
          async () => { await new Promise((resolve) => setImmediate(resolve)); }
        );
        expect(response.status).toBe(200);
        expect(JSON.parse(response.body)).toEqual({});
        expect(externalCloseFired).toBe(true);
      }
    } finally {
      await app.close();
    }
  });
});
