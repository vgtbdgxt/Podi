import requests
from bs4 import BeautifulSoup

# 你的 API key
API_KEY = "1efe8d226100b73c944752c398989495"

# 搜索关键词（美联储降息 -> Federal Reserve rate cut）
query = "Federal Reserve rate cut"

# 构建 API URL
url = f"https://gnews.io/api/v4/search?q={query}&lang=en&max=10&apikey={API_KEY}"

# 发起请求
response = requests.get(url)

if response.status_code == 200:
    data = response.json()
    articles = data.get("articles", [])
    for i, article in enumerate(articles, start=1):
        print(f"{i}. {article['title']}")
        print(f"   {article['description']}")
        print(f"   URL: {article['url']}\n")

    if articles:
        # 取第一篇新闻的 URL
        first_url = articles[0]['url']
        print("正在爬取第一篇文章正文...\n")

        try:
            page = requests.get(first_url, timeout=10, headers={"User-Agent": "Mozilla/5.0"})
            soup = BeautifulSoup(page.content, "html.parser")

            # 简单抓取正文（不同网站结构不同，这里尝试常见的标签）
            paragraphs = soup.find_all("p")
            article_text = "\n".join([p.get_text() for p in paragraphs])

            # 输出正文的前1000字符
            print(article_text[:1000], "...\n")

        except Exception as e:
            print("正文抓取失败:", e)

else:
    print("请求失败:", response.status_code, response.text)
