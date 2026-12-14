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
    await page.get_by_role("button", name="Start meeting").click()
    await page.wait_for_selector("text=Who's on the other side?", timeout=8000)


async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True, executable_path="/usr/bin/chromium", args=ARGS)
        ctx_a = await browser.new_context(
            permissions=["camera", "microphone"], viewport={"width": 390, "height": 844}, is_mobile=True, device_scale_factor=2
        )
        ctx_b = await browser.new_context(permissions=["camera", "microphone"], viewport={"width": 390, "height": 844})
        a = await ctx_a.new_page()
        b = await ctx_b.new_page()

        await a.goto(URL, wait_until="networkidle")
        await a.screenshot(path=f"{OUT}/m-landing.png")
        await a.get_by_role("button", name="Start Matching").first.click()
        await a.wait_for_timeout(400)
        await a.screenshot(path=f"{OUT}/m-onboarding.png")

        await onboard(a, "Ava", 27, ["Coffee", "Ramen"])
        await onboard(b, "Ben", 29, ["Ramen", "Hiking"])
        await a.wait_for_timeout(900)
        await a.screenshot(path=f"{OUT}/m-lobby.png")

        await a.get_by_role("button", name="Find someone now").click()
        await b.get_by_role("button", name="Find someone now").click()
        await a.wait_for_selector("text=Ben, 29", timeout=10000)
        await a.wait_for_function(
            "() => [...document.querySelectorAll('video')].some(v => !v.muted && v.videoWidth > 0)", timeout=20000
        )
        await a.wait_for_timeout(500)
        await a.screenshot(path=f"{OUT}/m-call.png")

        await a.get_by_label("Open chat").click()
        await a.wait_for_timeout(400)
        await a.get_by_placeholder(re.compile("Message Ben")).last.fill("This is the mobile chat sheet")
        await a.get_by_label("Send message").last.click()
        await b.wait_for_selector("text=This is the mobile chat sheet", state="attached", timeout=6000)
        badge = await b.locator("button[aria-label='Open chat'] span").first.inner_text()
        print("unread badge on B:", badge)
        await b.get_by_label("Open chat").click()
        await b.get_by_text("This is the mobile chat sheet").last.wait_for(state="visible", timeout=4000)
        await b.wait_for_timeout(400)
        await b.screenshot(path=f"{OUT}/m-chat-sheet-b.png")
        await a.wait_for_timeout(400)
        await a.screenshot(path=f"{OUT}/m-chat-sheet.png")

        print("MOBILE_OK")
        await browser.close()


if __name__ == "__main__":
    try:
        asyncio.run(main())
    except Exception as exc:  # noqa: BLE001
        print("MOBILE_FAIL:", exc)
        sys.exit(1)
