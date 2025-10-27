# pip install newspaper3k requests

from newspaper import Article, Config
import datetime
import lxml.html.clean

url = "https://techcrunch.com/2025/10/06/adobe-predicts-ai-assisted-online-shopping-to-grow-520-during-the-2025-u-s-holiday-season/"

# 一些网站对默认 UA 比较敏感，这里手动设置一个常见浏览器 UA
config = Config()
config.browser_user_agent = (
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) "
    "AppleWebKit/537.36 (KHTML, like Gecko) "
    "Chrome/127.0.0.0 Safari/537.36"
)
config.request_timeout = 15
config.memoize_articles = False  # 不做缓存，调试更直观

article = Article(url, language="en", config=config)

# 1) 下载网页
article.download()
# 2) 解析结构（标题/作者/时间/正文/图片等）
article.parse()

print("Title:", article.title)
print("Authors:", article.authors)
print("Publish date:", article.publish_date if article.publish_date else "N/A")
print("Top image:", article.top_image if article.top_image else "N/A")

# 正文很长的话你可以只看前几百字
print("\n=== TEXT (first 2000 chars) ===")
print(article.text)

# 如果你想要关键词/摘要（可选），需要 punkt 语料；第一次可能会报缺失
# 解决：pip 安装 nltk 后，在代码里：
#   import nltk; nltk.download('punkt')
# 然后再调用：
# article.nlp()
# print("Keywords:", article.keywords)
# print("Summary:", article.summary)
