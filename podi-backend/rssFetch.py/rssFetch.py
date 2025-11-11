import feedparser

# 以 TechCrunch 为例
rss_url = "https://techcrunch.com/feed/"

# 解析 RSS
feed = feedparser.parse(rss_url)

# 打印前 5 条文章
for entry in feed.entries[:5]:
    print("标题:", entry.title)
    print("链接:", entry.link)
    print("发布时间:", entry.published)
    print("摘要:", entry.summary[:100], "...\n")
