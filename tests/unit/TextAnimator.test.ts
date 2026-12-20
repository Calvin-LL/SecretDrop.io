import { afterEach, expect, it, vi } from "vitest";
import { TextAnimator } from "@/TextAnimator";

afterEach(() => {
  vi.useRealTimers();
});

it("starts at the final length if the result is ready before the first frame", () => {
  vi.useFakeTimers();
  const frames: string[] = [];
  const animator = new TextAnimator((text) => frames.push(text));
  const message = "你好 👋".repeat(20);
  animator.startAnimation(12);
  animator.endAnimation(message, "");

  expect(frames[0]).toHaveLength(message.length);
  vi.advanceTimersByTime(3000);
  expect(frames.every((text) => text.length === message.length)).toBe(true);
  expect(frames.at(-1)).toBe(message);
});

it("transitions from the displayed payload size when decryption takes longer", () => {
  vi.useFakeTimers();
  let displayed = "";
  const animator = new TextAnimator((text) => {
    displayed = text;
  });
  animator.startAnimation(12);
  vi.advanceTimersByTime(1000);
  expect(displayed).toHaveLength(12);

  const message = "hello ".repeat(20);
  animator.endAnimation(message, displayed);
  vi.advanceTimersByTime(1000);
  expect(displayed).toHaveLength(66);
  vi.advanceTimersByTime(1000);
  expect(displayed).toBe(message);
});
