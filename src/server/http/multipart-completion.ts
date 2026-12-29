import type { IncomingMessage } from "node:http";
import { Transform, type Readable, type Writable } from "node:stream";
import { MIMEType } from "node:util";

// The multipart iterator can suppress an unexpected EOF after a fully consumed file,
// and @fastify/multipart 9.x attaches `request.on("close", cleanup)` which terminates
// the parts iterator early if the HTTP request reaches normal EOF and auto-destroys
// while busboy is still draining trailing fields behind a backpressured file stream.
// Additionally, @fastify/busboy 3.2.0 can throw `write after end` if RFC 2046 epilogue
// bytes (such as the trailing `\r\n` after `--boundary--`) arrive in a later chunk, and
// malformed trailing headers with a closing boundary can emit "prefinish" without ever
// emitting "finish" or "error".
//
// Keep every fix scoped to the single multipart pipe:
// 1. Intercept `request.on("close")` only until `request.pipe(busboy)` runs, so unrelated
//    listeners (such as `request.signal`) keep normal close semantics.
// 2. Strip RFC 2046 epilogue bytes after `\r\n--${boundary}--` without buffering payload.
// 3. Defer normal-EOF multipart close while busboy/file streams are active, and fail cleanly
//    if busboy remains unsettled after prefinish and all file streams have finished.
export function observeMultipartCompletion(request: IncomingMessage) {
  const boundary = new MIMEType(request.headers["content-type"] || "").params.get("boundary");
  if (!boundary) throw new Error("上传表单缺少分隔符。");
  const closing = Buffer.from(`\r\n--${boundary}--`);
  let tail = Buffer.alloc(0);
  let complete = false;
  let parserMalformed = false;
  let parserSettled = false;
  let parserPrefinished = false;
  let activeFiles = 0;
  let checkScheduled = false;
  let disposed = false;
  let hooksRestored = false;
  const deferredCloseCallbacks: Array<() => void> = [];
  const restoreTargets: Array<() => void> = [];

  const scanChunk = (chunk: Buffer): Buffer | null => {
    if (complete) return null;
    const prevTailLength = tail.length;
    const bytes = prevTailLength ? Buffer.concat([tail, chunk]) : chunk;
    const idx = bytes.indexOf(closing);
    if (idx !== -1) {
      complete = true;
      tail = Buffer.alloc(0);
      const endOffset = idx + closing.length - prevTailLength;
      return endOffset > 0 ? chunk.subarray(0, endOffset) : null;
    }
    tail = Buffer.from(bytes.subarray(-(closing.length - 1)));
    return chunk;
  };

  const flushUnsettledParser = () => {
    if (
      disposed ||
      parserSettled ||
      !parserPrefinished ||
      activeFiles > 0 ||
      deferredCloseCallbacks.length === 0 ||
      checkScheduled
    ) {
      return;
    }
    checkScheduled = true;
    // Wait one turn after prefinish and file drain so queued busboy field/finish events run first.
    setImmediate(() => {
      checkScheduled = false;
      if (disposed || parserSettled || activeFiles > 0) return;
      parserMalformed = true;
      const callbacks = deferredCloseCallbacks.splice(0);
      for (const callback of callbacks) callback();
    });
  };

  const originalOn = request.on;
  const originalAddListener = request.addListener;
  const originalPipe = request.pipe;
  const wrappedClose = new Map<(...args: unknown[]) => void, (...args: unknown[]) => void>();

  const restoreRequestHooks = () => {
    if (hooksRestored) return;
    hooksRestored = true;
    request.on = originalOn;
    request.addListener = originalAddListener;
    request.pipe = originalPipe;
  };

  const wrapListenerRegistration = <T extends typeof request.on>(fn: T): T => (function (
    this: IncomingMessage,
    event: string | symbol,
    listener: (...args: unknown[]) => void
  ) {
    if (event === "close") {
      let guarded = wrappedClose.get(listener);
      if (!guarded) {
        guarded = function (this: IncomingMessage, ...args: unknown[]) {
          if (request.complete && !request.aborted && !request.errored) {
            deferredCloseCallbacks.push(() => listener.apply(this, args));
            flushUnsettledParser();
            return;
          }
          return listener.apply(this, args);
        };
        wrappedClose.set(listener, guarded);
      }
      return fn.call(this, event, guarded);
    }
    return fn.call(this, event, listener);
  }) as T;

  const trackPipedParser = (dest: Writable, filter: Transform) => {
    const detachFilter = () => {
      request.unpipe(filter);
      filter.unpipe(dest);
    };
    const markSettled = () => {
      parserSettled = true;
      deferredCloseCallbacks.length = 0;
      detachFilter();
    };
    const markPrefinished = () => {
      parserPrefinished = true;
      flushUnsettledParser();
    };
    const onFile = (_fieldname: string, file: Readable) => {
      activeFiles += 1;
      let done = false;
      const finishFile = () => {
        if (done) return;
        done = true;
        activeFiles -= 1;
        file.off("end", finishFile);
        file.off("close", finishFile);
        flushUnsettledParser();
      };
      file.once("end", finishFile);
      file.once("close", finishFile);
      restoreTargets.push(() => {
        file.off("end", finishFile);
        file.off("close", finishFile);
      });
    };

    dest.once("finish", markSettled);
    dest.once("error", markSettled);
    dest.once("close", markSettled);
    dest.once("prefinish", markPrefinished);
    dest.on("file", onFile);
    restoreTargets.push(() => {
      detachFilter();
      filter.destroy();
      dest.off("finish", markSettled);
      dest.off("error", markSettled);
      dest.off("close", markSettled);
      dest.off("prefinish", markPrefinished);
      dest.off("file", onFile);
    });
  };

  request.on = wrapListenerRegistration(originalOn);
  request.addListener = wrapListenerRegistration(originalAddListener);
  request.pipe = function <T extends NodeJS.WritableStream>(this: IncomingMessage, destination: T, options?: { end?: boolean }) {
    // @fastify/multipart registers its close listener before piping; restore immediately
    // so later listeners (e.g. Fastify's request.signal) are never intercepted.
    restoreRequestHooks();
    if (typeof (destination as unknown as Writable)?.once === "function") {
      const dest = destination as unknown as Writable;
      const filter = new Transform({
        transform(chunk: Buffer, _encoding, callback) {
          const forward = scanChunk(chunk);
          if (forward && forward.length > 0) this.push(forward);
          callback();
        }
      });
      trackPipedParser(dest, filter);
      originalPipe.call(this, filter);
      filter.pipe(dest, options);
      return destination;
    }
    return originalPipe.call(this, destination, options);
  } as typeof request.pipe;

  return {
    assertComplete() {
      if (!complete || parserMalformed) throw new Error("视频上传不完整，请重新上传。");
    },
    dispose() {
      disposed = true;
      deferredCloseCallbacks.length = 0;
      restoreRequestHooks();
      for (const guarded of wrappedClose.values()) request.off("close", guarded);
      wrappedClose.clear();
      for (const restore of restoreTargets.splice(0)) restore();
    }
  };
}
