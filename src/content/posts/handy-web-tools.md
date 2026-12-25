---
title: 這個網址是誰的？— 常見好用的網路工具整理
description: 整理查網域、DNS、IP、可疑連結、網站安全與效能的常用工具，說明 WHOIS、VirusTotal、SSL Labs 等服務能查到什麼，以及哪些資料不該貼上去。
date: 2026-12-25
category: web-basics
---

收到一個沒看過的網址，想知道是誰註冊的；網站打不開，想確認是自己的網路有問題，還是對方掛了。這類問題大多有現成的工具可以查，開瀏覽器就能用。

這篇依照「想知道什麼」來分類。大部分工具免費就能查到基本結果，有些進階功能需要註冊或付費。

## 先看速查表

<div class="table-wrapper" tabindex="0" role="group" aria-label="網路工具速查表（可水平捲動）">

| 我想知道                         | 可以用                                                                                                            |
| -------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| 網域是誰註冊的、什麼時候到期     | [ICANN Lookup](https://lookup.icann.org/)、[TWNIC Whois](https://whois.twnic.tw/)                                 |
| 網域指向哪個 IP                  | `nslookup`、[Google Dig](https://toolbox.googleapps.com/apps/dig/)                                                |
| IP 屬於哪家業者                  | [IPinfo](https://ipinfo.io/)                                                                                      |
| 網站是真的掛了，還是只有我連不上 | [Check-Host](https://check-host.net/)                                                                             |
| 連結或檔案可不可疑               | [VirusTotal](https://www.virustotal.com/)、[urlscan.io](https://urlscan.io/)                                      |
| 我的帳號有沒有外洩過             | [Have I Been Pwned](https://haveibeenpwned.com/)                                                                  |
| HTTPS 和安全標頭設定得好不好     | [SSL Labs](https://www.ssllabs.com/ssltest/)、[HTTP Observatory](https://developer.mozilla.org/en-US/observatory) |
| 網站為什麼慢                     | [PageSpeed Insights](https://pagespeed.web.dev/)                                                                  |
| 網頁以前長什麼樣子               | [Wayback Machine](https://web.archive.org/)                                                                       |

</div>

## 查網域、DNS 與 IP

### WHOIS：網域是誰註冊的

網域其實比較像用租的：向註冊商付費，取得一段期間的使用權，到期要續約。WHOIS 就是用來查這份登記資料的服務，常見的欄位有：

- **註冊商（Registrar）**：網域是透過哪家公司註冊的
- **註冊日、到期日**：什麼時候開始登記、什麼時候到期
- **名稱伺服器（Name Server）**：DNS 交給誰管理
- **註冊人（Registrant）**：登記的個人或組織

`.com`、`.org` 這類通用網域可以用 [ICANN Lookup](https://lookup.icann.org/) 查，`.tw` 則可以用 [TWNIC 的 Whois 查詢](https://whois.twnic.tw/)。

不過，查了不一定看得到名字。歐盟 GDPR 上路後，[公開的註冊資料大幅減少](https://www.icann.org/resources/pages/icann-eu-gdpr-2022-12-22-en)，註冊人欄位常常只剩「Redacted for Privacy」。我用 `pchome.com.tw` 試查，看得到公司名稱和註冊日期，聯絡人姓名、電話和地址則都被遮蔽。

真的需要聯絡網域持有人時，可以找註冊商提供的聯絡管道。遇到釣魚或濫用，查詢結果裡通常也有註冊商的檢舉信箱（Abuse Contact）。

就算看不到註冊人，**註冊日**還是很有參考價值。一個自稱經營十年的購物網站，網域卻是上週才註冊的，就該多留意。反過來說，註冊很久也不代表安全，舊網域可能轉手或被入侵。

### RDAP：WHOIS 的接班人

WHOIS 是很早期的協定，回傳的是沒有統一格式的純文字。[ICANN 從 2025 年 1 月 28 日起](https://icann.org/en/announcements/details/icann-update-launching-rdap-sunsetting-whois-27-01-2025-en)，改以 RDAP（Registration Data Access Protocol）作為通用頂級網域註冊資料的正式來源。大家口頭上還是習慣說「查 WHOIS」，但 ICANN Lookup 背後查的已經是 RDAP。

RDAP 回傳 JSON，寫程式處理很方便。[RDAP.org](https://about.rdap.org/) 會把查詢轉到負責的伺服器，在終端機就能試：

```bash
curl -L https://rdap.org/domain/github.com
```

如果用的是 Windows 內建的 PowerShell 5.1，請把 `curl` 改成 `curl.exe`，因為前者在那裡是另一個指令的別名。

### DNS 查詢：網域指到哪裡

想知道網域目前解析到哪個 IP，可以直接用 `nslookup`，也能指定紀錄類型：

```bash
nslookup github.com
nslookup -type=mx github.com
nslookup -type=txt github.com
```

不想開終端機，就用 [Google Admin Toolbox 的 Dig](https://toolbox.googleapps.com/apps/dig/)，點一下就能切換 A、MX、TXT 等類型。各種紀錄的用途，我在 [DNS 深度解析](/posts/dns-deep-dive/)裡有整理。

### IP 查詢：主機放在哪家業者

拿到 IP 後，貼進 [IPinfo](https://ipinfo.io/) 可以看到它所屬的網路業者和大致位置。例如 `140.82.112.3` 會顯示屬於 GitHub 的網路。

這裡有兩個容易誤會的地方：

- **IP 的業者不等於網站主人。** 網站如果用了 Cloudflare 這類 [CDN](/posts/cdn-edge-computing/)，查到的多半是 CDN 業者，看不到背後真正的主機。
- **地理位置是推估的。** 它可以用來判斷大概在哪個國家或城市，不能拿來定位某個人的住處。

所以「網址是誰的」其實是兩個問題：網域是誰註冊的，看 WHOIS；主機放在哪裡，看 DNS 和 IP。

## 網站打不開，是我的問題嗎？

[Check-Host](https://check-host.net/) 會從不同國家的節點連線到你指定的網站，並列出各地的結果。

- 各地都連不上：多半是網站或它的 DNS 出問題
- 只有你連不上：先檢查自己的網路、DNS 或 VPN
- 只有部分地區連不上：可能和路由、CDN 節點或地區限制有關

有些網站會擋掉檢測節點，因此結果只是線索，不能單靠它斷定網站掛了。

如果是整體網速慢，可以用 [Cloudflare Speed Test](https://speed.cloudflare.com/) 或 [Fast.com](https://fast.com/) 測。前者除了下載和上傳速度，也會列出延遲與抖動，視訊會議斷斷續續時可以參考。

## 收到可疑連結時

### VirusTotal：一次問很多家防毒引擎

[VirusTotal](https://www.virustotal.com/) 可以檢查網址和檔案，它會彙整多家防毒引擎與網址黑名單的判斷。

剛架好的釣魚網站可能還沒被任何一家收錄，所以「0 個引擎回報」只代表目前沒人標記，不等於安全。只有一兩家回報時，也可能是誤判，要再看其他線索。

### urlscan.io：請別人幫你打開網頁

[urlscan.io](https://urlscan.io/) 會替你開啟網址，再給你頁面截圖、轉址過程，以及網頁連到哪些網域。想知道短網址背後是什麼，又不想自己點開時很好用。

送出前要注意公開範圍。公開（Public）的掃描結果所有人都看得到，網址裡如果含有個人資訊或重設密碼的 token，[官方建議](https://urlscan.io/blog/2022/07/27/scan-visibility-best-practices/)改用 Unlisted 或 Private。更保險的做法是，這類網址根本不要送出去。

### 165 全民防騙網

在臺灣遇到疑似詐騙的網站或訊息，可以到 [165 全民防騙網](https://165.npa.gov.tw/) 查詢或檢舉，也可以直接撥打 165 反詐騙專線。

### Have I Been Pwned：帳號有沒有外洩

在 [Have I Been Pwned](https://haveibeenpwned.com/) 輸入 Email，可以查它出現在哪些已知的資料外洩事件裡。

它也有[密碼查詢](https://haveibeenpwned.com/Passwords)。密碼會先在你的瀏覽器算成雜湊值，只送出前 5 個字元，再由瀏覽器比對回傳的清單，因此網站不會收到你的完整密碼。即使如此，我還是建議養成習慣：不要在來路不明的「密碼檢查」網站輸入真正的密碼。

查到外洩時，先換掉那個密碼，其他共用同一組密碼的網站也要一起換，再開啟兩步驟驗證。

## 檢查自己的網站

### HTTPS 與安全標頭

- **[SSL Labs](https://www.ssllabs.com/ssltest/)**：檢查憑證、支援的 TLS 版本和加密套件，最後給一個等級。不想讓網域出現在首頁的近期清單，記得勾選「Do not show the results on the boards」。
- **[HTTP Observatory](https://developer.mozilla.org/en-US/observatory)**：MDN 提供的檢測，會看 CSP、HSTS、Referrer-Policy 等 HTTP 安全標頭。任何人都能掃描任何網域，而且掃描紀錄是公開的。
- **[crt.sh](https://crt.sh/)**：搜尋公開的憑證透明度（Certificate Transparency）紀錄，看某個網域簽發過哪些憑證。它很適合用來找出忘記關掉的測試子網域，也提醒我們：子網域名稱不是祕密。這個網站偶爾會忙線或逾時，查不到時晚點再試。

HTTPS 的原理可以看 [HTTPS 與 TLS](/posts/https-tls-explained/)。分數高只代表檢查到的項目設定得不錯，不代表網站沒有其他漏洞。

### 效能、搜尋與分享

- **[PageSpeed Insights](https://pagespeed.web.dev/)**：同時提供 Lighthouse 的實驗室數據，以及過去 28 天的實際使用者數據。流量太少的網站可能只看得到前者。怎麼解讀可以參考 [LCP 優化實戰](/posts/lcp-optimization-tips/)。
- **[複合式搜尋結果測試](https://search.google.com/test/rich-results)**：檢查結構化資料是否符合 Google 複合式搜尋結果的格式。
- **[Facebook 分享偵錯工具](https://developers.facebook.com/tools/debug/)**：看 Facebook 抓到的標題、描述和圖片。改了分享圖片卻還顯示舊圖時，可以在這裡重新抓取，使用前需要登入。

### Email 會不會進垃圾信

[mail-tester](https://www.mail-tester.com/) 會給你一個臨時信箱，把信寄過去，就能看到評分和 SPF、DKIM 等設定的檢查結果。網站的通知信常被丟進垃圾信匣時，可以先從這裡查起。

## 看看別人的網站

**[Wayback Machine](https://web.archive.org/)** 保存了大量網頁的歷史版本，可以看網站改版前的樣子，或找回已經消失的文章。它也能手動存下目前的頁面，引用網路資料時很實用。

**[Wappalyzer](https://www.wappalyzer.com/)** 和 **[BuiltWith](https://builtwith.com/)** 會推測網站用了哪些框架、CMS 和分析工具。判斷依據是頁面上的公開特徵，所以可能漏掉或認錯，後端用了什麼通常也看不完整。

## 開發時的小工具

- **[Can I use](https://caniuse.com/)**：查 CSS、JavaScript 功能的瀏覽器支援度
- **[regex101](https://regex101.com/)**：測試正規表達式，並逐段解釋它在比對什麼
- **[crontab.guru](https://crontab.guru/)**：把 `0 9 * * 1-5` 這種排程語法翻成看得懂的句子
- **[CyberChef](https://gchq.github.io/CyberChef/)**：把 Base64、URL 編碼、雜湊、時間戳記等轉換串在一起處理
- **[webhook.site](https://webhook.site/)**：產生一個臨時網址，讓你看 Webhook 實際送來什麼內容
- **[Squoosh](https://squoosh.app/)**：壓縮圖片並即時比較畫質，[圖片在瀏覽器本機處理](https://github.com/GoogleChromeLabs/squoosh)，不會上傳到伺服器
- **[Excalidraw](https://excalidraw.com/)**：手繪風格的白板，畫流程圖或架構草圖很快

## 貼上去之前，先想一下

線上工具很方便，但按下送出，資料可能就離開你的電腦了。以 VirusTotal 為例，[官方文件](https://docs.virustotal.com/docs/how-it-works)說明，送出的檔案內容可能分享給防毒夥伴和付費客戶。把公司合約丟上去掃毒，等於把合約交給了別人。

下面這些東西，我會避免貼到線上工具：

- 密碼、API key、還有效的登入 token
- 含有客戶個資的 JSON、CSV 或資料庫內容
- 公司內部文件和未公開的程式碼
- 帶有登入或重設密碼參數的網址

需要測試格式時，先換成假資料。非得處理真實資料，就改用電腦上的工具，例如編輯器內建的格式化功能，或用 `jq` 處理 JSON。

另外，查公開資料和掃描別人的主機是兩回事。這篇列的大多是查詢或一般的連線檢測；如果要做連接埠掃描、弱點掃描，請先取得網站擁有者的同意。

## 結語

工具不用全部記住。遇到可疑網址時，可以先照這個順序查：

1. 用 WHOIS 看網域什麼時候註冊
2. 用 urlscan.io 看頁面長什麼樣子、會轉到哪裡
3. 用 VirusTotal 看有沒有人回報過

三個結果放在一起看，會比只相信其中一個可靠。如果還是不確定，就別點連結，自己輸入官方網址，或打官方電話確認。

---

站內相關文章：

- [DNS 是什麼？— 用門牌號碼來理解網路世界的地址系統](/posts/dns-explained-with-address-system/)
- [DNS 深度解析 — 網路世界的地址簿與導航系統](/posts/dns-deep-dive/)
- [HTTPS 與 TLS — 網際網路的加密通訊協定](/posts/https-tls-explained/)
