# test_search.py
import os
import requests
from urllib.parse import quote
from time import sleep
from dotenv import load_dotenv
import os

load_dotenv()  # <-- this reads your .env file

GOOGLE_API_KEY = os.getenv("GOOGLE_API_KEY")
GOOGLE_CSE_ID = os.getenv("GOOGLE_CSE_ID")

# ------------------- Helpers -------------------
def url_exists(url, timeout=6):
    try:
        r = requests.head(url, allow_redirects=True, timeout=timeout)
        if r.status_code in [404, 410, 451]:
            return False
        return True
    except:
        return False

def get_archived_url(url):
    return f"https://web.archive.org/web/*/{quote(url)}"

# ------------------- Google Custom Search -------------------
def google_web_search(query, count=5):
    if not GOOGLE_API_KEY or not GOOGLE_CSE_ID:
        print("Set GOOGLE_API_KEY and GOOGLE_CSE_ID environment variables")
        return []

    url = f"https://www.googleapis.com/customsearch/v1?key={GOOGLE_API_KEY}&cx={GOOGLE_CSE_ID}&q={quote(query)}&num={count}"
    res = requests.get(url)
    if res.status_code != 200:
        print("Google CSE API Error:", res.status_code, res.text)
        return []

    data = res.json()
    items = data.get("items", [])
    results = []

    seen = set()
    for item in items:
        link = item.get("link")
        title = item.get("title")
        if not link or link in seen:
            continue
        seen.add(link)
        exists = url_exists(link)
        if not exists:
            link = get_archived_url(link)
            title += " (archived)"
        results.append({"title": title, "url": link, "source": link.split("/")[2]})
        # Optional: sleep to avoid rate limits
        sleep(0.1)
    return results

# ------------------- Test -------------------
def test():
    topic = "Python tutorial"
    print(f"Fetching resources for: {topic}\n")
    resources = google_web_search(topic, count=5)
    for i, r in enumerate(resources, 1):
        print(f"{i}. {r['title']}")
        print(f"   URL: {r['url']}")
        print(f"   Source: {r['source']}")
        print("---------------------------")

if __name__ == "__main__":
    test()
