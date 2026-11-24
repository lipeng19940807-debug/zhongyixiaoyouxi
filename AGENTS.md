# Mobile Prototype Agent Guide

## 2026-11-01 用户最新成品要求（优先于历史视觉与玩法约定）
- 正式游戏名《中医练习生》，移动竖屏H5；整套温暖轻3D/2.5D方向，参考../full-suite/revisions/h5-light3d-20261101。用户要求完整可运行游戏，不是Demo/MVP。
- 切脉先寸、再关、再尺，初期单轨只轻点；随技能及病例难度渐进到保持、短滑、多轨，不能新手即三轨同开。保留真实输入与已采片段，辅助不伪造未观察信息。
- 针灸改为目标逐渐变亮、在合适时机直接点击；取消旧按住瞄准松手。临床与梦中练习复用同一时机引擎，保留选点依据独立判断。
- 用户要求专业玩家能根据足够的四诊表述完成有医学依据的八纲辨证、选方与加减。内容须有来源与审核状态，接受有依据的多解，不把流程占位答案当临床真值；旧患者事实不静默改写历史病案。
- 源码改造前备份qa/before-light3d-20261101.tar.gz。不要覆盖用户现有未提交改动；基于其增量推进。详见制作计划-20261101.md。

## 2026-11-01 教材病例实现进展
- 用户选择“先用有出处的教材与典型医案推进”，不等待外部老师才开工；仍如实区分公开资料核对与执业中医逐案审稿。
- src/game/clinical.ts新增8例、三阶段教材方证病例，含叶氏医案养胃阴思路的教学改编。角色/对白、游戏容许克数范围为创作，不能称原案或真实疗效。
- 新馆contentEdition=2，旧馆不强制重置；历史病例判定保留，新病例使用八纲→证候→治法→跨维度引用→具名方药/加减复盘。
- 已核对的可接受多解包含四君子汤有据加陈皮/异功散，以及桂枝汤有据加葛根/桂枝加葛根汤。无关加药、漏主药、极量不能凭完成流程获匹配。
- 新增舌象为按体征绘制的虚构示意图，复用自由圈选与完成反馈；不借用别的患者舌象。合成音频与人物插画均不得生成新的临床体征。
- 源码模型24项历史回归及13项新病例规则测试通过。临床针灸方案、复诊内容、完整视觉升级和资源闭环仍待继续，不把本进展当完整游戏验收。

## Prototype Instructions

In ChatGPT Work Mode, run `sites-preview start "$PWD"`, open `http://terminal.local:4173/` in the cloud browser, and verify the rendered app and its primary interactions. Keep that preview open and tell the user to inspect it in the cloud browser; do not present the local URL as a user-facing chat link. In Codex Desktop, run the local server yourself, open the preview in the in-app browser, and provide the clickable local URL. Do not deploy to Sites unless the user explicitly asks to share, publish, or deploy. Do not give the user server-start instructions when you can run it.

Before planning or implementing any mobile-app change, read this `AGENTS.md` in full. It is the source of truth for the template's runtime and component guidance.

Before making substantial visual changes, use the Product Design plugin's `get-context` skill when the visual source is unclear or no longer matches the current goal. When the user gives durable prototype-specific design feedback, preferences, or decisions, record them in `AGENTS.md`.

When implementing from a selected generated mock, treat that image as the source of truth for layout, component anatomy, density, spacing, color, typography, visible content, and hierarchy.

## Editing Boundary

- Build app-specific UI in `src/Prototype.tsx` and `src/prototype.css`.
- Treat `src/App.tsx`, `src/main.tsx`, `src/styles.css`, `src/mobile/`, `public/assets/iphone/`, `public/assets/android/`, `public/assets/status/`, `vite.config.ts`, `worker/index.js`, and `scripts/prepare-sites-build.mjs` as protected runtime files. Do not edit, replace, remove, or recreate them unless the user explicitly asks to change the mobile runtime itself. For an explicit runtime change, update the affected lock hashes only after verifying the new runtime behavior.
- Run `npm run check:runtime` before preview or handoff. If it fails, restore the protected runtime instead of weakening or bypassing the check.
- `npm run build` preserves the mobile runtime and prepares the static Cloudflare Worker output required by Sites. Before a Sites handoff, confirm `dist/client/index.html`, `dist/server/index.js`, `dist/.openai/hosting.json`, and source `.openai/hosting.json` exist, then run `npm run test:sites`. Do not replace this project with a Vinext starter.

## Runtime Contract

- Preserve the mobile device runtime unless the user's task explicitly asks otherwise. Do not replace it with a standalone page. Visual fidelity applies to app-owned content inside the device screen, not to template-owned device chrome.
- Keep `App` composed around `PhoneFrame` -> `KeyboardProvider`, with `StatusBar`, app content, `HomeIndicator`, and `KeyboardDock` mounted inside the phone frame. `StatusBar` and the iOS home indicator are overlaid device chrome. When the Android keyboard is closed, the app viewport reserves the protected navigation-bar region instead of painting behind it. When the Android keyboard is open, preserve the current full-screen keyboard layout: its asset includes the IME navigation strip and the separate black navigation bar is hidden. iOS screens continue to paint behind the home-indicator area and own their safe-area content padding.
- Preserve the `iPhone` / `Pixel 10` device picker and both calibrated device presets. The Pixel screen is `427 x 952`; its `32 x 32` camera circle and `public/assets/android/navigation-bar.svg` bottom navigation bar are protected device chrome, not app content.
- Preserve the device picker's intentionally lightweight Codex styling in the top-right corner: its trigger wrapper is borderless and transparent, its trigger sizes to content, and its right-aligned menu uses the compact 3px inset plus the specified hairline and elevation shadow layers. Keep the prototype root and default app screen white.
- Preserve `StatusBar` as live device chrome, including its platform-specific typography, source status-icon assets, and spacing. Pixel 10 uses Roboto, Android indicators, and 32px top, left, and right padding. iPhone uses its iOS indicators, system typography, and calibrated spacing. Do not hardcode screenshot times like `9:41` into the status bar, replace its real-time clock, or move status bar content into app markup unless the user explicitly asks for a fixed/mock device time.
- `PhoneFrame` owns the calibrated device frame, screen portal, device picker, camera cutout, and custom cursor. Keep device assets in `public/assets/iphone/` and `public/assets/android/`; if an asset fails to load, repair the asset path or restore the asset instead of removing the frame, keyboard, or image render.
- Use `MobileScroll` directly for simple single-screen prototypes. Use `FlowStack` for conventional multi-screen flows whose routes can own their fixed header and footer; when using it, define each route as a `FlowScreen`: `{ id, header?, headerHeight?, footer?, footerHeight?, render }`, and use `flow.push(screen)`, `flow.pop()`, and `flow.replace(screen)` from `FlowStack` render callbacks or `useFlow()` instead of introducing another router.
- Use `Carousel` for a carousel, horizontal rail, swipeable cards, image or media strip, horizontally scrollable cards, chip rail, or other horizontal collection.
- For a layered app shell—such as a persistent composer, independently presented sheet, pushed/peek sidebar, or app-wide transition—compose directly in `Prototype.tsx` rather than forcing it through `FlowStack`. Keep app-owned fixed chrome as sibling layers outside `MobileScroll`.
- When using `FlowScreen`, put route-owned fixed headers or footers in `FlowScreen.header` or `FlowScreen.footer`. Set `headerHeight` to the visible app-toolbar height; `FlowStack` adds the device's top safe-area/status-bar inset automatically. Do not include `StatusBar` or its height in the header. Set `footerHeight` to the full app-footer height. `FlowScreen.footer` is an overlay, not reserved layout space; screens using it must add their own bottom content padding such as `padding-bottom: calc(var(--flow-footer-height) + var(--mobile-safe-area-height) + 24px)` so final content can scroll above the footer while still painting behind it.
- Render only scrollable content inside `MobileScroll`; it is for content that should move with scroll and rubber-band overscroll. Keep app-owned headers, nav bars, tabs, composers, and overlays outside it. This keeps scroll physics, safe areas, keyboard insets, scrollbars, and drag click suppression active without letting content paint under fixed chrome.
- Buttons, links, cards, and images inside `MobileScroll` should still allow drag scrolling when the pointer moves beyond tap slop. Use `data-scroll-drag="ignore"` only for rare controls that must own the drag gesture themselves.
- Do not add `var(--keyboard-height)` to ordinary screen/content padding inside `MobileScroll`; the scroll viewport already shrinks above the simulated keyboard. For custom fixed composers, search bars, or toast chrome, use `useKeyboardInsets().bottomInset`. It is relative to the app viewport: Android returns `0` while the closed-keyboard viewport already reserves navigation, then returns the keyboard height while open; iOS continues to clear the home indicator while closed and ride directly above the keyboard while open. Do not pin custom bottom chrome to `bottom: 0` or only `keyboardHeight`.
- Use `KeyboardInput`, `KeyboardTextarea`, or `MobileTextField` for every text-entry control. A raw `input` or `textarea` disconnects focus, keyboard animation, safe-area insets, and attached surfaces.
- Use `BottomSheet` for phone-scoped sheets. Its props are `open`, `onOpenChange`, `title`, optional `description`, optional `snap`, and `children`; it renders through the phone screen portal and dismisses the keyboard before opening.

## Horizontal Carousels

- Use `Carousel` for horizontally draggable cards, images, media, chips, or other horizontal collections. Do not recreate these with `overflow-x`, custom pointer handlers, or a generic div.
- `Carousel` can be nested directly inside `MobileScroll`. It owns horizontal gestures and automatically yields vertical gestures to the parent.
- Never put `data-scroll-drag="ignore"` on or around a `Carousel`; doing so prevents vertical parent scrolling when a gesture begins inside it.
- Do not add CSS scroll snapping to `Carousel`; its runtime owns momentum and release motion.
- Use `data-scroll-drag="ignore"` only when a control must prevent parent scrolling in every drag direction.

See `src/mobile/COMPONENTS.md` for the full component and gesture contract.

## Keyboard Rule

The simulated keyboard is a separate top-layer component. Before presenting anything that behaves like iOS navigation or modal UI, dismiss it first.

Call `keyboard.hide()` before:

- pushing, popping, or replacing FlowStack routes
- opening bottom sheets, action sheets, dialogs, menus, or navigation sheets
- starting transitions where the destination should not inherit text-input focus

`FlowStack` already hides the keyboard for `push`, `pop`, and `replace`. `BottomSheet` already hides it before opening. If you add new modal/sheet/navigation primitives, follow the same rule.

When a composer, search surface, or other keyboard-attached component closes, call `keyboard.hide()` in the same event before changing that component's open state. Position attached surfaces from `useKeyboardInsets()` rather than a separate timer or visibility flag so both dismiss together.

When any text-entry control loses focus, dismiss the simulated keyboard. If the control is custom or does not use the runtime's keyboard-aware fields, handle its blur event and call `keyboard.hide()` explicitly. Keep the keyboard open only when focus is moving directly to another text-entry control that should share the same keyboard session.

## Interaction Rules

- Do not trigger buttons or inputs after a pointer has become a drag. Preserve the drag suppression behavior in `MobileScroll`.
- Do not allow native browser image/file dragging inside the phone frame. Preserve the phone-level `dragstart` suppression and non-draggable image styles so scroll drags that begin on images still scroll the prototype.
- Use `KeyboardInput`, `KeyboardTextarea`, or `MobileTextField` for text entry so the simulated keyboard and safe-area insets stay connected.
- Fixed phone chrome should not animate with pushed screens. Screen content can animate; the status bar, camera cutout, and preview chrome should stay put.
- Keep the keyboard below the home indicator/safe area layer in z-index, and above ordinary app UI while visible.
- Keep the home indicator as the topmost safe-area layer in the z-index above everything else in the prototype.


## 中医馆项目约定（2026-10-29）

用户要求基于 ../full-suite 的42页竖屏设计与OB玩法方案开发可玩版本。沿用暖木、奶油纸、青绿、现代街坊人物，不重新选择风格。游戏代码在src/Prototype.tsx、src/prototype.css、src/game/；手机运行框架受保护。

- 三轨切脉严格寸/关/尺，准备/暂停改层位；采样质量不改病例源。
- 选方与针灸并列；经络铜人选点后按住瞄准松手释放，依据与操作分别反馈。
- 初始60文，备料16后44；两初诊各40，营业开销20后104；书80后24。采购扣现金，接诊消耗库存，不再扣现金。
- 诊断经验30+有依据15，复诊20；书/师承开放知识，经验成长不扣钱。
- 每游戏月一次新课；30日一月，主动营业段+5日，后台/学习不推进；复习免费，旧课可跨月续。
- 首批3次初诊+2次复诊，复诊至少隔5日；完成后每营业段一份新常规记录，不能同一段无限刷。
- 本机localStorage单当前馆+上次备份，新馆前归档旧原文，异常保存不显示成功。
- 事务ID防重复：接诊、购书、采购、改善、成长、营业段。
- 图片均为ImageGen独立资产，禁止拿整张设计板做可玩UI或裁取控件。
- MobileScroll的className落在.mobile-page包装，不是子.mobile-scroll；顶部留header，底部安全区在包装和键盘子层只计算一次。
- 代码测试 npm run test:game；浏览器只用cua_repl。禁止Playwright CLI。
- 本地dev 5184，计划构建预览5185；共享工作台4872不可停止。

## 用户明确变更运行方式（2026-10-29，优先于模板默认约定）

用户要求“不要这种模拟器效果，直接做成H5页面”。此为明确授权修改移动运行时：App直接挂载游戏，styles.css改为响应式H5，不挂载MobileRuntime/PhoneFrame/设备选择/状态栏/模拟键盘。旧src/mobile仅存档，不参与当前游戏。新的src/h5使用原生浏览器滚动、input与Radix弹层；移动端填满可视视口，桌面为无外壳竖屏页面，安全区使用env()。保留原localStorage存档与42页游戏逻辑。验证新运行方式后更新本次涉及的运行时锁哈希。图片回归必须扫描内容数据、动态师承图和CSS引用，并校验真实图片而非仅HTTP 200。

## 诊脉视觉迭代约定（2026-10-29）

用户再次明确：诊脉继续使用已确定的音游效果，本次只重设计页面美术与布局。保留寸/关/尺三轨、音符下落、判定线、点按/长按/滑动，不替换成长按感脉、节律复现或范例对照玩法。先AI生图三稿供用户选择，再按选定视觉继续。

## 已选诊脉设计（2026-10-29）

用户附图选择“宣纸脉谱”（qa/reference/pulse-paper-selected.png，853×1844）。按此开发：浅宣纸与淡山水草叶背景、腕部窄景、青绿/琥珀/天青玉珠音符、金色判定线和三处玉质触区、下部轻点/保持/短滑图例、位/率采样证据、青绿收起记录按钮。可玩元素必须是真实DOM与手势，不能用整屏图片充当游戏。继续使用竖屏H5，原存档与病例源保持兼容。

## 方药具名与克数（2026-10-29）

用户要求方子、药材有具体名称，所有加减精确到克。首版落地芍药甘草汤、四君子汤、四物汤；9味具名饮片。加减/输入步长1g，库存和采购均按克；针灸耗材仍按份，费用按游戏文取整。方谱记录出处，克数为游戏饮片研习数据，不推断现实患者用药。旧A/B/C库存迁移，首次写入永久归档旧原文；历史未记克数不得追补伪造。病例经验评估问诊依据与操作完整性，不把占位方编号冒充真实临床适用性判定。

## 大医精诚（2026-10-29）

用户要求游戏体现“大医精诚”的核心思想。落在实际接诊：精为本次证据、勤学经典与复诊核对；诚为平等待患、听见处境、如实说明未知与商量安排。保留正常诊金支撑备药、购书和营业，可酌情半收/免收，照顾与诊断经验不随减免改变，不引入可刷的医德积分。沟通保存实际对白和待核对内容，旧病案不伪造新对白；首页札记回看真实记录。孙思邈保留2级解锁与月度师承规则，正式练习与免费复习分开，不借复习完成其他老师的待学课。

## 梦境拜师改稿评审（2026-10-29）

用户明确非常不喜欢现有梦境拜师，认为与设想出入很大，要求先重新修改设计稿供其查看。现有“名医名单—课程—练习”的结构不能作为已认可方向继续扩展。本轮生成三个独立竖屏候选，文件位于../full-suite/revisions/dream-apprenticeship-20261029/；review.json记录实际聊天显示顺序。用户随后明确选择“进入名医的时代，沉浸式跟诊”，该体验方向已确认；三种场景视觉尚未选定，不据此擅自标记任何一张为选稿。游戏实现仍等待设计评审。保留游戏内月份、每月一次与可续规则、竖屏H5和现有美术。

## 沉浸跟诊与技能学习（2026-10-29）

用户明确要求可以向名医学习煎药、针灸、脉诊等技能，并设计对应的游戏化学习交互过程。当前确认的是体验与技能范围，不等于选定上一轮某张视觉稿。设计采取时代诊室中的示范—跟做—独立尝试—点拨—回馆应用；保留脉诊寸关尺三轨音游及针灸铜人选点/按住瞄准/松手释放。煎药新增药包克数核对、浸润、调火、收药等操作设计。三张核心操作图、交互说明与评审页位于../full-suite/revisions/dream-apprenticeship-20261029/skills/。每游戏月一次访师，故事内示范/重试/续玩不另扣次数；梦中免费练习不刷诊断经验。此轮为设计评审，不声称技能功能已在v0.1.4上线。

## 梦境技能实现授权与四诊评审（2026-10-29）

用户随后引用“这一轮是交互设计稿，游戏内实现还未替换”并要求“这里实现到游戏中”，授权将三技能设计落地。v0.1.5实现煎药/针灸/脉诊示范、跟做、独立轮、回馆札记；正式课、试练、复习会话独立保存，复习保留原老师身份。每月一次只管正式新课。孙思邈医者沟通课保留。三技能场景为独立AI生成资产，控件真实可操作。用户另要求四诊重新设计，四张新稿位于four-diagnostics-20261029，当前仅设计评审，不将其自动视作已批准实现。

## 望诊标记实现授权（2026-10-29）

用户明确“按照这个设计把望诊的标记玩法实现到游戏中”。v0.1.6采用observe-mark-face.png与observe-mark-tongue.png：同源放大、自由圈选、部位与描述、暂不确定、编辑/删除/撤销、自动存档。人物与舌象教学素材独立生成，不裁取整屏设计稿。患者标记按来访保留，合参单列待核对，病案保存原图坐标；教学标记独立，不能生成病例依据、诊断经验或患者舌象。缺本次素材明确缺失。此授权只覆盖望诊，闻问切新稿仍待评审。

## 闻诊问诊实现授权（2026-10-29）

用户明确要求按之前设计稿实现闻诊与问诊。v0.1.7以listen.png、ask.png为视觉源，复用宣纸青绿和暖木美术，采用独立生成交谈主景。闻诊的辅助朗读可暂停/定位/选段重听/标记；波形来自对应音频PCM。没有病例原声，不以合成朗读推断声学体征；文字线索和自述分开，气味未采集保持未知。问诊采用当前病例已有问答，漫画对白/跳过动效/后续追问/已问回看/顾虑回应均可操作。记录随来访保存并进入历史病案，重复操作不刷经验。临床病例文本保持原事实。切诊新版仍待评审；原寸关尺音游继续使用。

## 切诊新版实现授权（2026-10-29）

用户明确按之前切诊稿实现，并保留寸关尺三轨音游。v0.1.8以four-diagnostics-20261029/pulse.png为视觉源，复用既有独立AI宣纸、腕景与玉质素材；新增四诊切换、统一准备/结果页面。保留原9秒谱面与点按/保持/短滑判定。切换先保存时间、数量和真实音符ID，暂停与刷新可续；重复选择当前层不清空，换层从头采样。临床导航不进入梦中教学组件，教学习得和患者病案仍隔离。位/率显示实际已采到或待确认，操作不伪造病例源与未知维度。

## 患者自然配音（2026-10-29）

用户反馈系统朗读机械感太重，要求用本地语音大模型制作患者自述。使用已有 E08-Qwen3-TTS-local 的 VoiceDesign 8bit，强制离线；为虚构患者原创音色，不套用其他项目人物声音。首段为林小满约11秒自述，整理既有来访原话与生活顾虑，不增添病情；音色待用户试听。波形与时长按实际音频更新，AI剧情配音不作为真实患者声学体征。新录音采用版本化资源ID，旧文件和时间标记保留，禁止原地覆盖导致历史片段错位。

用户进一步指出患者应先说哪里不舒服。林小满主诉修正为“最近肚子不舒服”，朋友介绍放在剧情背景；出现时点与变化仍通过问诊获取。配音v2沿用原创音色，先说主诉再说来访背景。未完成接诊中匹配旧占位主诉的文字自动修正，已结算病案和旧音频片段保留原文。

## 药柜一键补齐（2026-10-29）

用户要求采购时一键买齐。药柜按当前加减方计算各味缺量，显示药名、克数和合计，一次购买所有缺药；已有库存不重复买。沿用按药味采购成本取整与资金/营业开销约束，资金不足整单失败。一次入库一笔账，重复点击不重复扣款，接诊时仍只扣库存。

## 开馆资金与图片可靠性调整（2026-10-30）

用户反馈开馆资金过少、药柜图未加载。新馆开馆资金160文、基础备料16文，现金144文；旧馆按原60文开馆流水识别，一次性补助100文并登记流水，保存失败保留旧档，重复加载不再发放。药柜图增加内嵌备用图；本地构建的游戏图片应同时检查图片内容与 HTTP 响应，不以文件存在或 HTTP 200 单独认定成功。若再次出现加载失败需排查当时的服务或浏览器网络，不能未经证据断言历史原因。

## 接诊任务重做（2026-10-30）
用户反馈林小满反复出现、无法换患者。接诊拆为问清情况、形成判断、完成安排、沟通结案四步；首页显示具体未完成任务，继续按实际进度定位，不统一退回对话。暂存并换位患者把完整草稿按病例独立保留，已消费耗材不退还也不重复扣，观察/语音会话仍按visit ID隔离。候诊优先显示未开始患者，暂存病例标出待完成步骤；已结案初诊单列。结算主按钮接待下一位，无可用患者时转营业段约诊。旧存档已完成记录与同病例残留草稿并存时，以已结案记录为准清理活动任务，不增加诊金和经验。

## 问答就地展开（2026-10-30）
用户反馈下方选问题、上方图中换回答，造成问答对不上与反复翻屏。接诊对话改为固定问题位置、在该问题下面展开医生问句与患者答句；已问不移除，用标记支持原位回看。人物保留为紧凑横景，主诉放独立白色气泡；本轮问题回答不再覆盖人物上方。请求看舌、伸手也在同一卡片显示回应与下一动作；展开时保持问答卡可见，尊重减少动态设置。问答来源继续使用当前病例，回看不新增经验或重复线索。

## 望诊保存后的完成反馈（2026-10-30）
用户反馈已保存标记仍提示圈选。望诊文案由当前视图实际已保存标记数、待编辑标记、圈选工具状态共同决定：未圈选显示首次引导，圈选中显示拖动说明和取消，待保存显示描述和保存，保存后显示“已记录N处细节”、主按钮收好继续接诊，“再圈一处”为可选。删除/撤销至零恢复首次引导；教学图使用练习文案，不冒充病例依据。

## 完成状态与下一步统一检查（2026-10-30）
用户要求所有环节完成后明确下一步，重复操作只做可选。问诊全部问答完成后进入当前接诊任务；闻诊区分交谈线索是否已记录，选段/重听标为可选；已记录线索禁重复记录。切脉保存pulseCompleted与9秒结束进度，重新打开准备页仍显示结果，明确零有效片段与操作已结束的区别，重采显式可选。针灸三次落点完成后返回选点页主按钮转结果，不再提示继续瞄准。处方药材补齐后底部主按钮返回调剂确认，额外备货为可选。经典章节已读则显示完成状态并转未读章节/医馆，重做题目可选。梦境各阶段达到条件显示下一步，重练显式可选；完成操作不等于病例已诊断或治好。

## 2026-11-02 设计与实际逻辑
- 用户再次强调前端细致程度须达到选定设计稿，同时明确设计稿交互与整体布局不一定符合实际逻辑，可由代理自行调整。保留温暖轻3D美术与精致感；按实际任务、资源和返回逻辑改动，并实机验收，不机械照搬错误的静态布局。

## 2026-11-02 独立视觉资产与学习闭环
- 用户明确允许主动生成需要的视觉资产，不因省事用占位图替代。逐张生成、保存原图与提示词，项目art-source留原始PNG，public只放WebP衍生图；不把操作控件烧进整屏画面。
- 学习模型以learning.ts为准：接诊感悟、章节首次消耗、复诊核对后医德、月度正式课程，旧档迁移不伪造历史医德；saveGame首次保存永久保留before-learning-v1原文。
- 所有望诊历史及未完会话按保存的assetId找原图；新图升级必须版本化，绝不能把旧圈选坐标画到当前换版图片上。
- qa-scenes.html为仅DEV的无存档视觉验收入口；正式流程在实际游戏验证。不可把隔离页的截图当整套游戏已完成的证明。

## 2026-11-02 TapTap开发自测
- 用户确认独立作者、模拟、竖屏H5，新建并上传测试包。已创建appId=1019376，developerId=428164；不得再次创建同名条目。
- 0.2.0-test.1的H5版本id/自测package_id=416178，原始上传h5PackageId=146673。回读上传ZIP为53654412字节，SHA256=84c74fda47d6c663c587955e58ba4f554acfc9bb89ac0e1f42c734bf75eb1198。
- 二维码与回执位于release/taptap-20261102；未绑定主包体、未提审、未上线。用户仅要求自测，不扩展成正式发布。
- 当前云同步未连接，使用本机存档及JSON导入导出；TapTap手机宿主真实保存与操作等待用户测试。游戏整体制作目标仍未完成。

## 2026-11-02 用户测试修复
- OB问题记录/11.02 记录.md要求首日少量患者、按钮醒目、经典封签居中，并按已采集的有效线索辅助普通玩家辨证。
- 新排班按营业段限制新患者：首段1位、第二段2位、之后3位；医术阶段门槛及到期复诊另外保留。旧版本已接待/暂存患者不隐藏、不清草稿；候诊簿只把实际结案列为已结案，不再列八位尚未接待者冒充任务。
- clinical-guidance.ts逐项检查本例原始线索ID与文字；一组八纲的全部关键依据齐备才提供该项推荐，全部必需项齐备才提供证候、治法参考和解释。自由圈选、主诉或伪造同ID文字不能解锁；推荐不自动填写选择或补病案。沿用病例资料的多解和出处状态。
- 渠道相对路径不能直接放入CSS变量供外部样式表使用，否则会多拼assets层。动态CSS变量用document.baseURI解析为绝对地址，主要按钮另有不透明青绿底色；验收应观察最终子目录包的实际computed background URL，不能只扫描存在的媒体文件。
- 书名用逐字竖排居中、长标题限制字号，保持在封签内；所有入口进入设置时统一记录返回位置，避免首页设置返回旧接诊页。

- 本轮修复包0.2.0-test.2已上传同app，自测package_id/h5VersionId=416497，h5PackageId=146880。53656539字节，SHA256=e04ac8b5dfe2898d2cf2d5d9081a7785de61449c20d6f49c71bb4e02077a6f69；新二维码及回执在release/taptap-20261102-fixes。旧416178二维码仍指向test.1。


## 2026-11-02 临床调剂煎药
- 新开临床草稿dispensingRequired=true；选方/克数确认后进入dispense：逐味称重→浸润→两煎控火与滤汁→姓名/具名克数药签→沟通。旧草稿缺字段不追补，旧病案不伪造过程。
- dispensing.ts复用梦境brewTick火候引擎，等待为游戏压缩；普通汤剂白名单以外只核药。保和丸不套汤剂，益胃汤等特殊处理未按普通汤剂模拟。通用步骤来源链接保留在代码和页面。
- 暂停/后台/刷新冻结阶段，达火候目标自动停表直接指向滤药。失败只重试本煎，按患者保留进度；改方或克数后必须显式重新核药。全部操作不另扣材料，结案仍只扣一次库存；辅助不改医学判断/奖励。
- 过程以可选字段加入Draft/Visit，validDispensing严格校验，新旧档与暂存患者兼容。代码源档仍为同一个SAVE_KEY，不随测试包改名。
- 独立主景/透明灶火原图及提示词在art-source/light3d/clinical-*-v1，public使用WebP。视觉专项记录qa/dispensing-design-qa.md；整套26页、临床针灸选点、长期病例与云存档仍待后续。

- 本轮0.2.0-test.3已上传同app，自测package_id/h5VersionId=416877，h5PackageId=147105。包54085983字节，SHA256=4a2e1bf40be3abb6a23da8b45a67ac14227a525fdbc23520e4497253a7dd0402；回执、新二维码与最终产物位于release/taptap-20261102-dispensing，旧二维码不会自动更新。


## 2026-11-02 用户最新简化要求（覆盖前述临床抓药必经约定）
- 接诊统一诊察→辨证→方案结案三阶段，移除临床抓药煎药小游戏与最后医嘱页；梦境技能练习保留。不可重新把已撤掉的步骤当下一步工程任务加回。
- 选方/克数/原位补齐缺药合并到TreatmentPlan，确认直接commitVisit；不强制录制沟通，不伪造未完成的调剂历史。旧草稿/暂存原数据保留，旧入口恢复到实际当前任务。
- 判断每组选后立即呈现符合/需调整和已记录依据，缺真实事实保持待核对。多解按clinical.ts接受，不因修改判断重复发奖。回看、圈选、回听明确可选。
- 主任务只指下一项未完成工作；切脉零片段须真实重采，不以跳回结果页冒充下一步。结案后明确下一位或明示营业成本进入下一时段。
- 最新自测0.2.0-test.4：package_id=417910，h5PackageId=147750；产物release/taptap-20261102-streamlined。本地5192已更新，旧二维码仍指旧版本。


## 2026-11-02 望诊重设计待评审
- 用户要求望诊结果更明显、及时反馈与游戏感，明确先设计后开发；新增要求提示共有几处、当前选中几处。
- 已出三张连续状态稿，非三种风格候选：../full-suite/revisions/observe-feedback-20261102/望诊交互设计稿.md。规则区分总目标数、已圈选与已确认，按目标去重；正常特征不当异常，未核对不画成功。
- 本轮只设计，未替换望诊实现，不能把设计图或目标判定当作已上线能力。


## 2026-11-02 望诊设计批准并实装
- 用户已明确按三张连续设计修改代码。observation-targets.ts按精确assetId与病例文本编写目标，N/S/C分别代表总目标/圈选目标/显式确认；重复同目标不增数，无清单不捏造总数。
- 旧标记缺targetVersion不自动判正确；编辑已确认项须重新确认，取消/撤销可恢复；保留原图坐标和草稿，不将换版图套旧坐标。
- 完成印章与唯一下一步按实际未完任务，缺人物先补人物，人物已完成直达切脉；正常特征不叫异常，不因圈选发成长资源。
- 最新0.2.0-test.5自测package_id419517，raw148720；release/taptap-20261102-observe-feedback。170测试/29运行时/112包文件验证通过，旧test.4升级除revision外无字段改变。真实手机/双指/云存档未验收，整体目标仍未完成。


## 2026-11-02 证候治法推荐
- 用户要求证候治法页也有推荐；ClinicalDiagnosis现渲染既有clinicalGuidance的证候/治法推荐卡及选项徽签，可展开本次依据。缺项给补采入口，无依据不推荐，不自动预填，不因辅助改变奖励。
- 最新0.2.0-test.6，package_id419919/raw148955；release/taptap-20261102-pattern-recommend。174项测试、29运行时、112文件加载及旧test.5升级通过，原本地5185服务已更新；真机/云同步仍未验收。


## 2026-11-02 用户移除手动收好依据（覆盖先前必经步骤）
- 临床辨证只保留八纲、证候治法两步，下一步直接选方与克数；不得重新加入收好依据、逐条勾选必经页。
- judgmentSupport只取本次已采集且ID/原文与病例源一致的事实；任务、方案、结案/复诊及札记统一使用，不能隐藏UI却继续要求support手动填充。无真实证据仍不记匹配，不自动选择医学判断。
- 旧view.step=basis保留schema兼容，界面呈现pattern；历史已结案记录不补写。最新0.2.0-test.7，package_id419992/raw149000，release/taptap-20261102-no-basis；178测试、29运行时与最终包旧进度完整结案刷新通过。真实宿主/云同步未完成。


## 2026-11-02 选方与加减实时评估设计待评审
- 用户要求4～5候选中推荐1～2个有据方案，玩家再自主加减；加减时即时显示多个评估维度。当前三张状态稿与说明：../full-suite/revisions/formula-adjustment-20261102/选方加减交互设计稿.md。
- 最新目标为01-五方候选与推荐、02-加减与实时评估-待核对、03-加减与实时评估-适配；带v1的旧稿只留档。不是三种候选风格，也不增加独立的评估确认步骤。
- 评估分为治法目标、当前药味药性、配伍结构、本关用量参考尺；每次1g移游标并解释，不做线性药效分或简单全方寒热加权。图中陈皮3～6g为现有游戏病例范围，非现实患者通用范围；药性标签不会因2g改4g就从温变热。
- 本轮是设计评审，尚未改游戏代码、存档schema或test.7包，不能将设计图宣称已实装。


## 2026-11-02 结案评分与协商复诊设计待评审
- 用户要求结案重设计、显示本次最终得分、按实际方药加减推演病程，协商最短7日最长30个游戏日复诊；提前恢复可通知取消本次复诊。
- 三张独立稿与规则在../full-suite/revisions/settlement-followup-20261102/结案评分与复诊交互设计稿.md；评分与病程预测、后续恢复三个事实分开，100分示例不等于治愈。评分拟四诊20/八纲30/证候治法20/方药加减30，资料缺失不凑总分。
- 复诊为结案内可选日历弹层，确认后登记不跳时间；恢复目标由新记录核对后原子取消本次预约/移候诊/一次医德，未改善不扣医德，旧消息不能删新来访。选日、读信、回看不重复结案。
- 不加回已撤掉的抓药、医嘱或手动引用必经步骤。本轮仅设计，未改src/schema/test.7包；旧固定5日自动复诊须在未来实现时显式兼容，不能声称7～30日协商已上线。

## 2026-11-03 选方、评分与协商复诊实装（覆盖上两组待评审状态）
- 用户已批准两组设计。TreatmentPlan分五方选择与加减两态；最多两个有据推荐，真实事实ID/原文门禁；UI chooseFormula(...,true)保留逐方草稿，默认API仍兼容显式基础恢复。加味0g起、1g调节、原位补货、直接commit，不加回抓药、医嘱、手动引用。
- treatment-evaluation.ts实时目标/结构/当前味已有性味/本关区间；范围与加味证据按clinical规则，药性不线性随克数改变。新Visit封存settlementReport 20/30/20/30；缺事实或无评分路线总分null/未评分，不补旧案。
- care-progress.ts与可选careTimeline分开保存预测脚本、7～30日预约/待登记草稿、回访信件。新游戏启用；restore旧档加空时间线，不追补历史分/信/医德，旧未开始+5复诊待协商；已开诊/暂存复诊继续可达。
- 营业途经事件精确停日并保存pendingAdvance；继续剩余天数不重收20文/加period；新案到访名额按Visit.period计，不因事件拆日刷新名额。预约修改同ID，保留近30次旧日期；读书/广告/后台不推日。
- 恢复与高分分开。当前RECOVERY_ROOTS为青禾/风寒/食积/气滞/项背五类预写简单分支；血虚、气血两虚、胃阴不足只按部分改善，不抢发治愈医德。新恢复目标齐备才同事务取消未到诊预约/发信/共享recovery去重键+3；旧信不删活动或暂存复诊、后来来访。
- 新首页“复诊与来信”、病案评分回看已接通，复盘有活动草稿时返回“继续当前接诊”。旧流程示例无编写医学评分时保留未评分，不能捏造临床准确度。
- 本轮独立生成counter/mail/陈皮/北沙参/金章/玉珠/日历；原图和提示词在art-source，运行WebP，按钮与空纸框透明留白只在派生资产裁切。390×844六状态并排与320×640/130%通过；根design-qa.md仅本轮passed，历史归档qa/design-qa-before-care-loop-20261103.md。
- 新build:taptap明确vite build --base=./；npm run build后尾随base不会传到Vite，曾导致子目录白屏，已修复并在最终包检验。TapTap自测test.8：package_id/h5VersionId422147，raw149863，竖屏1。55138498字节，SHA256 2133f96bbe7a4e2e564fdfe5b9c5d92cc4eb7131375bf186a0f7e09177aa4a9d；release/taptap-20261103-care-loop有新QR与回读。未绑定主包/提审/上线。
- 191回归、29运行时、最终121文件逐字节验证通过。真实游戏旧test.7样本升级仅route/revision及新增空时间线变化；结案约期到回信最终保留罗大成草稿、医德3仅一次。原5185已换本包，用户周叔旧任务保留；未将QA夹具导入原来源。真实手机/云同步未通过，云同步未接入；全游戏目标仍未完成。

## 2026-11-03 望诊图片必须与病例特征对应
- 用户反馈许知夏红润美化图却要求“面色、唇色偏淡”。以病例原文为准重做素材，禁止只换答案迎合图片；观察画面不得用腮红、口红或面部强暖光掩盖辨色特征。
- clinical-art.ts保存本次16张初诊/好转人物与5张舌图的审核、比例、部位范围；另有study-face-v2，合计22张。未改善复诊沿用初诊，好转换同一人的新图。新图与目标按精确assetId绑定，未视觉审核不评级。体征为教学示意，仍不冒充执业中医审稿。
- upgradeObservationArtwork完整归档旧图会话（含pending/history/lastCheckedId）再开新版空坐标，旧版本解析不改文件。结案同时封存当前与旧原图标记，旧未确认编辑保持不确定；教学不进患者病案。旧已记录事实可直接下一步，复核新版显式可选。提示卡须在原workbench内部，不能破坏六行grid布局。
- test.10自测package_id427179/raw152793；61,546,730字节，SHA256 e92ca33129613c327ca166f853344f1e3372d926821ca50e75e0a88282d77f77；release/taptap-20261103-observation-art。test.9为中间包留档，不交付其旧入口。199回归/29运行时/143最终文件验证通过，最终test.10直接导入test.8真实导出，仅会话归档与revision改变。
- 本地5185已换最终包，原周叔进度保留；320×640/130%与390×844浏览器检查。真实手机宿主/多指与云存档仍未验收。完整游戏总体目标未完成。

## 2026-11-03 全量数据配图与药材补全
- 用户要求补齐中药并检查所有需要配图的数据实体。catalog-art.ts统一24物料、9方组合、10经典与6名医对应；CareScene/PharmacyRoom/加味弹层共享MaterialArt，禁止用少数药材白名单导致川芎/熟地黄等只显示文字。方剂组合只能取本方recipe药味。
- 新增15味药+针灸耗材16张透明图；原8味图复用，原图/提示词在art-source/inventory-completion-20261103。npm run audit:art检查122项当前/复诊/旧档图像关联，输出qa/catalog-art-audit-latest.json；新增物料必须配齐映射及实际文件，不用全局叶片图充数。
- test.11 package_id427964/raw153282；62,733,942字节，SHA256 bc3ea258e953b47489f77e4754811a4dd73f366a8aaa64c00a359ad938fcb21e；release/taptap-20261103-catalog-art。203回归/29运行时/159最终文件通过，test.10旧档保存刷新仅revision变化。5185已切新包，用户周叔任务保留。


## 2026-11-04 接诊允许失误，保留个人判断，以复诊修正
- 用户要求即时提醒，但不要强制刷全对/人人100分。diagnostic-play.ts将首次操作、当前有效资料分开，有界DiagnosticRun随Draft/Visit保存；首答错误、首次收起时未观察的目标、首次漏拍保留。补采不抹首次，复诊是新的独立run，旧病案/评分不回填。
- ObservationGame可保留错误/未确认原话继续；确认错误不再直接给绿条标准答案，文字辅助为显式参考，不给独立观察分。未完整确认不写整条病例事实；删除/编辑撤下当前确认，但首次记录保留。PulseGame完成0～8/9可继续，不自动写完整标准脉象；9/9才得到完整源事实，重采保留first/latest。寸关尺成长/手势不改。
- 教材8初诊+48复诊：必要资料有缺口且已有>=2真实来源时给手工编写2～3证候/治法鉴别池，不排名、不唯一金色推荐；方剂对应待比较项，可展开其他。完整资料才精确推荐。严格ID+title与当前asset/list绑定，不改变assessClinical的来源/疗效规则。
- recordClinicalDecision捕获首次八纲/证候/治法；改正可恢复该项一半分数。scoreDiagnosis新snapshot version2：四诊20/八纲30/证法20/方药30，部分资料也真实计分，四舍五入不制造100（总分floor）；首次全正确允许100。方药试调仍按最终提交，不惩罚每一次试克数。历史version1评分算法与快照保留。此节覆盖早期“新案缺事实总分null”的规则；无医学评分的旧示例仍不补分。
- FollowupReview显示上次分数/漏拍/待核对个人记录。本次可重新观察辨证调方，上次得分与原话不变；不把高分当恢复，不提前发医德。维持诊察→八纲/证法→选方加减/补货→评分约期，不恢复收依据/抓药/医嘱。
- 216项测试、29保护运行时、159最终文件SHA256与146媒体通过；test.11旧档经最终test.13真实保存刷新仅revision变化，新run6/9和首次记录导入刷新再导出一致。390×844与320×640/130%检查，观察双行动区154px足够；QA须用同步ref模拟生产update，避免同事件两次update覆写新状态。
- 最终test.13自测package_id428300/raw153466；62,737,477字节，SHA256 bf6d56c183b607fe24bd2b73796f91c8db326ee1134c00d31df9bf1c9cf5657c；release/taptap-20261104-diagnostic-play-final。test.12为中间包，不交付其QR。原5185已更新且周叔原任务保留，4872未动。未主包绑定/提审/上线；真机/云存档尚未验收。完整游戏总体目标未完成。


## 2026-11-04 复诊弹窗交互修正
- 用户手机反馈约期页面交互有问题。独立FollowupBooking：选日期/患者即时回应→明确日期预览→确认写入→成功回执→由玩家选择离开。禁止确认后没有反馈就跳走，主去向文案必须使用真实nextLabel。日期卡直接带具体游戏日期。
- portrait已含目录，必须用BASE_URL+assets/game/+portrait，不再careArt+portrait.replace('light3d/','')，否则临床头像会拼成错误light3d/observation-v2路径。
- 自选7～30整数，空/越界/小数/科学计数法禁确认；当前合法选择沿用appointmentDraft暂存，不等于正式预约。修改显示原约日期，关闭/Escape不改正式预约。失败反馈放弹窗内，不假报成功；确认不推日/不重复结案或奖励。
- Radix模态使用同一CareScene内的Overlay/Content以继承美术变量，隔离背景、焦点循环；关闭经父预约入口ref恢复焦点，成功回执滚顶并聚焦标题。数字input保留编辑，确认/取消dismissKeyboard。单纸框、内容可滚动、底部固定日期及操作。
- 217回归/29运行时/159最终文件HTTP SHA256/146媒体通过。390×844、320×640/130%与390×520短视口检查；失败、取消、Escape、焦点循环已验；最终包第6日约第13日实际保存刷新只1预约，184文与病案不变。旧test.13升级仅revision变化，first/current保留。
- test.14自测package_id428419/raw153521，62,738,365字节，SHA256 3c6c7054049d4583f3c56c4a997ec4baab1ac295c15fa10fb5d2c5675c3d80ac；release/taptap-20261104-booking。原5185已更新，周叔用户任务保留；4872未动。未主包绑定/提审/上线，真机宿主/软键盘/多指及云同步仍未验收。


## 2026-11-04 切脉按采集得分决定参考资格（覆盖此前必须9/9的规则）
- 用户要求切脉实际表现有分数，达标才用于后续推荐；不达标丢失脉象参考。pulseSamplingResult/PULSE_REFERENCE_SCORE统一规则：有效段数/9×100四舍五入，门槛80；7段78失败、8段89达标、9段100。基于原音游时机与手势有效命中，不伪造逐拍时间评分，不称医学准确率。
- finishDiagnosticPulse所有患者均记录first/latest，低分去掉当前可用pulse，高分解锁原病例pulse。effectiveClues、judgmentSupport、clinical-guidance与方剂推荐一致门禁，其他必要资料未齐仍有多个候选。不能只改结果文案而保留低分隐形推荐。
- syncPulseEvidence只同步当前完成采样，不改历史、不增attempts/覆盖first；旧未完或暂存8段按新门槛补回线索，旧完成报告/得分不重算。旧示例两段解锁整条脉象规则已撤销。有效hits/time/音符ID边界严格校验。
- PulseStation大分数/80门槛/成功漏采与线索状态；未达标仍可带缺口继续或明确重采。复诊回看显示上次采集分；首次表现继续进结案依据分，重采不刷100。
- test.15自测package_id428487/raw153553；62,739,392字节，SHA256 b9180905d6a9048daa738ad87be8d3d94c7c81531b8dae37f60146a78fa8671f；release/taptap-20261104-pulse-score。224回归/29运行时/159最终文件HTTP SHA256/146媒体通过；test.14真实导出经编译模型restore逐字段完全保留，此轮不冒充浏览器存档导出验证。
- 此轮IAB现代接口出现browser.user不可用，改用文档列出的cua.createBrowserTab/native AX与截图继续验收；当前原生浏览器截图1280×720内520px游戏，未新验320/软键盘/多指。5185已换test.15且周叔任务保留；4872未动；未主包绑定/提审/上线，真机及云同步仍待验收。


## 2026-11-04 iPhone刘海与灵动岛适配
- 用户明确要求手机刘海避让，授权本次H5运行时App.tsx调整。SafeAreaProvider集中读取CSS/native可选能力/可视视口；GameSafeFrame一次性设置物理边界，子组件game-top/bottom归零，避免重复。背景铺满，body Portal另算。仅更新App.tsx锁哈希，其余28条不变。
- 平台胶囊与物理刘海分离；无Tap接口正常降级，不调用会触发权限的getSystemInfoSync。仅内嵌现代iOS零inset使用保守兜底，经验值不算官方保证；设置可手动校准，单独本机偏好，不随医馆导出。
- 短屏按实际内容容器高度调整切脉与约期；确认固定、日期可滚动、主触区不挤出底部。保留原触控/音游与评分，未增加游戏步骤。
- test.16自测428545/raw153581；62,741,164字节，SHA256 c4f5f7d59212cdb05b2cf51cf1d91e4d0b30220422f3f46ecc29fc6ec88dafb7；release/taptap-20261104-safe-area。233回归/29锁/159文件SHA/146媒体通过。390×844、320×640/130%为iframe模拟；旧实际导出→最终包保存重进导出仅revision变化。5185周叔任务保留、4872未动。真机宿主/键盘/多指/横屏仍待验收，云未接通，不宣称全游戏完成。

## 2026-11-04 对照病例与修订初诊
- 沈青禾仍是首诊。完成沈青禾后，唐晚晴从第二营业段起进入现有来访名额，仍保留原病例、病案和四诊素材。
- 两位患者的饭后胀闷追问可跳过。缺这条线索时保留两个辨别方向，可在原辨证页回问。实际回答以本例原文核对，只改变候选和反馈，不填入玩家的判断，也不能替代其他必要四诊资料。
- 唐晚晴初诊待核对时，新约的首次复诊使用三天饭后记录分支。玩家可比较上次证候与新记录，修订后单独结案。保留既有预约分支、已结病案和评分；沿用三阶段和原复诊页。
- 0.2.0-test.17 已上传 TapTap H5 竖屏自测，package_id=433078、raw155989；回执、ZIP 和二维码在 release/taptap-20261104-case-comparison。

## 2026-11-06 本地问诊与首位患者教学

- 教材病例问诊复用 `CaseInfo` 和 `ask`。玩家选择问法，保存成功后原位读患者原话，偏题给换问提示。计数按当前来访已存的问询事实匹配类型、ID 和原文后去重。旧草稿从保存事实读回进度，旧馆继续用原问答。 [TCM-016](../项目文档/项目看板/回执/TCM-016-问诊选问题与线索计数.md)
- 沈青禾与唐晚晴初诊均为 3 项必问加 1 项可选饭后追问。三项必问齐了可继续，饭后追问补足对应的辨证依据。唐晚晴复诊的三天饭后记录是本次必问项，需主动选择相应问法。已有预约沿原分支，复诊另立病案。 [TCM-016](../项目文档/项目看板/回执/TCM-016-问诊选问题与线索计数.md)
- 免费教学只随新版新馆沈青禾首次初诊及本营业段当次结案显示。按实际路由与草稿推导提示，覆盖可选文字闻诊、人物舌象、切脉、辨证、处置与复盘约期。普通提示可收起重看，望诊从标题侧教学入口打开，刷新从实际步骤继续。教学层只读游戏进度。 [TCM-017](../项目文档/项目看板/回执/TCM-017-首位患者全流程教学.md)
- 后续激励广告补漏属可行性方案。经完整观看回调仅提示当前来访未确认的望诊方向，玩家亲自补观察和确认。广告状态、失败与取消和病例取证分离，普通流程可继续。TapTap H5 接入以本应用开通、广告位和目标宿主验收为依据。 [TCM-018](../项目文档/项目看板/回执/TCM-018-广告补漏提示评估.md)

## 2026-11-07 接诊连续交互隔离候选
- 基于已上传test.18完整快照，仅在redesign-test18-20261107隔离副本改造；原playable工作区、正式存档、上传包均未替换。先四屏AI概念图，再真实组件实现，真实改前截图保存在qa/redesign-before。
- 问诊只突出当前必问题，真实保存成功后进入下一必问题，上一回答与历史可回看；可选饭后追问仍由玩家主动选择。望诊继续剩余观察为主操作，提前收起或文字辅助都先说明已记录与缺口，再明确交接舌诊/切脉，不补写未观察事实。
- 药味、克数、评估同一卷面纵向滚动；只保留合计与确认在底部。加味等弹层使用Radix，未改方剂判断、库存与诊金规则。
- 结案先显示已封存病程的10/14游戏日分支及变化、依据/辨证/方药关系。查看推演不推日、不奖励、不改旧病案；不得当现实疗效或单味药因果保证，不虚构逐日恢复。评分排在病程之后。
- 长按按住显示真实累计进度，260ms达标仍需释放才计1段；提前/取消/漏采明确未计入。保留原寸关尺音游、80分资格、首次与当前表现。
- 手机尺寸浏览器验收不等于真实手机宿主、软键盘或多指验收；测试结果与未完成见qa/redesign-verification.md。

## 2026-11-08 药柜科普与来信连续背景
- 用户要求点击药柜可认识药性与常见用途；先独立AI设计，隔离test.21候选新增只读药材小识，再显式进入采购。23味材料分别保留来源、传统理论边界和炮制身份，针灸耗材单列器具；不加现实剂量/疗程，不把传统用途当临床疗效保证，不宣称统一药典或专业终审。
- 来信总览careDiary与信件patientMail同样必须在根视口只铺一次care-mail-counter场景，覆盖物理安全区和平台按钮区；内层背景隐藏，不能重新露出诊桌或重复场景。
- 后续给用户游戏测试入口时交付核验版本的TapTap自测二维码；测试上传不等于提审、绑定主包或正式发布。

## 2026-11-10 针灸玩法与 TapTap H5 候选
- 随师习针的认穴、示范、跟做和独立练习使用同一足三里图像锚点。进时机页复位滚动，三拍分开显示。已保存新记录按实际早晚和毫秒复盘，旧无方向记录保留原值。
- 单病例临床针灸首例为沈青禾初诊。按本次真实饭后问询和已选证候治法进入教学。选穴和时机分别记录，模拟操作完成并确认结案后一次扣针具三份。病程等待复诊核对，预约仍可使用。穴名来源和游戏取舍见 TCM-023 回执。
- 新针灸活动草稿用可选规则标记区分旧入口，沿用存档键及原提交机制。核对点位去重、失败重试、返回方案和刷新续玩，禁止从无符号偏差补写旧记录的早晚。
- 本地候选为 `0.2.0-test.22`。TapTap 后台上传、二维码与真机需各自读回后再写渠道状态。

## 2026-11-10 新馆来访顺序
- 沈青禾后的下一营业段按顾小川、许知夏排班。唐晚晴退出现行初诊排班，已接诊、已暂存、已结案和已约复诊按原记录处理。保留已有进度与新来访名额。
- 沈青禾的饭后变化为本案可选追问，仍可提供针灸教学依据。顾小川初诊问法围绕起病、口渴、汗出遇风和本次处理，问题 ID、患者原话、证据与旧存档兼容。
- 第三阶段在完成前两阶段现行五例并达到医术 3 级后开放。旧版已完成的章节进度可继续使用。具体证据见 TCM-025、TCM-026。

## 2026-11-15 看完病直接结案

- test.25 把本次判断、患者反应与真实已入账收益放在结案首屏。游戏脚本推演和已确认的病例变化分别标示。没有下一位时先进正常营业结算确认，不因点击结果页直接扣款或推日。
- 新版本只处理以前已经确认的预约。仍未确认的旧病案与所有新版结案不再新增预约。已确认日期继续可达，原项允许沿旧规则改期，历史病例、账本、已写入的结果和原来信规则保留。
- 当前首发进阶继续用原研读、免费试练与恢复来信。结案不提前发放未来奖励，已入账奖励回看或刷新不重发。


## 2026-11-18 八纲答案与线索分开反馈（TCM-076）
- 用户要求：八纲一旦选择，就明确告诉玩家对错；缺少线索不得用“依据不足”取代判题。按本例既有可接受答案支持多解；待辨为未作判断，不假判正确。
- diagnosisFeedback.axes.judgment 只负责展示；原 status、已采依据、精确推荐门槛与计分保留。仅已实际保存的选择进入 UI，不提前提交，不补写缺失事实，不泄未作答组答案。
- 本轮基于当前可玩 test.36 隔离为 test.39；不融合其他对话未验的病例/针灸/梦境候选。八纲修改规则保留，证候治法仍每项一次提交。

## 2026-11-18 李可漫画故事（TCM-078）
- 用户要具体救人故事，以人物行动表现中医精神，非生平罗列；图像对白须标艺术演绎，报道回忆不称已核实疗效。
- 本次test.40隔离候选仅新增月下访师免费故事访客，不改正式师承、存档、病案、附子处方或库存；不展示有毒药材的可操作剂量/配伍/煎法，不使用家庭误服多剂轶闻宣传成功。
- 原test.39和线上入口保留，不自动发布。证据与限制见qa/TCM-078-li-ke-story.md。

## 2026-11-18 十二页漫画候选 TCM-079
- test.41 为已批准12页小说改编漫画，只在独立候选集成；不覆盖test.39线上或test.40旧稿。
- 入口、资源、存档边界、测试记录见qa/TCM-079-comic12-integration.md；不可称已上线。

## 2026-11-18 七位名医84页漫画 TCM-080
- test.42独立候选共7位84页，已批准图像按Library有序清单集成。纯阅读共享组件不改正式师承或存档。
- 不替换线上，详见qa/TCM-080-all-doctor-comics.md。新增内容若修改需维持来源、演绎与医疗边界。

## 2026-11-18 梦境轻互动 TCM-081
- 用户批准七位12页漫画的轻互动实现，并另授权上传TapTap测试渠道，不授权正式发布。
- test.43沿用已批准漫画/宣纸青绿风格，每篇3个可跳过节点，不让玩家决定处方、剂量或医疗操作。阅读不消耗金币、医德、月度次数。
- 漫画进度与纪念页独立使用本机阅读记录，不进入医馆存档导入导出。原坏记录拒绝覆盖；多标签合并已看页/互动/收藏，不静默清空。
- 深读不限时；约40秒为自动浏览画面，不声称读完全部剧情。仅前台加载完成计时，暂停/放大/目录/后台中断自动翻页。
- 七位84页与21节点、320/390浏览器检查详见qa/dream-interaction/，不冒充真机验证。原正式课程扣费确认、存档模型和病例未修改。

## 2026-11-18 设置返回循环修复
- test.44修正设置页重复点齿轮导致返回来源变settings自身。集中入口不重复覆盖，两个返回入口共用安全兜底。无存档schema修改。
- 已复现、修复、421项回归及320/390浏览器验收；新测试包只准备，尚未授权上传。不凭“复审”一词误删复诊，待核对应具体环节。

## 2026-11-18 单次诊疗即时反馈 test.45
- 用户澄清要去掉患者反复复诊，而非删除诊断复盘。新局/恢复/导入统一 useSingleVisitResults，旧预约留原记录不再自动候诊；在诊/暂存草稿保留可完成。
- 新结案直接展示结果、脚本边界和不足；适用病例原恢复医德改为结案时到账，沿用 recovery:<root> 去重。旧未到账来信仍被动处理，历史奖励不删不重发。
- 诊断复盘、小练习、七位漫画保留。settings test.44 修复包含在内。427 项自动回归、390/320浏览器首诊结案及旧预约导入已验，见 qa/single-visit/。仅测试候选，未正式发布。

## 2026-11-19 漫画翻页与干净自测 test.46
- 用户要求修复手机漫画翻页，并提供不读取历史记录的 TapTap 自测包。本目录为 test.45 独立副本，原候选未修改。
- 固定底部上一页/下一页与页码；可选互动不门禁；放大时可继续翻页及退出；第一页禁用上页，第12页明确读完。
- 仅本测试包使用 qa-comic-test46-20261119: 隔离所有五类本机存储；不读取、迁移、删除正常命名空间。包内 B 可保存续玩，不是每次刷新清档。不得将该命名空间改动并入正式升级。
- 320/390 Chrome 移动模拟通过，尚非 TapTap 真机验收。详见 qa/comic-verification.json 与截图。

## 2026-11-19 选方推荐、疗效结算与候诊布局 test.47

- 基于 test.46，保留漫画翻页，五类存储键恢复 test.45 正常作用域。test.46 干净自测包和旧存档各自保留。
- 已提交证候与治法均符合病例时显示病例配置中的方剂。必要证据齐全时标为推荐，缺项时标为证治参考并展示实际缺项；评分、证据采集和提交锁定沿用现有规则。
- 新结案显示治疗无效时，先按等级和诊金约定计算，再给诊金、感悟各半并向下取整。收入、感悟、结果与复盘从同一结案记录读回，既有结案按原实收展示。
- 候诊图和接诊卡在成长条件之前。成长条件默认收起，去书房仍可由详情进入。
- 验收和渠道记录见项目看板 TCM-085 至 TCM-089。冻结后仅同步了 package-lock 两个根版本元数据字段，依赖解析与构建产物不受影响。

## 2026-11-19 八纲单次提交 test.48（TCM-090）
- 用户要求八纲每组与证候治法一样，选定即提交，成功保存后不能改选，待辨同样锁定。提交前明确提示，提交后即时对错。
- 模型保留已保存的当前八纲值，再接纳未答组；不回退旧档已改正的当前值，首次记录与原计分保留。UI 禁用已提交组所有选项，页签、四组汇总、依据及补证仍可回看；补证不解锁。
- 沿既有 saveGame 成功后更新 game props 的事务，拒写未提交不提前锁定。不新增存档 schema，历史病案不重写。此条覆盖此前允许八纲反复修改的规则。

## 2026-11-19 教学人物圈选定位 test.49（TCM-094）
- 用户截图为study-face-v2人物教学。仅此素材使用新版椭圆覆盖定位，保留双眼同部位合计一处；圈太窄、过大、偏离分别提示，并明确当前标记编号。临床患者和教学舌图维持既有几何，不放宽医疗计分。
- 教学旧版本已确认和已锁错误描述按旧规则保留，不悄悄重判。位置错误只有显式重圈、确认后才用新版；独立观察、历史记录与原存档不改。
- 明确重圈时暂让旧圈不拦起拖，复用当前错误标记ID；未确认前不删除旧标记或其他记录。新圈、记录入口、撤销和补证保持实际状态，不把无效窄线计为有效部位。

## 2026-11-21 后续病例统一接诊候选 test.71

- 常规新接诊沿用原版主诉、三轮问诊、人物望诊、舌象、寸关尺与脉象八维、八纲四组、证候治法、方药或针灸、即时结案。原主线七位与后续二十六位走此流程。梁建平与崔云桥在急症主诉后先求援转诊。旧档已开始的核对草稿按原进度可继续，已结案病案按封存内容显示。
- 望诊图以患者既有立绘保留人物身份、衣着和自然比例，依病例文字微调肤色、唇色和神情。实际圈选区域逐图登记，面色与神情等相邻区域需在浏览器逐项实测。缺本次对应图时，标记待核对后可继续，按实际取得的线索计分。
- 新增方药与针灸为游戏模拟。新方药即时结果按实际方案分级，四诊及辨证计入综合得分。仍待逐案审阅的病例不编具体恢复天数。
- 返修样张由用户确认后按原约定分批出图。每批保留实用提示词、模型、实际尺寸和配图自检清单。

## 2026-11-22/23 本试玩候选的既定规则（用户已确认，勿回改）

- **针灸暂停**是有意设计：`ACUPUNCTURE_ENABLED=false`，试玩 25 人（7 教材 + 18 故事），10 位纯针灸病例下线；
  资料、美术、旧存档保留，入口收起。范围与恢复见 `qa/acupuncture-pause-20261123.md`。
- 八纲“本例建议”是有意设计（给不懂中医的玩家找线索），不得当泄题移除。
- 问诊三选一：三条都合理、长度接近；10 分取原始事实，5 分问另一侧面，0 分是合理但本次无记录的方向
  （答“没留意／说不准”，不造阴性病史）；文案在 `src/game/unified-inquiry-options.json`，映射与旧档不变。
- 结案疗效只看方案与本例处方规则；另列“方案判定 / 依据 N/M / 仍不确定”，100 分与 62.5 分同标题。
- 望诊旧标记不吃指针：`.observe-circle` 设 `pointer-events:none`，点旧圈用 `markAtPoint` 判编辑，拖动一律画新圈。
- 回归：`npx tsc --noEmit` + `node --test tests/*.test.mjs`；4 项失败为缺 `art-source` 的环境问题。

## 2026-11-24 v0.3.0 针药并举（用户已确认，勿回改）

- 用户确认「收效有限」按方药同款规则半价结算（诊金、感悟各减半，向下取整）；针灸处置 30 分拆为选穴 24 + 手法 6。
- 手法写入 `Draft.needleTechnique` 与 `ClinicalNeedleReport.technique`，刷新、暂存、换患者和病案都保留；旧存档/旧病案不补写手法，显示“未记录手法”。
- 应选手法取**病例设定的虚实**，不取玩家自己的八纲选择：虚→补、实→泻、虚实夹杂→平。
- 三档定性反馈不写恢复天数或百分比：选穴全中 + 手法相合 = 经络通畅（+3 医德，沿用 `recovery:<root>` 去重）；命中过半 = 局部松缓；不足一半 = 收效有限（半价）。
- 铜人图谱与试手练针合并为一页；已习得穴位由已结案针灸病案推导，不新增存档字段；练习不扣耗材、不发奖励、不写病案，不复活未接线的 `DreamSchool`。
- 第 20 日“二十日青禾行医录”全部由现有存档推导。称号阈值：接诊≥10 且医术≥2 为“杏林小成”；接诊≥20、方药≥4、针灸≥3、医术≥3 为“针药兼通”；接诊≥30、医术≥4、医德≥12、已习得≥10 穴、名医故事≥4 为“仁心济世”；其余“初立杏林”。
- 病案筛选为全部/方药/针灸/观察；观察筛选含故事当诊记录。首次针灸提示由病案推导，首次结案后自动消失。
- 回归：`npx tsc --noEmit` + `npm run test:game` + `node --test tests/*.test.mjs` + `npm run build:taptap`。
