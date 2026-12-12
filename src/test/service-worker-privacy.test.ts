// @vitest-environment node
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { describe, expect, it, vi } from "vitest";

const worker = readFileSync(new URL("../../public/sw.js", import.meta.url), "utf8");
const origin = "https://craftvaro.example";
function setup() {
  const handlers: Record<string, (event: Record<string, unknown>) => void> = {};
  const cache = { match: vi.fn().mockResolvedValue("offline"), addAll: vi.fn().mockResolvedValue(undefined), put: vi.fn() };
  const caches = { open: vi.fn().mockResolvedValue(cache), keys: vi.fn().mockResolvedValue(["craftvaro-v3", "craftvaro-v4", "other-app"]), delete: vi.fn().mockResolvedValue(true) };
  const fetch = vi.fn().mockRejectedValue(new Error("offline"));
  const notify = vi.fn().mockResolvedValue(undefined);
  const openWindow = vi.fn().mockResolvedValue(undefined);
  const clients = { claim: vi.fn(), matchAll: vi.fn().mockResolvedValue([]), openWindow };
  runInNewContext(worker, { URL, Response, caches, fetch, self: {
    location: { origin }, addEventListener: (name: string, handler: typeof handlers[string]) => { handlers[name] = handler; },
    registration: { showNotification: notify }, clients, skipWaiting: vi.fn(),
  } });
  const dispatch = (name: string, data: Record<string, unknown> = {}) => {
    const waitUntil = vi.fn();
    const respondWith = vi.fn();
    handlers[name]({ ...data, waitUntil, respondWith });
    return { waitUntil, respondWith };
  };
  return { dispatch, cache, caches, fetch, notify, openWindow, clients };
}

describe("Craftvaro service worker privacy boundaries", () => {
  it("does not intercept arbitrary data or private assets", () => {
    const { dispatch, caches } = setup();
    for (const path of ["/api/customers", "/rest/v1/jobs", "/evidence/secret.jpg", "/assets/app.js", "/manifest.json?private=1"]) {
      expect(dispatch("fetch", { request: { method: "GET", mode: "cors", url: origin + path } }).respondWith).not.toHaveBeenCalled();
    }
    expect(caches.open).not.toHaveBeenCalled();
  });
  it("uses the static offline page without saving any navigation", async () => {
    const { dispatch, cache } = setup();
    const response = dispatch("fetch", { request: { method: "GET", mode: "navigate", url: origin + "/admin" } }).respondWith;
    expect(await response.mock.calls[0][0]).toBe("offline");
    expect(cache.match).toHaveBeenCalledWith("/offline.html");
    expect(cache.put).not.toHaveBeenCalled();
  });
  it("removes only old Craftvaro caches on activation", async () => {
    const { dispatch, caches } = setup();
    const { waitUntil } = dispatch("activate");
    await waitUntil.mock.calls[0][0];
    expect(caches.delete.mock.calls).toEqual([["craftvaro-v3"]]);
  });
  it("keeps private details out of push previews and rejects external URLs", async () => {
    const { dispatch, notify, openWindow } = setup();
    const push = dispatch("push", { data: { json: () => ({ title: "Private address", body: "Private job", link: "https://evil.example/", icon: "https://evil.example/a.png" }) } });
    await push.waitUntil.mock.calls[0][0];
    expect(notify).toHaveBeenCalledWith("Craftvaro", expect.objectContaining({ data: { url: origin + "/" }, icon: "/icons/icon-192.png" }));
    expect(JSON.stringify(notify.mock.calls)).not.toContain("Private");
    const click = dispatch("notificationclick", { notification: { close: vi.fn(), data: { url: "//evil.example/" } } });
    await click.waitUntil.mock.calls[0][0];
    expect(openWindow).toHaveBeenCalledWith(origin + "/");
  });
  it("keeps legitimate same-origin notification links", async () => {
    const { dispatch, openWindow } = setup();
    const click = dispatch("notificationclick", { notification: { close: vi.fn(), data: { url: "/jobs/123" } } });
    await click.waitUntil.mock.calls[0][0];
    expect(openWindow).toHaveBeenCalledWith(origin + "/jobs/123");
  });
});
