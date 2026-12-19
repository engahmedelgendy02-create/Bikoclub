# Mobile home — ChatGPT handover (2026-12-19)
Owner: ChatGPT mobile home only. Base: review/biko-v16 @ aa6614d5b000dab84566fdd5e97922dea19233df. Product code: bc4152c0edeac736f1518fbf0fa50a9b77b38c6b. No merge or publication.

## Completed
- Existing castle, original logo, existing illustrated portal art, opening, tour IDs, local resume and parents entry preserved.
- Four first-screen real destination cards, with localized child-action labels and matching one-handed thumb dock. Stable links: /club-biko.html, /club-watch.html, /club-arcade.html, /club-stories.html. Home is accessible via the original logo.
- Scope: public/club.html and new public/club-design/mobile-home.css only. No edits to Biko room, cinema, arcade, stories, admin, shared scripts or original artwork. Secondary tour and adventure moved below primary doors; no invented features.
- Design decision: kept the image-based scene lightweight on entry; no new WebGL/model load. Original introduction remains.

## Actual Chrome QA
Ran the modified local v16 preview in Chrome with actual sized same-origin iframe viewports. The desktop browser has a 15px vertical scrollbar, so horizontal overflow is tested as document scrollWidth == clientWidth and physical bounds against innerWidth (RTL scrollbar is left). This is not physical Android/iPhone or touch/device-emulation certification.

| CSS viewport | Arabic | English | Root scroll/client width | Bottom of doors AR/EN | Dock top |
|---|---|---|---|---|---|
| 320×568 | PASS | PASS | 305/305 | 471.5/490.6 | 508 |
| 360×640 | PASS | PASS | 345/345 | 551.5/551.5 | 580 |
| 375×667 | PASS | PASS | 360/360 | 569/569 | 607 |
| 390×844 | PASS | PASS | 375/375 | 653.5/653.5 | 784 |
| 412×915 | PASS | PASS | 397/397 | 653.5/653.5 | 855 |
| 430×932 | PASS | PASS | 415/415 | 653.5/653.5 | 872 |

12/12 passed: locale and direction, correct labels and stable URLs, all four illustrated cards above dock and hit-tested, artwork loaded, targets >=44 CSS px (dock 48 px), no horizontal overflow. All four destination responses HTTP 200. Real clicks additionally verified: Biko 360 AR, cinema 375 AR, arcade 412 EN, stories 430 AR. Actual navigated pathname and destination document title recorded. On the regular page, language toggle switched AR to EN; clicking cinema preserved document lang=en; returned to home and toggled AR. Original opening dialog appeared and dismissed on regular preview. The first QA found 320 EN last row below dock; reduced hero/card height only in narrow/short viewport, reran all 12 successfully.

## Reproduce
Use the existing local preview server. Copy qa/mobile-home-qa.html to public/home-qa.html temporarily, visit /home-qa.html, and read the generated 12-case matrix and the Download JSON report. Do not include the temporary public QA page in production. Actual physical S24 Ultra Chrome, iPhone Safari, touch reachability, safe area, performance and cross-page behavior remain owner/device QA; this task only tests homepage and opening target pages.

## Private evidence (Ahmed's saved files)
- [BIKO-home-320-ar.jpg](https://chatgpt.com/library?file_id=libfile_fde3_f-efc91454d5a0819187bfe141dcb99bc6_2ecec382d7608191b788f875403d3782&account_id=personal)
- [BIKO-home-320-en.jpg](https://chatgpt.com/library?file_id=libfile_fde3_f-ae71da43c46081919f40d966e5b79394_2ecec382d7608191b788f875403d3782&account_id=personal)
- [BIKO-home-390-ar.jpg](https://chatgpt.com/library?file_id=libfile_fde3_f-26fc3b23e6c08191bacc0fbb2e567f2a_2ecec382d7608191b788f875403d3782&account_id=personal)
- [BIKO-home-430-en.jpg](https://chatgpt.com/library?file_id=libfile_fde3_f-81b47eaf0ad88191ae00298c5082e73a_2ecec382d7608191b788f875403d3782&account_id=personal)
- [BIKO-home-test-results.json](https://chatgpt.com/library?file_id=libfile_fde3_f-60131937f96881918aa897117b0f45a6_2ecec382d7608191b788f875403d3782&account_id=personal)
- [BIKO-home-click-results.json](https://chatgpt.com/library?file_id=libfile_fde3_f-1646e621ec5881919885878ff4624a77_2ecec382d7608191b788f875403d3782&account_id=personal)

## Team coordination
ChatGPT: homepage complete for review. Codex: use this branch/PR as review input; no need to duplicate the map work. Separate owners retain Biko motion, cinema and handover. No merge/publish until Ahmed approves.
