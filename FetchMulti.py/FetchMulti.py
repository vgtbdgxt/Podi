# pip install newspaper3k requests lxml html5lib
# 用法：python scrape_articles.py
from newspaper import Article, Config
import json
from datetime import datetime

URLS = [
    "https://apnews.com/article/israel-palestinians-hamas-war-news-10-21-2025-29925b9671834bba6e24adb5f2e35b51?utm_source=chatgpt.com"
    # 在这里再放 2-4 个网址
]

def build_config():
    config = Config()
    config.browser_user_agent = (
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) "
        "AppleWebKit/537.36 (KHTML, like Gecko) "
        "Chrome/127.0.0.0 Safari/537.36"
    )
    config.request_timeout = 15
    config.memoize_articles = False
    # 某些站点会禁用图片下载；不需要图片时可减少失败点
    config.fetch_images = False
    return config

def fetch_one(url: str, config: Config):
    art = Article(url, language="en", config=config)
    art.download()
    art.parse()
    return {
        "url": url,
        "title": art.title or "",
        "authors": art.authors or [],
        "publish_date": art.publish_date.isoformat() if art.publish_date else None,
        # 只要正文；后面调用 LLM 时我们会强调“只允许用正文”
        "text": (art.text or "").strip()
    }

def main():
    cfg = build_config()
    items = []
    for u in URLS:
        try:
            data = fetch_one(u, cfg)
            # 简单过滤：正文太短就丢弃，避免影响播客质量
            if len(data["text"].split()) >= 200:
                items.append(data)
            else:
                print(f"[skip] too short: {u}")
        except Exception as e:
            print(f"[error] {u} -> {e}")

    out = {
        "crawled_at": datetime.utcnow().isoformat(),
        "articles": items
    }
    with open("articles.json", "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, indent=2)
    print(f"Saved {len(items)} article(s) to articles.json")

if __name__ == "__main__":
    main()
