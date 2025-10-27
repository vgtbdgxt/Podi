import feedparser
from datetime import datetime, timezone , timedelta
from zoneinfo import ZoneInfo   # Python 3.9+
import csv

# === 配置 ===
rss_url = "https://www.latimes.com/business/rss2.0.xml"
local_tz = ZoneInfo("America/Los_Angeles")  # 你可以换成别的时区

# === 工具函数 ===
def parsed_time_to_local_dt(struct_time_obj, tz=local_tz):
    """将 feed 的 struct_time（通常是 UTC）转到本地时区 datetime。"""
    if not struct_time_obj:
        return None
    dt_utc = datetime(
        struct_time_obj.tm_year,
        struct_time_obj.tm_mon,
        struct_time_obj.tm_mday,
        struct_time_obj.tm_hour,
        struct_time_obj.tm_min,
        struct_time_obj.tm_sec,
        tzinfo=timezone.utc
    )
    return dt_utc.astimezone(tz)

now_local = datetime.now(local_tz)
today_9am = now_local.replace(hour=9, minute=0, second=0, microsecond=0)
yesterday_9am = today_9am - timedelta(days=1)

print(f"筛选区间: {yesterday_9am} ~ {today_9am}")

# === 抓取并解析 RSS ===
feed = feedparser.parse(rss_url)

if getattr(feed, "bozo", 0):
    print("警告：解析 RSS 时出现问题：", getattr(feed, "bozo_exception", ""))

today_local_date = datetime.now(local_tz).date()
results = []

for entry in feed.entries:
    # 优先用 published，其次用 updated
    local_dt = None
    if hasattr(entry, "published_parsed"):
        local_dt = parsed_time_to_local_dt(entry.published_parsed, local_tz)
    elif hasattr(entry, "updated_parsed"):
        local_dt = parsed_time_to_local_dt(entry.updated_parsed, local_tz)

    if local_dt is None:
        continue

    if local_dt.date() != today_local_date:
        continue

    # 分类
    categories = []
    if hasattr(entry, "tags"):
        for t in entry.tags:
            term = getattr(t, "term", None)
            if term:
                categories.append(term)

    results.append({
        "title": getattr(entry, "title", "").strip(),
        "link": getattr(entry, "link", "").strip(),
        "published_local": local_dt.strftime("%Y-%m-%d %H:%M:%S %Z"),
        "categories": categories
    })

# === 打印结果 ===
if not results:
    print(f"今天（{today_local_date}，{local_tz.key}）没有新文章。")
else:
    print(f"今天（{today_local_date}，{local_tz.key}）的文章共 {len(results)} 篇：\n")
    for i, item in enumerate(results, 1):
        print(f"{i}. 标题: {item['title']}")
        print(f"   链接: {item['link']}")
        print(f"   发布时间(本地): {item['published_local']}")
        if item["categories"]:
            print(f"   分类: {', '.join(item['categories'])}")
        else:
            print("   分类: （无）")
        print()

    # 保存到 CSV
    with open("laTest.csv", "w", newline="", encoding="utf-8") as f:
        writer = csv.writer(f)
        writer.writerow(["title", "link", "published_local", "categories"])
        for item in results:
            writer.writerow([
                item["title"],
                item["link"],
                item["published_local"],
                " | ".join(item["categories"]) if item["categories"] else ""
            ])
    print("\n已保存到 laTest.csv")
