"""Verify the published station using WebDriver on a disposable runner."""
import json
import subprocess
import sys
import time
import urllib.request

PORT = 45471
BASE = "https://hokori999.github.io/"


def request(method, endpoint, body=None):
    message = urllib.request.Request(
        f"http://127.0.0.1:{PORT}{endpoint}",
        data=json.dumps(body).encode() if body is not None else None,
        headers={"Content-Type": "application/json"},
        method=method,
    )
    with urllib.request.urlopen(message, timeout=45) as reply:
        return json.load(reply)["value"]


browser = sys.argv[1]
caps = {"browserName": browser}
if browser == "firefox":
    caps["moz:firefoxOptions"] = {"args": ["-headless"]}
    command = ["geckodriver", "--port", str(PORT)]
else:
    command = ["safaridriver", "-p", str(PORT)]
driver = subprocess.Popen(command)
session = None
try:
    for _ in range(30):
        try:
            request("GET", "/status")
            break
        except OSError:
            time.sleep(0.25)
    result = request("POST", "/session", {"capabilities": {"alwaysMatch": caps}})
    session = "/session/" + result["sessionId"]

    def evaluate(expression):
        return request("POST", session + "/execute/sync", {"script": "return " + expression, "args": []})

    for page, title in [("index", "Tesla Station | Leyla"), ("about", "About Leyla | Tesla Station"),
                        ("projects", "Engineering Projects | Tesla Station")]:
        request("POST", session + "/url", {"url": BASE + page + ".html"})
        assert evaluate("document.title") == title
        for _ in range(60):
            if evaluate("!!document.querySelector('#viewport.ready')"):
                break
            time.sleep(0.2)
        assert evaluate("!!document.querySelector('#viewport.ready')")
        if page == "index":
            evaluate("document.querySelector('#explore').click()")
            assert evaluate("document.querySelector('#shift-title').textContent") == "Arrivals"
        elif page == "about":
            assert "The Mentalist" in evaluate("document.querySelector('dialog[open]').textContent")
        else:
            assert evaluate("document.querySelectorAll('.archive-record').length") == 3
    print("Passed with", browser, result["capabilities"]["browserVersion"])
finally:
    if session:
        request("DELETE", session)
    driver.terminate()
