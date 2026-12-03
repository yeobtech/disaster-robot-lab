"""Exercise a locally running 40-seat classroom. Run directly, outside lesson hours."""

import argparse
import asyncio
import json
import statistics
import time
from contextlib import AsyncExitStack
from urllib.request import urlopen

from websockets.asyncio.client import connect


async def run(port, duration):
    url = f"ws://127.0.0.1:{port}/ws"

    def health():
        with urlopen(f"http://127.0.0.1:{port}/health", timeout=5) as response:
            return json.load(response)

    async def wait_count(expected):
        async with asyncio.timeout(12):
            while (await asyncio.to_thread(health))["active_sessions"] != expected:
                await asyncio.sleep(0.15)

    async def receive(ws):
        frame = json.loads(await asyncio.wait_for(ws.recv(), 35))
        if "error" in frame:
            raise RuntimeError(frame["error"])
        return frame

    async def until(ws, predicate):
        async with asyncio.timeout(45):
            while True:
                frame = await receive(ws)
                if predicate(frame):
                    return frame

    async def exercise(ws, seat):
        seed = 300 + seat
        await ws.send(json.dumps({"command": "reset", "seed": seed}))
        await until(ws, lambda f: f["seed"] == seed)
        await ws.send(json.dumps({"command": "gripper"}))
        first = await until(ws, lambda f: f["target"][5] == 90)
        await ready.wait()
        start = time.monotonic()
        previous = start
        gaps = []
        motion = 0
        while time.monotonic() - start < duration:
            direction = 1 if int((time.monotonic() - start) * 2) % 2 else -1
            await ws.send(json.dumps({"axes": [0, 0, direction, 0, 0, 0]}))
            frame = await receive(ws)
            assert frame["seed"] == seed and frame["target"][5] == 90
            assert set(frame["cameras"]) == {"front", "wrist"}
            motion = max(motion, abs(frame["tip"][2] - first["tip"][2]))
            now = time.monotonic()
            gaps.append(now - previous)
            previous = now
        assert motion >= 0.003, f"Seat {seat} did not move its tool"
        return len(gaps) / (previous - start), gaps[1:]

    initial = await asyncio.to_thread(health)
    if (initial["active_sessions"], initial["max_sessions"]) != (0, 40):
        raise RuntimeError("Use an empty local server configured for 40 seats.")
    ready = asyncio.Barrier(40)
    async with AsyncExitStack() as stack:
        async def join():
            ws = await stack.enter_async_context(connect(url, max_queue=2, open_timeout=45))
            await receive(ws)
            return ws

        started = time.monotonic()
        seats = await asyncio.gather(*(join() for _ in range(40)))
        print(f"40 worlds ready in {time.monotonic()-started:.1f}s", flush=True)
        await wait_count(40)
        async with connect(url) as extra:
            assert "error" in json.loads(await extra.recv())
            await extra.wait_closed()
            assert extra.close_code == 1013
        results = await asyncio.gather(*(exercise(ws, i) for i, ws in enumerate(seats)))
        rates = [r for r, _ in results]
        gaps = [ms * 1000 for _, samples in results for ms in samples]
        print(f"{duration}s simultaneous movement: median {statistics.median(rates):.1f} Hz, "
              f"slowest {min(rates):.1f} Hz, p95 frame interval "
              f"{statistics.quantiles(gaps, n=100)[94]:.0f} ms", flush=True)
        await seats[0].close()
        await wait_count(39)
        async with connect(url) as rejoined:
            assert (await receive(rejoined))["seed"] == 7
            await wait_count(40)
        await asyncio.gather(*(ws.close() for ws in seats))
    await wait_count(0)
    print("PASS: isolated seeds, camera poses, motion, overflow, seat reuse and cleanup.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--port", type=int, default=7860)
    parser.add_argument("--seconds", type=int, default=20)
    args = parser.parse_args()
    asyncio.run(run(args.port, args.seconds))
