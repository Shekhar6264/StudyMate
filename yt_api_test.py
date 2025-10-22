import requests

# === 1️⃣ Replace this with your own API key ===
API_KEY = "AIzaSyDo97Du_2BQBnAAEzpvJ_sCRhnv3WgwLKY"

# === 2️⃣ Set up a simple search query ===
search_query = "machine learning tutorial"

# === 3️⃣ API endpoint ===
url = "https://www.googleapis.com/youtube/v3/search"

# === 4️⃣ Define request parameters ===
params = {
    "part": "snippet",
    "q": search_query,
    "maxResults": 5,
    "type": "video",
    "key": API_KEY
}

# === 5️⃣ Make request ===
response = requests.get(url, params=params)

# === 6️⃣ Check response ===
if response.status_code == 200:
    data = response.json()
    print("\n✅ API call successful! Showing top 5 results:\n")
    for idx, item in enumerate(data.get("items", []), start=1):
        title = item["snippet"]["title"]
        channel = item["snippet"]["channelTitle"]
        video_id = item["id"]["videoId"]
        video_url = f"https://www.youtube.com/watch?v={video_id}"
        print(f"{idx}. {title} — {channel}\n   {video_url}\n")
else:
    print(f"❌ Error {response.status_code}: {response.text}")
