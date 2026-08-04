# 站台登车入口：可执行 UI 设计 V2

> 状态：待确认  
> 原则：设计图必须是项目现有前端技术的真实浏览器输出，不使用生成式背景图冒充实现效果。

## 设计依据

桌面和移动端设计图均由 `station-entry-prototype.html` 实时渲染后截取。原型只使用项目现有依赖和能力：

- React；
- React Three Fiber；
- Three.js 基础几何；
- `meshStandardMaterial`；
- Hemisphere、Ambient、Directional 和 Point Light；
- `FogExp2`；
- ACES Filmic Tone Mapping；
- HTML/CSS HUD；
- React 状态和键盘事件。

没有使用：

- AI 生成背景；
- 外部图片或纹理；
- GLB/GLTF 模型；
- HDRI；
- 自定义 Shader；
- Bloom、SSR、景深等后处理；
- 新增 npm 依赖。

## 交互

1. 初始相机位于列车侧面的站台。
2. 点击“登上列车”或按 Enter，车门继续滑开。
3. 相机横向进入车厢并转向列车的 `-Z` 浏览方向。
4. 完成后 HUD 变为 `CAR 01 · ONLINE`。
5. 按 Escape 返回站台，供原型反复验证。

## 与正式项目的边界

当前原型完全独立，没有接入正式 `Experience`、`SceneContext`、`useInfiniteCamera`、`TrainCarriage` 或路由。确认设计后，正式实施将复用原项目的 `markEntered()` 和相机接管流程，而不是保留第二套相机系统。

旧的 `station-entry-ui-concept-v1.png` 仅作为气氛草图，不作为开发验收依据。V2 浏览器截图和可执行页面才是后续实现基准。
