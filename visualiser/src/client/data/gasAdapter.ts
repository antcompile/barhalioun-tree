import type { Model } from '../../shared/model';
import type { DataAdapter } from './adapter';

type ModelResponse = { unchanged: true; stamp: string } | { unchanged?: false; stamp: string; gz: string };

interface ScriptRunner {
  withSuccessHandler(fn: (value: any) => void): ScriptRunner;
  withFailureHandler(fn: (error: Error) => void): ScriptRunner;
  getModel(knownStamp: string | null): void;
  getStamp(): void;
}

declare const google: { script: { run: ScriptRunner } };

function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

async function gunzipWithStream(bytes: Uint8Array): Promise<string> {
  const stream = new Blob([bytes as BlobPart]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Response(stream).text();
}

async function gunzipWithFflate(bytes: Uint8Array): Promise<string> {
  const { gunzipSync, strFromU8 } = await import('fflate');
  return strFromU8(gunzipSync(bytes));
}

export async function inflateBase64Gzip(b64: string): Promise<string> {
  const bytes = base64ToBytes(b64);
  if (typeof DecompressionStream === 'function') {
    try {
      return await gunzipWithStream(bytes);
    } catch {
      return gunzipWithFflate(bytes);
    }
  }
  return gunzipWithFflate(bytes);
}

function callServer<T>(invoke: (runner: ScriptRunner) => void): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    invoke(google.script.run.withSuccessHandler(resolve).withFailureHandler(reject));
  });
}

export function gasAvailable(): boolean {
  return typeof google !== 'undefined' && !!google?.script?.run;
}

export function getServerStamp(): Promise<string> {
  return callServer<string>((r) => r.getStamp());
}

export function gasAdapter(): DataAdapter & { stamp(): string | undefined } {
  let lastStamp: string | undefined;
  return {
    stamp: () => lastStamp,
    poll: () => getServerStamp(),
    async load(knownStamp) {
      const response = await callServer<ModelResponse>((r) => r.getModel(knownStamp ?? null));
      lastStamp = response.stamp;
      if (response.unchanged) return 'unchanged';
      return JSON.parse(await inflateBase64Gzip(response.gz)) as Model;
    },
  };
}
