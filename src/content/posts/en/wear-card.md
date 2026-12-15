---
title: "Campus Meal Card on Your Wrist: Emulating Fully Encrypted NFC Cards with a Smartwatch"
description: "A step-by-step guide to emulating encrypted access/meal cards on NFC smartwatches and fitness bands that support blank access cards."
pubDate: 2021-02-12
heroImage: https://blog-cdn.vuiki.com/2023/11/4e6e2d22b8dc64ad333724ae7c413c7f.webp
tags: ["NFC", "Smart Card", "Hardware"]
---

This tutorial applies to **NFC-enabled smartwatches and fitness bands** that allow creating a **blank access card**, for emulating access cards or campus meal cards.

Here is the finished result first (using a **Xiaomi Watch** as an example):

![](https://blog-cdn.vuiki.com/2023/11/4e6e2d22b8dc64ad333724ae7c413c7f.webp)

Before emulating a **meal card**, verify the following points or emulation/tapping may fail:

* Make sure it is an **online (server-backed)** card—meaning balances are stored in the cloud so tapping the watch keeps the physical card's balance **in sync** (no responsibility taken if you get called in for a chat :) ).
* Make sure the reader does not verify **Sector 0** (which holds manufacturer info/UID), since most watch emulators cannot write Sector 0.
* Scan the card first with **Mifare Classic Tool** to inspect its tag info. If it reports `SAK 08`, it can usually be emulated (domestic semi-encrypted cards are mostly uncrackable—see the **Addendum** below).

## Prerequisites

1. A **PN532** kit (around 30 RMB on Taobao) with a USB-to-TTL adapter—ask the seller to **solder** the pins for you.

![](https://blog-cdn.vuiki.com/2023/11/05a4ce64ed6c26bfd188633c913ec4bc.webp)

2. A Windows PC (the tool bundle here is Windows-only).

3. A full-featured NFC Android phone (using a **Xiaomi 8** here) with [Mifare Classic Tool](https://www.icaria.de/mct/releases/) installed (latest version recommended).

4. Driver download: [https://jmzzz.lanzout.com/iiQ7Alkh6ba](https://jmzzz.lanzout.com/iiQ7Alkh6ba) (updated 2022/01/24)

5. Utility bundle download: [https://jmzzz.lanzout.com/iLYV6lkxi9g](https://jmzzz.lanzout.com/iLYV6lkxi9g) (updated 2022/01/24)

## Cracking the Keys

1. After installing the driver, plug the PN532 module into your PC, open **Device Manager**, and note the assigned **COM port**.

![](https://blog-cdn.vuiki.com/2023/11/989c94594a793c1fda19b1a7ffd18700.webp)

2. Open `532破解全加密\破解\libnfc.conf` in **Notepad** and update it with your **COM port**.

![](https://blog-cdn.vuiki.com/2023/11/96c7eb8fa6bbdd88bc94a5a1eb98e60d.webp)

3. Place the card on the PN532 module, launch the `.exe` inside the crack folder, and click **Crack Fully Encrypted Card Keys** until the same key (`Key A`) appears **3 or more times in a row**. Copy it and close the CMD window.

![](https://blog-cdn.vuiki.com/2023/11/a07ca19d6995f456320c575587d2f9a1.webp)

![](https://blog-cdn.vuiki.com/2023/11/b165ba29b3cbfd5b1e63a3b978023d36.webp)

4. Use the known `Key A` option to recover `Key B` (usually takes just a few minutes).

![](https://blog-cdn.vuiki.com/2023/11/d459c6deb59aef32e1d58ea69e332167.webp)

Once it finishes, a **`key.dump`** file will be generated in the same directory.

![](https://blog-cdn.vuiki.com/2023/11/adee036bcff76041d7729487e41a054e.webp)

## Extracting the Keys

A smartwatch cannot directly emulate a fully encrypted card, so you need to extract the sector keys first.

1. Open `532破解全加密\数据\Dump2Text.exe` and convert `key.dump` into a `.txt` file.

![](https://blog-cdn.vuiki.com/2023/11/0863d5238bfb0a2b0f844cc8f638ebf3.webp)

2. Open `key.dump.txt` and copy the 16 sets of keys into a new `.txt` file (keys consisting entirely of `F`s can be omitted).

![](https://blog-cdn.vuiki.com/2023/11/c0640564ea47db6ac2ed06fd01beb7f0.webp)

## Emulating the Card

1. Turn on NFC on your phone, open [Mifare Classic Tool](https://www.icaria.de/mct/releases/), go to **Edit/Add Key File → New File**, paste in the keys, and save (if pasting all at once doesn't work, add them line by line).

![](https://blog-cdn.vuiki.com/2023/11/ff1b6a78e818a49aa3e867d99c614289.webp)

Save once all keys are entered.

2. Select **Read Tag**, check the key file you just created, hold the physical card against the phone's NFC area, and tap **Start Mapping and Read Tag**.

![](https://blog-cdn.vuiki.com/2023/11/c342fe60d035bd17c682875d4c4df4e5.webp)

3. Save the dumped data (it only counts as a full success if every sector is read cleanly).

![](https://blog-cdn.vuiki.com/2023/11/d85bcdd3372406f05e06accb22551810.webp)

4. Open **Xiaomi Wear (Mi Fitness) → Profile → Cards → Add Access Card → Blank Access Card**.

![](https://blog-cdn.vuiki.com/2023/11/b3ae09e12cfe2761867a9ba61e345432.webp)

5. Go back to Mifare Classic Tool, select **Write Tag → Write Dump (Clone)**, select all sectors, pick the dump file you saved, hold your watch to the phone's NFC area, and write.

![](https://blog-cdn.vuiki.com/2023/11/f26054a0df6965e512ae111b966691bc.webp)

![](https://blog-cdn.vuiki.com/2023/11/7c5d37aec03a0d17dcd173f7168c7670.webp)

## Done

You can now tap your watch or band at the cafeteria or campus store ヾ(•ω•\`)o.

Tested working with screen-off tap at cafeterias, shops, and hot-water dispensers without any issues; top-ups work both online and via cash on the original card.

## Troubleshooting

If you run into a driver error in Device Manager, right-click the device → **Properties → Driver → Update Driver → Browse my computer for drivers → Let me pick from a list**, and pick the **2008** driver version.

![](https://blog-cdn.vuiki.com/2023/11/da2c4eaa77abf35152b3f16e2758c5d3.webp)

![](https://blog-cdn.vuiki.com/2023/11/831060f3503afd7b2375c8cfe97300de.webp)

## Addendum (2021-10-02)

For **domestic semi-encrypted cards** that lack the known vulnerability, a PN532 can only attempt brute-force cracking, which is slow and mostly comes down to luck.

![](https://blog-cdn.vuiki.com/2023/11/bcd588562353adaabc7bba59378e11e1.webp)

Reading with default keys.

![](https://blog-cdn.vuiki.com/2023/11/c3413886b68bc7472195d0d44ae8b0e6.webp)

Stuck during full-encryption cracking.

## Closing Notes

Some details were adapted from posts by CoolApk user @赵s哥 and others—thanks to them.

The drivers and tools are sourced from the internet and are for educational/research use only.

If anything in this guide is incomplete, feel free to share in the comments.
