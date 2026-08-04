# 站台登车入口：复古可执行原型 V1

> 状态：待确认  
> 参考方式：提取用户参考图中的版式和氛围规则，不复制其品牌、作者信息、文案或具体列车设计。

## 视觉规则

- 左侧大字号编辑排版；
- 黑褐、旧铜和低饱和琥珀色；
- 拱形站台结构和纵深透视；
- 模拟机械发车牌、轨道牌和复古时钟；
- 列车位于画面右侧，站台入口与暖色车门形成交互焦点；
- 细线、打字机字体、扫描线和暗角构成复古界面语言。

## 可实现边界

设计图是 `station-entry-retro-prototype.html` 的真实浏览器截图。原型仅使用：

- React、React Three Fiber 和 Three.js；
- 基础 Box、Circle、Cylinder 和 Torus 几何；
- `meshStandardMaterial` 和 `meshBasicMaterial`；
- 普通灯光、Fog 和 ACES Tone Mapping；
- HTML/CSS 排版、渐变、边框和时钟；
- React 状态、Enter 和 Escape 键盘交互。

没有使用参考图片作为背景，也没有使用外部图片、生成素材、3D 模型、PBR 贴图、自定义 Shader 或新增依赖。

## 文件隔离

复古版位于独立入口和目录：

- `station-entry-retro-prototype.html`
- `src/design/station-entry-retro-prototype/`

此前的 `station-entry-prototype.html` 与 `src/design/station-entry-prototype/` 保持不变，可继续用于两版对比。

## 已验证交互

1. 点击 `ENTER TO BEGIN THE JOURNEY` 或按 Enter 开始登车；
2. 侧门继续打开，相机进入车厢并转向 `-Z`；
3. 发车牌更新为 `SERVICE ACTIVE / CAR 01 ONLINE`；
4. 按 Escape 返回站台；
5. 桌面 1440×900 和移动端 390×844 使用同一份响应式代码。
