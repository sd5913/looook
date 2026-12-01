# LOOOOK — 完整离线游戏（可编辑源代码）

此文件夹为 LOOOOK 三个 Chapter 的完整鼠标控制版本。无需 Live Server：Windows 上直接双击 `index.html`，使用 Chrome 或 Edge 即可玩。

## 文件说明
- `index.html` — 网页入口与 Canvas 游戏画面
- `css/style.css` — 页面布局与样式
- `js/game.js` — 全部游戏逻辑、关卡流程、角色和动画绘制

## 游戏流程
首页 → 鼠标控制说明 → Chapter 1 采蜜（5 次）→ Chapter 2 飞行（4 个检查点）→ 迷宫 → Chapter 3 涂奶油（10 个区段）→ 画蜂蜜（不少于 20 秒且覆盖 60 个格）→ 草莓/蓝莓/星星装饰（选中和放置各停留 3 秒）→ Result。

## 修改方式
在 VS Code 中使用「文件 > 打开文件夹」打开此目录。修改 `js/game.js` 后保存，再刷新浏览器即可。

草莓属于编号 0 的装饰物，代码以 `chosen === null` 判断是否未选中，避免把草莓误认为“未选择”。

注意：这是可以离线运行的鼠标模拟眼动原型；若接入真实 Webcam/MediaPipe，需要进一步开发并使用 HTTPS 或 localhost。
