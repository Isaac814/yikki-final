"""End-to-end check: two browsers, fake cameras, real WebRTC through the app server."""

import asyncio
import re
import sys

from playwright.async_api import async_playwright

URL = "https://3000-ix9172uxchwbnu7i5ki9k-c0ea6980.us5.manus.computer"
OUT = "/tmp/ember-e2e"

ARGS = [
    "--use-fake-device-for-media-stream",
    "--use-fake-ui-for-media-stream",
    "--autoplay-policy=no-user-gesture-required",
    "--no-sandbox",
    "--disable-dev-shm-usage",
]


async def onboard(page, name, age, interests):
    await page.goto(URL, wait_until="networkidle")
    await page.get_by_role("button", name="Start Matching").first.click()
    await page.get_by_placeholder("e.g. Ava").fill(name)
    await page.get_by_placeholder("27").fill(str(age))
    await page.get_by_role("button", name="Continue").click()
    for interest in interests:
        await page.get_by_role("button", name=interest, exact=True).click()
    await page.get_by_role("button", name="Continue").click()
    await page.locator("button").filter(has_text="Video call").first.click()
    await page.get_by_role("button", name="Start meeting").click()
    await page.wait_for_selector("text=Who's on the other side?", timeout=8000)


async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True, executable_path="/usr/bin/chromium", args=ARGS)
        ctx_a = await browser.new_context(permissions=["camera", "microphone"], viewport={"width": 1280, "height": 800})
        ctx_b = await browser.new_context(permissions=["camera", "microphone"], viewport={"width": 1280, "height": 800})
        a = await ctx_a.new_page()
        b = await ctx_b.new_page()
        errors = []
        for page, tag in ((a, "A"), (b, "B")):
            page.on("pageerror", lambda e, t=tag: errors.append(f"{t}: {e}"))
            page.on("console", lambda m, t=tag: errors.append(f"{t} console: {m.text}") if m.type == "error" else None)

        await onboard(a, "Ava", 27, ["Coffee", "Ramen"])
        await onboard(b, "Ben", 29, ["Ramen", "Hiking"])

        # Camera preview should be live in the lobby before matching.
        await a.wait_for_function(
            "() => [...document.querySelectorAll('video')].some(v => v.videoWidth > 0)",
            timeout=8000,
        )

        await a.wait_for_timeout(600)
        await a.screenshot(path=f"{OUT}/a-lobby.png")
        await a.get_by_role("button", name="Find someone now").click()
        await b.get_by_role("button", name="Find someone now").click()

        await a.wait_for_selector("text=Ben, 29", timeout=10000)
        await b.wait_for_selector("text=Ava, 27", timeout=10000)

        # Remote video must actually be flowing on both sides.
        for page, tag in ((a, "A"), (b, "B")):
            await page.wait_for_function(
                "() => [...document.querySelectorAll('video')].some(v => !v.muted && v.videoWidth > 0)",
                timeout=20000,
            )
            videos = await page.evaluate(
                "() => [...document.querySelectorAll('video')].map(v => ({w: v.videoWidth, h: v.videoHeight, muted: v.muted, playing: !v.paused}))"
            )
            print(f"[{tag}] videos:", videos)

        # Chat over the live call.
        await a.get_by_placeholder(re.compile("Message Ben")).fill("Your camera works — this is wild")
        await a.get_by_label("Send message").click()
        await b.wait_for_selector("text=Your camera works", timeout=6000)
        await b.get_by_placeholder(re.compile("Message Ava")).fill("Loud and clear. Love the lighting")
        await b.get_by_label("Send message").click()
        await a.wait_for_selector("text=Loud and clear", timeout=6000)

        # Mutual like.
        await a.get_by_role("button", name="Keep this person").click()
        await b.wait_for_selector("text=wants to keep you", timeout=6000)
        await b.get_by_role("button", name="Keep this person").click()
        await a.wait_for_selector("text=It's a match", timeout=6000)
        await b.wait_for_selector("text=It's a match", timeout=6000)

        await a.screenshot(path=f"{OUT}/a-match.png")
        await b.screenshot(path=f"{OUT}/b-match.png")

        await a.get_by_role("button", name="Keep chatting").click()
        await a.screenshot(path=f"{OUT}/a-call.png")
        await b.screenshot(path=f"{OUT}/b-call.png")

        # Skip -> the other side should see the peer-left card.
        await a.get_by_role("button", name="Skip to next person").click()
        await b.wait_for_selector("text=moved on", timeout=8000)
        await b.screenshot(path=f"{OUT}/b-peer-left.png")

        print("ERRORS:", errors[:10])
        print("E2E_OK")
        await browser.close()


if __name__ == "__main__":
    try:
        asyncio.run(main())
    except Exception as exc:  # noqa: BLE001
        print("E2E_FAIL:", exc)
        sys.exit(1)
