---
title: HTTPS 與 TLS — 網際網路的加密通訊協定
description: 從明文 HTTP 到 TLS 1.3 握手，認識金鑰交換、簽章與憑證驗證，也分清楚連線安全和網站可信是不同的事。
date: 2026-02-14
updated: 2026-12-31
category: web-basics
---

瀏覽器的連線資訊可以告訴你，網站是否使用 HTTPS（HyperText Transfer Protocol Secure）。以前常用小鎖頭表示，Chrome 後來改成了網站控制圖示，所以不能只靠「有沒有鎖頭」判斷。

HTTPS 的加密是怎麼運作的？這個 S 背後，其實有一套建立安全連線的流程。

## HTTP 的問題：明信片傳情

普通的 HTTP 就像寄明信片。你在明信片上寫了「我的密碼是 123456」，郵差看得到，轉運站的人看得到，甚至鄰居也可能瞄到。在網路世界，這意味著你的帳號密碼在傳輸過程中是**明文**的，任何中間人（ISP、公共 Wi-Fi 駭客）都能輕易竊聽。

## HTTPS 的解法：信封加鎖

HTTPS 則是先把信裝進信封，再鎖進一個保險箱寄出去。這裡的收件人是跟瀏覽器建立 TLS 連線的那一端。網站如果在 CDN 終止 TLS，CDN 就能打開這個保險箱。它跟原站之間有沒有再加密，要看另一段連線的設定。這個「保險箱」機制就是 **TLS（Transport Layer Security）**，它的前身就是有名的 **SSL**。

## 核心概念：兩種加密方式

要理解 TLS，得先懂兩種加密：

### 1. 對稱加密（Symmetric Encryption）

- **原理**：用**同一把鑰匙**鎖上和打開。
- **優點**：速度快，效率高。
- **缺點**：怎麼把鑰匙安全地交給對方？如果鑰匙在傳送過程中被攔截，加密就沒用了。

### 2. 非對稱加密（Asymmetric Encryption）

- **原理**：有兩把鑰匙，**公鑰（Public Key）** 和 **私鑰（Private Key）**。
  - 在支援公鑰加密的演算法中，用公鑰加密的內容由對應的私鑰解密。
  - 數位簽章則是用私鑰簽署、公鑰驗證；這和「用私鑰加密」是不同的用途。
- **優點**：公鑰可以公開，私鑰留在持有者手上，但還是要確認收到的公鑰屬於誰。
- **缺點**：運算複雜，速度慢。

## TLS 握手（Handshake） — 建立信任的過程

TLS 握手會確認對方身分、協商加密方式，並建立傳輸用的金鑰。以下用常見的 TLS 1.3 憑證驗證搭配臨時金鑰交換來說明。在 TLS 1.3 中，Server Hello 之後的握手訊息都會加密。伺服器的憑證是用握手金鑰加密的，瀏覽器要先算出共同祕密、推導出握手金鑰，才能解開憑證來驗證。TLS 1.2 的憑證則是明文傳送。圖中把伺服器接著送出的 EncryptedExtensions、憑證、CertificateVerify 和 Finished 合併成一個箭頭。

```mermaid
sequenceDiagram
    participant Client as 瀏覽器
    participant Server as 伺服器

    Client->>Server: 1. Client Hello（我支援 TLS 1.3，這是我的亂數 + 金鑰交換參數 key_share）
    Server->>Client: 2. Server Hello（好，用 TLS 1.3，這是我的亂數和 key_share）
    Note over Client, Server: 3. 雙方各自用「自己的臨時私鑰」+「對方的 key_share」<br/>算出同一個共同祕密，再推導出握手金鑰
    Server->>Client: 4. 用握手金鑰加密送出：憑證、CertificateVerify、Finished
    Note over Client: 5. 解密後驗證憑證、簽章和 Finished
    Client->>Server: 6. Finished（同樣用握手金鑰加密）
    Note over Client, Server: 7. 改用應用資料金鑰（兩個方向各一把）加密之後的對話
```

1. **打招呼**：瀏覽器先送 ClientHello，列出支援的加密套件，並附上金鑰交換用的公開資料（`key_share`）。這個例子裡，伺服器選好套件，再用 ServerHello 回傳自己的 `key_share`。兩邊另有各自的 random 欄位。
2. **建立共同祕密**：雙方把自己的臨時私鑰，和對方傳來的公開金鑰交換參數（key_share）一起計算，得到相同的共同祕密，再由它推導出握手金鑰。私鑰和共同祕密都不直接傳送。
3. **給憑證**：伺服器用握手金鑰加密，送出自己的身分證（SSL 憑證）、CertificateVerify 和 Finished。憑證裡包含**公鑰**。CertificateVerify 是伺服器用憑證對應的私鑰，對到目前為止的握手內容做的簽章；Finished 則是對當下已交換的握手訊息摘要算出的驗證碼（MAC）。
4. **驗證**：瀏覽器解密後，檢查憑證鏈是否可信、有沒有過期，以及網域名稱是否符合，再用憑證裡的公鑰驗證 CertificateVerify 的簽章，確認伺服器持有對應的私鑰，也檢查伺服器的 Finished。都通過後，瀏覽器送出自己的 Finished。
5. **應用資料金鑰**：算出這組金鑰用到的握手紀錄只到伺服器的 Finished。圖裡為了好讀，把應用資料放在最後。實際上伺服器送出自己的 Finished 後，就可以先傳加密的應用資料，不必等瀏覽器的 Finished 回來。
6. **開始加密通訊**：雙方用各方向不同的對稱金鑰保護資料傳輸，兼顧效能與保密性。

這套做法叫做 (EC)DHE（Diffie-Hellman Ephemeral）金鑰交換。TLS 1.3 也支援預先共用金鑰（PSK），以及 PSK 搭配 (EC)DHE，並非只有一種模式。舊版 TLS 曾支援 RSA 金鑰交換：用伺服器公鑰加密祕密後傳送。這種方式沒有前向保密：伺服器私鑰外洩後，過去錄下的流量也可能被解密，因此 TLS 1.3 移除了它。這裡的 TLS 1.3 範例從送出 ClientHello 到瀏覽器能傳一般應用資料，大約要 1 個 RTT（一來一回）。這不含建立 TCP 連線的時間。伺服器若用 HelloRetryRequest 要求重送，還會再多一次往返。

## SSL 憑證（Certificate）

憑證把網域名稱和公鑰綁在一起。連到 `google.com` 時，瀏覽器會檢查憑證是否適用於這個網域，以及簽發鏈是否可信。

如果憑證過期或網域名稱不符，瀏覽器通常會顯示警告。但釣魚網站也能替自己的網域申請有效憑證。HTTPS 保護的是連線，不保證網站內容或經營者可信。

現在有了 **Let's Encrypt** 這樣的免費 CA，取得憑證變得容易，也能自動化，這是 HTTPS 得以大幅普及的原因之一。

握手的完整訊息順序和金鑰交換模式，可以對照 [TLS 1.3 規範 RFC 9846](https://www.rfc-editor.org/rfc/rfc9846.html)（2026 年 7 月取代了 RFC 8446）。上面的圖適合先理解分工，實作時仍要查完整規範。

## 結語

下次查看網站的連線資訊時，可以想起這段握手流程：瀏覽器先和伺服器算出共同祕密，再確認憑證，最後用推導出的金鑰保護傳輸中的資料。要判斷網站是否值得信任，還得另外確認網址和內容。

---

站內相關文章：

- [DNS 深度解析](/posts/dns-deep-dive/)
- [HTTP 方法與狀態碼](/posts/http-methods-status-codes/)
