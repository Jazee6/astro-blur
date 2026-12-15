---
title: "Meta Quest 2 VR: Mini Review & Setup Guide"
description: "A hands-on mini review of the Meta Quest 2 along with a practical setup, sideloading, casting, and PCVR streaming guide."
pubDate: 2022-02-15
heroImage: https://blog-cdn.vuiki.com/2024/01/662f4075c7e940799a48a97e284a9307.webp
tags: ["VR", "Hardware", "Gaming"]
---

## Backstory

Why did I buy a Quest 2? Last summer, my shortlist looked like this:

* Nintendo Switch
* PlayStation 4
* Xbox Series S
* Pico Neo 3
* Oculus Quest 2 (now renamed Meta Quest 2 — Facebook: No -> Meta: Yes!)

Nintendo Switch? Clever idea—portable and dockable to a TV—but it's hardware from 2017 and I figured a next-gen model might be around the corner (turns out they released an OLED refresh instead). PlayStation 4 or Xbox Series S? Familiar console form factors without much novelty, and I suspected they'd end up gathering dust. Then I realized VR had actually become fairly "mature." After comparing the Pico Neo 3 and Oculus Quest 2, I picked the Quest 2 even though it takes more tinkering. I got a brand-new 64 GB unit from Amazon US for around 2,100 RMB total, with 23-day DHL shipping. Since then, the base storage has been bumped to 128 GB across the board.

Basic specs:

* Per-eye resolution: 1832 × 1920
* RGB-stripe LCD
* 120 Hz refresh rate
* Field of view (FOV): ~90°
* Estimated pixel density (PPD): 21.9
* Physical IPD settings: 58 / 63 / 68 mm
* Inside-out 6-DoF tracking
* Weight: 503 g
* Qualcomm Snapdragon XR2
* 6 GB RAM + 64 GB storage
* 3640 mAh battery
* 802.11ax (Wi-Fi 6)

## Unboxing

![](https://blog-cdn.vuiki.com/2024/01/c037b566d77093498b26cdd42dfd0567.webp)

This is the only unboxing photo I have left.

## Look & Feel

![](https://blog-cdn.vuiki.com/2024/01/662f4075c7e940799a48a97e284a9307.webp)

Four monochrome tracking cameras on the front.

![](https://blog-cdn.vuiki.com/2024/01/8c472ebd2503692415c64ba8f74303f9.webp)

Familiar ABXY layout.

![](https://blog-cdn.vuiki.com/2024/01/9c1ac5ed564943a358857e00563a7526.webp)

Side grip trigger for grabbing objects.

## Experience

### Comfort

Out-of-the-box comfort is just okay—usable, though front-heavy. You can pick up a third-party head strap for around 100 RMB to make it much more comfortable. By comparison, the Pico Neo 3 puts the battery in the back, which balances the weight nicely and puts less pressure on your face.

You can play while wearing glasses; if your frames don't quite fit, there's a glasses spacer included in the box. You can also buy custom prescription magnetic lens inserts on Taobao for around 100 RMB.

![](https://blog-cdn.vuiki.com/2024/01/5db0a5a3726b89afcf4023ea8ff8b93f.webp)

The nose bridge cutout isn't really tailored for lower nose bridges, so there can still be a bit of light leak around the nose.

### Gaming

*Beat Saber* at 120 Hz feels awesome, and *Half-Life: Alyx* is genuinely immersive. Those two are easily the standout showcases.

Games with heavy artificial motion—like roller coasters or racing sims—can trigger motion sickness. Your eyes see movement while your inner ear feels completely still, so dizziness kicks in fast.

Built-in recording from *Spice and Wolf VR*.

Audio: despite the tiny built-in speakers, the sound is surprisingly good—you can literally feel the air moving.

![](https://blog-cdn.vuiki.com/2024/01/df8abfa07c427e78f28e9d2d698289f0.webp)

*Unplugged VR*

Hand tracking is supported too, letting you navigate the headset and play certain games—like *Unplugged* above—without controllers.

![](https://blog-cdn.vuiki.com/2024/01/2fa3255848fe9b444d060cb65e49d51a.webp)

Docking in *Apollo 11 VR*

![](https://blog-cdn.vuiki.com/2024/01/dbacde0150fc45b33606d2a8dec103a8.webp)

Interaction in *Takagi-san VR*

### Video

Skybox VR is great—it supports streaming, LAN playback, and local files, making even standard 2D videos feel awesome with a giant virtual screen and spatial-like audio.

![](https://blog-cdn.vuiki.com/2024/01/8b567097095baf3089ba6863742413f3.webp)

*My Dress-Up Darling (Sono Bisque Doll wa Koi o Suru)*

![](https://blog-cdn.vuiki.com/2024/01/398670feb286f28636d96e0f010a8dd1.webp)

Theater environment selection

### Nitpicks

* The initial wow factor is real, though before long you notice the FOV feels a bit narrow. Still, once you're absorbed in a game, you stop noticing the black borders around the edges.
* Sharpness could still be better—the resolution is already high on paper, but close up the human eye is unforgiving.

* * *

## Guide

The main hurdle in mainland China is that Meta doesn't officially operate services there. Here's how I set mine up.

### 1. Activation

The core requirement is getting the Quest 2 onto a network that can reach Meta's servers. Connecting to a router with custom firmware / proxy support is the simplest and cleanest option.

Alternatively, you can enable gateway/proxy sharing on a PC or phone and configure the Wi-Fi proxy directly on the Quest 2.

There is also a third-party helper tool for activation: [https://ochelper.xlemon.cn/home.html](https://ochelper.xlemon.cn/home.html)

### 2. Sideloading Apps

This covers installing third-party standalone APKs (please support official releases on the store whenever you can).

Flow: apply for a developer account ([guide](https://www.yuque.com/oculus-helper/start/developer)) -> enable Developer Mode -> connect to a PC -> install via `adb` or SideQuest.

![](https://blog-cdn.vuiki.com/2024/01/4881dbced3c215d333b56ad230744d82.webp)

[https://sidequestvr.com/](https://sidequestvr.com/)

### 3. Casting

Android TV: CastReceiver is recommended ([download](http://www.downcc.com/soft/529102.html)).

PC: Use Oculus's official web casting at [https://www.oculus.com/casting](https://www.oculus.com/casting), or ADB `scrcpy` / SideQuest.

![](https://blog-cdn.vuiki.com/2024/01/9215516a4ca2f9e38148f1ff38fbc83f.webp)

Web Cast

Phone: Use the official Oculus app.

### 4. PCVR Streaming

* Official Oculus Air Link / Link: straightforward, supports both wireless and wired.
* Open-source ALVR: [https://github.com/alvr-org/ALVR](https://github.com/alvr-org/ALVR), wireless.
* Virtual Desktop: paid app, wireless.

### 5. App & Game Resources

Primarily the official Oculus Store and SteamVR Store (definitely buy official copies if you can).

Community sites:

* [https://gizvr.cn/resources/?order=rating\_weighted](https://gizvr.cn/resources/?order=rating_weighted) (Geek VR forum — free, fairly comprehensive)
* [https://questbx.com/](https://questbx.com/) (convenient downloads, requires bandwidth credits; seems offline now)
* [http://share.wgzeyu.vip/](http://share.wgzeyu.vip/) (Beat Saber resource hub)
* [https://www.baozouvr.com/](https://www.baozouvr.com/) (Baozou VR — free via Baidu Netdisk)

Use your own judgment with paid resource sites.

### 6. Community Docs

* [https://www.yuque.com/oculus-helper/start/app](https://www.yuque.com/oculus-helper/start/app)
* [https://ocguide.eyw015.com/](https://ocguide.eyw015.com/)
* [https://bs.wgzeyu.com/](https://bs.wgzeyu.com/) (Beat Saber)
* [https://vrar123.com/](https://vrar123.com/) (directory)

### 7. Misc

To record mixed-reality gameplay with yourself inside the scene, check out [https://www.liv.tv/](https://www.liv.tv/) (requires a camera + green screen).

You can sideload Clash on the headset for system updates, though some traffic won't route through the proxy.

![](https://blog-cdn.vuiki.com/2024/01/4259beec6a1041a8ebaa200a6e77fe3f.webp)

## Verdict

As an entry-level VR headset, the Quest 2 is absolutely worth buying. It supports both wired and wireless SteamVR streaming as well as standalone games right on the headset. The only real friction is getting past the network hurdle during setup.

![](https://blog-cdn.vuiki.com/2024/01/87c6fae4b4b0f07ce32a1a967f21134f.webp)

Amazon US 128 GB

![](https://blog-cdn.vuiki.com/2024/01/02370a99bcfac6f95ce84c89d6bb4b54.webp)

Amazon JP 128 GB

## Postscript

![](https://blog-cdn.vuiki.com/2024/01/24f922310fa9d5f71116320da09be84b.webp)

How far away is the real Metaverse?
