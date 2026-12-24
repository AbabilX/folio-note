import { expect, test } from "bun:test";
import { watchStart } from "./watch-start";

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

function setup(state: { currentTime: number; readyState: number; paused?: boolean }, isHidden = () => false) {
  const player = Object.assign(new EventTarget(), { paused: false, ...state });
  let stuck = 0;
  const stop = watchStart(player as unknown as HTMLMediaElement, () => (stuck += 1), { patience: 10, isHidden });
  return { player, stop, count: () => stuck };
}

test("a file that never starts is reported", async () => {
  const { player, count } = setup({ currentTime: 0, readyState: 1 });
  player.dispatchEvent(new Event("play"));
  await wait(25);
  expect(count()).toBe(1);
});

test("a file that plays, waits with data ready, or was paused is fine", async () => {
  for (const state of [{ currentTime: 0.4, readyState: 1 }, { currentTime: 0, readyState: 4 }, { currentTime: 0, readyState: 1, paused: true }]) {
    const { player, count } = setup({ currentTime: 0, readyState: 1 });
    player.dispatchEvent(new Event("play"));
    Object.assign(player, state);
    await wait(25);
    expect(count()).toBe(0);
  }
});

test("a hidden window is given another chance when it shows again", async () => {
  let hidden = true;
  const { player, count } = setup({ currentTime: 0, readyState: 1 }, () => hidden);
  player.dispatchEvent(new Event("play"));
  await wait(15);
  expect(count()).toBe(0);
  hidden = false;
  await wait(20);
  expect(count()).toBe(1);
});

test("nothing is reported after the player is gone", async () => {
  const { player, stop, count } = setup({ currentTime: 0, readyState: 1 });
  player.dispatchEvent(new Event("play"));
  stop();
  await wait(25);
  expect(count()).toBe(0);
});
